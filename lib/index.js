//         .-^-.
//     .-~'     '~-.
//   o'~-.._____..-~'
//  /|\  |_______|
//      ( (^)-(^) )
//       '._(o)_.' //
//     .----|||---//
//      \~~~'''~~~/
//       '--===--'
//
//       知食分子

// Adapted from dsh-scope 0.3.0 (MIT), with changes by 5fffx. See NOTICE.md.
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
//#region src/usage.js
/**
 * dsh-usage-hub-5fffx — pure per-day token-usage aggregation over session event
 * logs. Cordis-free so it stays unit-testable against real logs outside the
 * running harness.
 *
 * Aggregation semantics mirror `dsh-token-meter`'s `tokenUsage` projection:
 * a usage sample rides an `assistant/chunk` (`data.chunk.type === "usage"`)
 * or an `assistant/message` (`data.usage`); a repeated sample for the same
 * (turn, step) REPLACES the earlier value instead of double counting it, and
 * the replacement is re-attributed to the day of the later event.
 *
 * Beyond the totals: each day counts the distinct sessions that produced
 * usage (sessionIds), and keeps per-model buckets so the day detail can show
 * a model ranking. Model attribution follows `assistant/message`'s
 * `data.message.source`, falling back to the last `request/header` config.
 *
 * @module dsh-usage-hub-5fffx/usage
 */
/** Local-calendar `YYYY-MM-DD` key for a millisecond epoch. */
function dayKey(timeMs) {
    const date = new Date(timeMs);
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
}
/** Empty token bucket. */
function zeroBuckets() {
    return {
        inputTokens: 0,
        outputTokens: 0,
        cacheReadTokens: 0,
        cacheWriteTokens: 0,
    };
}
/** Provider usage → buckets (missing cache fields are absent in some reports). */
function bucketsOf(usage) {
    return {
        inputTokens: usage.inputTokens ?? 0,
        outputTokens: usage.outputTokens ?? 0,
        cacheReadTokens: usage.cacheReadTokens ?? 0,
        cacheWriteTokens: usage.cacheWriteTokens ?? 0,
    };
}
/** Total tokens across all buckets. */
function totalTokens(buckets) {
    return (
        buckets.inputTokens +
        buckets.outputTokens +
        buckets.cacheReadTokens +
        buckets.cacheWriteTokens
    );
}
/** Prompt-side cache hit rate in percent (0–100, one decimal), or null. */
function cacheHitRate(buckets) {
    const prompt = buckets.inputTokens + buckets.cacheReadTokens + buckets.cacheWriteTokens;
    if (prompt <= 0) return null;
    return Math.round((buckets.cacheReadTokens / prompt) * 1e3) / 10;
}
function addInto(target, source) {
    target.inputTokens += source.inputTokens;
    target.outputTokens += source.outputTokens;
    target.cacheReadTokens += source.cacheReadTokens;
    target.cacheWriteTokens += source.cacheWriteTokens;
    return target;
}
function subtractFrom(target, source) {
    target.inputTokens -= source.inputTokens;
    target.outputTokens -= source.outputTokens;
    target.cacheReadTokens -= source.cacheReadTokens;
    target.cacheWriteTokens -= source.cacheWriteTokens;
    return target;
}
/** Extract the usage sample an event carries, if any. */
function sampleOf(event) {
    if (event.type === "assistant/chunk" && event.data?.chunk?.type === "usage")
        return {
            key: `${event.data.turn}:${event.data.step}`,
            usage: event.data.chunk.usage,
        };
    if (event.type === "assistant/message" && event.data?.usage !== void 0)
        return {
            key: `${event.data.turn}:${event.data.step}`,
            usage: event.data.usage,
        };
}
/** The `provider/model` attribution key of a usage sample, if known. */
function modelOf(event) {
    const source = event.data?.message?.source;
    if (source != null && typeof source.model === "string")
        return `${typeof source.provider === "string" && source.provider.length > 0 ? source.provider : "unknown"}/${source.model}`;
    const config = event.data?.header?.config;
    if (config != null && typeof config.model === "string")
        return `${typeof config.provider === "string" && config.provider.length > 0 ? config.provider : "unknown"}/${config.model}`;
}
/** Day entry: totals, per-model buckets, and the distinct sessions that produced usage. */
function entryOf(byDay, day) {
    let entry = byDay.get(day);
    if (entry === void 0) {
        entry = {
            totals: zeroBuckets(),
            models: /* @__PURE__ */ new Map(),
            sessionIds: /* @__PURE__ */ new Set(),
            turns: 0,
            tools: 0,
        };
        byDay.set(day, entry);
    }
    return entry;
}
/** Drop a day entry whose buckets went fully to zero (post-replacement). */
function pruneIfEmpty(byDay, day) {
    const entry = byDay.get(day);
    if (entry !== void 0 && totalTokens(entry.totals) <= 0) byDay.delete(day);
}
/**
 * One session's incremental fold state. `days` holds the already-folded
 * per-day entries; `lastSample`/`currentModel` keep replace-last-sample
 * semantics and model attribution across fold boundaries without replaying
 * the whole log.
 */
function createUsageState() {
    return {
        days: /* @__PURE__ */ new Map(),
        lastSample: null,
        currentModel: null,
        consumed: 0,
        lastSeq: null,
        startMs: null,
        endMs: null,
    };
}
/**
 * Fold a slice of NEW events onto an existing session state (mutating).
 * Replacements for the same (turn, step) subtract the previous sample's
 * buckets from the day/model bucket they were attributed to, so a slice
 * starting mid-step stays exact.
 * @param state - session fold state (mutated in place).
 * @param events - the new events, in seq order, starting after the last fold.
 */
function applyUsageDelta(state, events) {
    let last = state.lastSample;
    let currentModel = state.currentModel;
    for (const event of events) {
        if (event.type === "request/header") {
            const model = modelOf(event);
            if (model !== void 0) currentModel = model;
        }
        if (typeof event.time === "number") {
            if (state.startMs === null || state.startMs === void 0) state.startMs = event.time;
            state.endMs = event.time;
        }
        if (event.type === "turn/start" || event.type === "tool/call") {
            const day = dayKey(event.time);
            const entry = entryOf(state.days, day);
            if (event.type === "turn/start") entry.turns += 1;
            else entry.tools += 1;
        }
        const sample = sampleOf(event);
        if (sample === void 0) continue;
        const buckets = bucketsOf(sample.usage);
        const model = modelOf(event) ?? currentModel ?? "unknown/unknown";
        const day = dayKey(event.time);
        const entry = entryOf(state.days, day);
        if (last !== null && last.key === sample.key) {
            const previous = state.days.get(last.day);
            if (previous !== void 0) {
                subtractFrom(previous.totals, last.buckets);
                const previousModel = previous.models.get(last.model);
                if (previousModel !== void 0) {
                    subtractFrom(previousModel, last.buckets);
                    if (totalTokens(previousModel) <= 0) previous.models.delete(last.model);
                }
                if (day !== last.day) pruneIfEmpty(state.days, last.day);
            }
        }
        addInto(entry.totals, buckets);
        const modelBuckets = entry.models.get(model) ?? zeroBuckets();
        addInto(modelBuckets, buckets);
        entry.models.set(model, modelBuckets);
        last = {
            key: sample.key,
            day,
            buckets,
            model,
        };
    }
    state.lastSample = last;
    state.currentModel = currentModel;
}
/**
 * Merge every session state's days into one byDay map, tagging each entry
 * with the session ids that contributed (for the per-day session count).
 * @param byDay - accumulator Map (day → merged entry), mutated in place.
 * @param days - one session's day map from its fold state.
 * @param sessionId - that session's id.
 */
function mergeInto(byDay, days, sessionId) {
    for (const [day, entry] of days) {
        const merged = byDay.get(day);
        if (merged === void 0)
            byDay.set(day, {
                totals: { ...entry.totals },
                models: new Map(
                    [...entry.models].map(([model, buckets]) => [model, { ...buckets }])
                ),
                sessionIds: /* @__PURE__ */ new Set([sessionId]),
                turns: entry.turns ?? 0,
                tools: entry.tools ?? 0,
            });
        else {
            addInto(merged.totals, entry.totals);
            for (const [model, buckets] of entry.models) {
                const target = merged.models.get(model) ?? zeroBuckets();
                addInto(target, buckets);
                merged.models.set(model, target);
            }
            merged.sessionIds.add(sessionId);
            merged.turns += entry.turns ?? 0;
            merged.tools += entry.tools ?? 0;
        }
    }
}
/**
 * Summary statistics across the whole history: cumulative tokens, the best
 * single day, the longest session, and both streak lengths over the set of
 * days that saw usage.
 *
 * @param byDay - merged day map (day → entry).
 * @param sessionSpans - per-session `{ id, startMs, endMs }` spans.
 * @returns summary numbers for the header strip.
 */
function summarize(byDay, sessionSpans) {
    let totalTokensSum = 0;
    let peakDayTokens = 0;
    for (const entry of byDay.values()) {
        const total = totalTokens(entry.totals);
        totalTokensSum += total;
        if (total > peakDayTokens) peakDayTokens = total;
    }
    let longestSessionMs = 0;
    for (const span of sessionSpans) {
        const duration = Math.max(0, (span.endMs ?? span.startMs) - span.startMs);
        if (duration > longestSessionMs) longestSessionMs = duration;
    }
    const days = [...byDay.keys()].filter((day) => totalTokens(byDay.get(day).totals) > 0).sort();
    let longestStreakDays = 0;
    let run = 0;
    let previousMs = null;
    for (const day of days) {
        const ms = Date.parse(`${day}T00:00:00.000Z`);
        run = previousMs !== null && ms - previousMs === 864e5 ? run + 1 : 1;
        if (run > longestStreakDays) longestStreakDays = run;
        previousMs = ms;
    }
    let currentStreakDays = 0;
    if (days.length > 0) {
        const last = Date.parse(`${days[days.length - 1]}T00:00:00.000Z`);
        const today = Date.parse(`${dayKey(Date.now())}T00:00:00.000Z`);
        const gap = Math.round((today - last) / 864e5);
        if (gap >= 0 && gap <= 1) {
            currentStreakDays = 1;
            for (let i = days.length - 1; i > 0; i -= 1) {
                if (
                    Date.parse(`${days[i]}T00:00:00.000Z`) -
                        Date.parse(`${days[i - 1]}T00:00:00.000Z`) !==
                    864e5
                )
                    break;
                currentStreakDays += 1;
            }
        }
    }
    return {
        totalTokens: totalTokensSum,
        peakDayTokens,
        longestSessionMs,
        currentStreakDays,
        longestStreakDays,
    };
}
/** Compact wire shape: sorted days with totals, hit rate, session count, models. */
function renderUsage(byDay, generatedAt, sessionSpans = []) {
    const days = [];
    for (const day of [...byDay.keys()].sort()) {
        const entry = byDay.get(day);
        days.push({
            date: day,
            tokens: totalTokens(entry.totals),
            inputTokens: entry.totals.inputTokens,
            outputTokens: entry.totals.outputTokens,
            cacheReadTokens: entry.totals.cacheReadTokens,
            cacheWriteTokens: entry.totals.cacheWriteTokens,
            cacheHitRate: cacheHitRate(entry.totals),
            sessions: entry.sessionIds.size,
            turns: entry.turns ?? 0,
            tools: entry.tools ?? 0,
            models: [...entry.models.entries()]
                .map(([model, buckets]) => ({
                    model,
                    ...buckets,
                    tokens: totalTokens(buckets),
                }))
                .sort((a, b) => b.tokens - a.tokens),
        });
    }
    return {
        generatedAt,
        days,
        summary: summarize(byDay, sessionSpans),
    };
}
//#endregion
//#region src/index.js
/**
 * dsh-usage-hub-5fffx — host half.
 *
 * Registers one read-only, loopback-only endpoint on the web server:
 *   GET /api/dsh-usage-hub-5fffx/days — per-day token usage across every session
 *
 * The browser half consumes it for the GitHub-style usage heatmap. Usage
 * aggregation is INCREMENTAL: per-session fold state is cached in memory and
 * persisted to `<DSH_HOME>/storages/dsh-usage-hub-cache.json`; each request
 * folds only the events added since the last fold (live sessions fold their
 * in-memory tail; persisted sessions read the delta through the storage
 * backend's opaque revision when available). Steady-state cost stays
 * O(new events) no matter how large the logs grow.
 *
 * @module dsh-usage-hub-5fffx
 */
/** Stable Cordis plugin name. */
const name = "dsh-usage-hub-5fffx";
/**
 * Services required before this plugin activates.
 *
 * `deepseekAccount` is deliberately absent: the balance view is optional and
 * the plugin must still load on profiles that have no account platform. That
 * service is read lazily per request instead.
 */
const inject = ["webServer", "sessions", "sessionPersistence"];
const DAYS_PATH = "/api/dsh-usage-hub-5fffx/days";
const CACHE_VERSION = 2;
/** Write a JSON response. */
function json(res, status, value) {
    res.setHeader("Cache-Control", "no-store");
    res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(value));
}
const LOOPBACK_ADDRESSES = /* @__PURE__ */ new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
const LOOPBACK_HOSTNAMES = /* @__PURE__ */ new Set(["localhost", "127.0.0.1", "[::1]"]);
function isLoopbackAddress(address) {
    return typeof address === "string" && LOOPBACK_ADDRESSES.has(address);
}
function isLoopbackHostHeader(req) {
    const host = req.headers?.host;
    if (typeof host !== "string") return false;
    const bare = host.replace(/:\d+$/, "").toLowerCase();
    return LOOPBACK_HOSTNAMES.has(bare);
}
/**
 * Refuse non-loopback callers and non-GET methods before any work. The exact
 * routes bypass the connection plugin's RPC trust fence, so each handler
 * applies its own loopback fence.
 */
function rejectForeignCaller(req, res) {
    if (req.method !== "GET") {
        json(res, 405, {
            ok: false,
            error: "method-not-allowed",
        });
        return true;
    }
    const origin = req.headers.origin;
    const host = req.headers.host;
    if (
        isLoopbackAddress(req.socket?.remoteAddress) &&
        isLoopbackHostHeader(req) &&
        (!origin || origin === "http://" + host || origin === "https://" + host)
    )
        return false;
    json(res, 403, {
        ok: false,
        error: "forbidden",
    });
    return true;
}
/** Cache file location under the dsh home. */
function cachePath() {
    const home = process.env.DSH_HOME ?? join(homedir(), ".dsh");
    return join(home, "storages", "dsh-usage-hub-cache.json");
}
let loadedCache = null;
let loadPromise = null;
function serializeDayMap(days) {
    const out = {};
    for (const [day, entry] of days)
        out[day] = {
            totals: entry.totals,
            models: [...entry.models.entries()],
            turns: entry.turns ?? 0,
            tools: entry.tools ?? 0,
        };
    return out;
}
function parseDayMap(raw) {
    const days = /* @__PURE__ */ new Map();
    if (raw === null || typeof raw !== "object") return days;
    for (const [day, entry] of Object.entries(raw)) {
        if (entry === null || typeof entry !== "object") continue;
        days.set(day, {
            totals: {
                inputTokens: entry.totals?.inputTokens ?? 0,
                outputTokens: entry.totals?.outputTokens ?? 0,
                cacheReadTokens: entry.totals?.cacheReadTokens ?? 0,
                cacheWriteTokens: entry.totals?.cacheWriteTokens ?? 0,
            },
            models: new Map(Array.isArray(entry.models) ? entry.models : []),
            turns: typeof entry.turns === "number" ? entry.turns : 0,
            tools: typeof entry.tools === "number" ? entry.tools : 0,
        });
    }
    return days;
}
function serializeSession(state) {
    return {
        kind: state.kind,
        revision: state.revision,
        consumed: state.consumed,
        lastSeq: state.lastSeq,
        startMs: state.startMs,
        endMs: state.endMs,
        days: serializeDayMap(state.days),
        lastSample: state.lastSample,
        currentModel: state.currentModel,
    };
}
function parseSession(entry) {
    if (entry === null || typeof entry !== "object") return createUsageState();
    const state = createUsageState();
    state.kind = entry.kind;
    state.revision = entry.revision;
    state.consumed = typeof entry.consumed === "number" ? entry.consumed : 0;
    if (typeof entry.lastSeq === "number") state.lastSeq = entry.lastSeq;
    if (typeof entry.startMs === "number") state.startMs = entry.startMs;
    if (typeof entry.endMs === "number") state.endMs = entry.endMs;
    state.days = parseDayMap(entry.days);
    state.lastSample = entry.lastSample ?? null;
    state.currentModel = entry.currentModel ?? null;
    return state;
}
/** Load the cache once per process; any corruption degrades to a fresh cache. */
async function loadCache() {
    if (loadedCache !== null) return loadedCache;
    loadPromise ??= (async () => {
        const fresh = {
            version: CACHE_VERSION,
            sessions: Object.create(null),
        };
        try {
            const parsed = JSON.parse(await readFile(cachePath(), "utf8"));
            if (
                parsed?.version === CACHE_VERSION &&
                typeof parsed.sessions === "object" &&
                parsed.sessions !== null
            ) {
                const sessions = Object.create(null);
                for (const [id, entry] of Object.entries(parsed.sessions))
                    if (typeof id === "string" && id.length > 0) sessions[id] = parseSession(entry);
                return {
                    version: CACHE_VERSION,
                    sessions,
                };
            }
        } catch {}
        return fresh;
    })();
    loadedCache = await loadPromise;
    return loadedCache;
}
/** Persist the cache atomically (temp + rename); failures are logged, never fatal. */
async function saveCache(ctx, cache) {
    try {
        const path = cachePath();
        await mkdir(dirname(path), { recursive: true });
        const serialized = {
            version: CACHE_VERSION,
            sessions: Object.create(null),
        };
        for (const [id, state] of Object.entries(cache.sessions))
            serialized.sessions[id] = serializeSession(state);
        const tmp = `${path}.tmp`;
        await writeFile(tmp, JSON.stringify(serialized), "utf8");
        await rename(tmp, path);
    } catch (error) {
        ctx.logger.warn(`dsh-usage-hub-5fffx: saving usage cache failed`);
    }
}
/** Single-flight guard: concurrent requests share one run, then release it. */
function singleFlight() {
    let inflight = null;
    return (run) => {
        if (inflight !== null) return inflight;
        inflight = run().finally(() => {
            inflight = null;
        });
        return inflight;
    };
}
const withUsageLock = singleFlight();
const withBalanceLock = singleFlight();
/** This package's version, for the platform client header. Read at runtime so
 *  it cannot drift from package.json. */
function packageVersion() {
    try {
        return createRequire(import.meta.url)("../package.json").version;
    } catch {
        return "0.0.0";
    }
}
function localeOf(req) {
    const header = req.headers?.["accept-language"];
    if (typeof header !== "string") return "en-US";
    const first = header.split(",")[0]?.trim();
    if (first === void 0 || !/^[a-z]{2}(-[A-Za-z]{2})?/.test(first)) return "en-US";
    return first.replace("_", "-");
}
/** Number of events in a slice (the fold's cursor advances by this much). */
function countEvents(events) {
    return Array.isArray(events) ? events.length : 0;
}
/** The `seq` of the last event in a slice, or undefined when it carries none. */
function lastSeqOf(events) {
    if (!Array.isArray(events) || events.length === 0) return void 0;
    const seq = events[events.length - 1]?.seq;
    return typeof seq === "number" ? seq : void 0;
}
/**
 * Read persisted session events from array offset `from`, across the two
 * persistence shapes dsh has shipped:
 *
 *   - `0.2.x`: `open(id, 'read')` yields a handle whose `read(offset, length)`
 *     returns `{ events, eventState }`, sliced by event index. The handle also
 *     enforces monotonicity itself: it throws when the stored log shrank below
 *     a prefix this handle already observed.
 *   - older builds: `readFrom(id, fromSeq)`, sliced by event seq.
 *
 * The caller decides whether the returned slice is a delta or a rewrite by
 * comparing `seq` values, so an empty slice stays a normal no-op.
 *
 * @param persistence - the `sessionPersistence` service.
 * @param id - session id.
 * @param from - events already folded, as an index (0.2.x) or seq (legacy).
 * @returns the events from `from` onward.
 */
async function readPersistedEvents(persistence, id, from) {
    if (typeof persistence.open !== "function" && typeof persistence.readFrom === "function") {
        const { events } = await persistence.readFrom(id, from);
        return events ?? [];
    }
    if (typeof persistence.open !== "function")
        throw new Error("sessionPersistence exposes neither open() nor readFrom()");
    const handle = await persistence.open(id, "read");
    try {
        const { events } = await handle.read(from);
        return events ?? [];
    } finally {
        await handle.close?.();
    }
}
/** Reset a fold state in place. */
function resetFold(state) {
    state.days = /* @__PURE__ */ new Map();
    state.lastSample = null;
    state.currentModel = null;
    state.consumed = 0;
    delete state.startMs;
    delete state.endMs;
    state.lastSeq = null;
}
/**
 * Collect per-day usage across live and persisted sessions, incrementally.
 *
 * Live sessions fold only the in-memory events added since the last fold.
 * Persisted sessions skip aggregation when the backend's opaque revision is
 * unchanged; when it changes, the delta must be contiguous with the last
 * folded seq — a gap or a rewrite triggers a full refold. Sessions that
 * vanished are dropped; a session switching between live/persisted is
 * refolded from scratch to stay exact.
 */
async function collectUsage(ctx) {
    return withUsageLock(async () => {
        const cache = await loadCache();
        cache.sessions = Object.assign(Object.create(null), cache.sessions);
        let dirty = false;
        const live = ctx.get("sessions");
        const attached = /* @__PURE__ */ new Set();
        if (live !== void 0)
            for (const session of live.list()) {
                const liveEvents = Array.isArray(session.events) ? session.events : [];
                if (liveEvents.length === 0) continue;
                attached.add(session.id);
                const state = cache.sessions[session.id] ?? createUsageState();
                if (state.kind !== "live") {
                    resetFold(state);
                    dirty = true;
                }
                const count = liveEvents.length;
                if (
                    count < (state.consumed ?? 0) ||
                    (state.consumed &&
                        state.lastSeq != null &&
                        liveEvents[state.consumed - 1]?.seq !== state.lastSeq)
                ) {
                    resetFold(state);
                }
                if ((state.consumed ?? 0) < count) {
                    applyUsageDelta(state, liveEvents.slice(state.consumed ?? 0));
                    state.consumed = count;
                    state.lastSeq = lastSeqOf(liveEvents);
                    dirty = true;
                }
                state.kind = "live";
                delete state.revision;
                cache.sessions[session.id] = state;
            }
        const persistence = ctx.get("sessionPersistence");
        const persistedIds = /* @__PURE__ */ new Set();
        if (persistence !== void 0) {
            let snapshots = null;
            if (typeof persistence.listSnapshots === "function")
                try {
                    snapshots = await persistence.listSnapshots();
                } catch (error) {
                    ctx.logger.warn(`dsh-usage-hub-5fffx: listSnapshots failed, falling back to list()`);
                }
            if (snapshots === null)
                snapshots = (await persistence.list())
                    .map((entry) =>
                        entry !== null && typeof entry === "object" && entry.header !== void 0
                            ? entry
                            : {
                                  header: entry,
                                  revision: void 0,
                              }
                    )
                    .filter(
                        (entry) =>
                            entry.header !== null &&
                            typeof entry.header === "object" &&
                            typeof entry.header.id === "string"
                    );
            const metas = snapshots.map((entry) => entry.header);
            const revisionOf = /* @__PURE__ */ new Map();
            for (const entry of snapshots) revisionOf.set(entry.header.id, entry.revision);
            for (const meta of metas) {
                persistedIds.add(meta.id);
                if (attached.has(meta.id)) continue;
                const state = cache.sessions[meta.id] ?? createUsageState();
                const revision = revisionOf.get(meta.id);
                if (
                    state.kind !== "persisted" ||
                    revision === void 0 ||
                    revision !== state.revision
                )
                    try {
                        const wasPersisted = state.kind === "persisted";
                        const from = wasPersisted ? (state.consumed ?? 0) : 0;
                        const events = await readPersistedEvents(persistence, meta.id, from);
                        if (!wasPersisted) resetFold(state);
                        const first = events[0];
                        const expected = state.lastSeq == null ? void 0 : state.lastSeq + 1;
                        if (
                            from > 0 &&
                            ((!first && revision !== state.revision) ||
                                (first && expected != null && first.seq !== expected))
                        ) {
                            const allEvents = await readPersistedEvents(persistence, meta.id, 0);
                            resetFold(state);
                            applyUsageDelta(state, allEvents);
                            state.consumed = countEvents(allEvents);
                            state.lastSeq = lastSeqOf(allEvents);
                        } else if (events.length > 0) {
                            applyUsageDelta(state, events);
                            state.consumed = from + countEvents(events);
                            state.lastSeq = lastSeqOf(events) ?? state.lastSeq;
                        }
                        state.kind = "persisted";
                        if (revision !== void 0) state.revision = revision;
                        else delete state.revision;
                        dirty = true;
                    } catch (error) {
                        ctx.logger.warn(`dsh-usage-hub-5fffx: reading persisted session failed`);
                    }
                cache.sessions[meta.id] = state;
            }
        }
        for (const id of Object.keys(cache.sessions))
            if (!attached.has(id) && !persistedIds.has(id)) {
                delete cache.sessions[id];
                dirty = true;
            }
        const byDay = /* @__PURE__ */ new Map();
        const sessionSpans = [];
        for (const [id, state] of Object.entries(cache.sessions)) {
            mergeInto(byDay, state.days, id);
            if (typeof state.startMs === "number")
                sessionSpans.push({
                    id,
                    startMs: state.startMs,
                    endMs: state.endMs ?? state.startMs,
                });
        }
        if (dirty) await saveCache(ctx, cache);
        return renderUsage(byDay, Date.now(), sessionSpans);
    });
}
/** Register one loopback-fenced GET route that answers JSON. */
function route(ctx, path, label, produce) {
    ctx.effect(
        () =>
            ctx.webServer.register({
                kind: "exact",
                auth: "required",
                path,
                handler: (req, res, peer) => {
                    if (
                        !peer ||
                        (req.headers["sec-fetch-site"] &&
                            req.headers["sec-fetch-site"] !== "same-origin")
                    )
                        return json(res, 403, { ok: false });
                    if (rejectForeignCaller(req, res)) return;
                    produce(req)
                        .then((result) => {
                            json(res, 200, {
                                ok: true,
                                ...result,
                            });
                        })
                        .catch((error) => {
                            ctx.logger.warn(`dsh-usage-hub-5fffx: ${label} failed`);
                            json(res, 500, {
                                ok: false,
                                error: "internal",
                                message: "Request failed",
                            });
                        });
                },
            }),
        `dsh-usage-hub-5fffx: ${label} route`
    );
}
/**
 * Host plugin body: register the loopback-fenced usage and balance endpoints.
 * No Config export: this plugin takes no configuration (the ~standard /
 * schemastery schema machinery stays out of the picture entirely).
 * @param ctx - host root context.
 */
function apply(ctx) {
    attachProviderStats(ctx);
    if (
        process.platform === "win32" &&
        process.env.DSH_USAGE_HUB_WEBVIEW === "1" &&
        existsSync(new URL("../windows/bin/DshRecharge.exe", import.meta.url))
    )
        attachRecharge(ctx);
    route(ctx, DAYS_PATH, "days", (req) => collectUsage(ctx));
}
//#endregion
export { apply, collectUsage, inject, name };

const providerSpecs = [
    ["deepseek-account", "DeepSeek"],
    [
        "moonshotai-cn",
        "Kimi",
        "MOONSHOTAI_CN_API_KEY",
        "https://api.moonshot.cn/v1/users/me/balance",
    ],
    ["stepfun", "阶跃星辰", "STEPFUN_API_KEY", "https://api.stepfun.com/v1/accounts"],
    [
        "minimax-cn",
        "MiniMax",
        "MINIMAX_CN_API_KEY",
        "https://api.minimaxi.com/account/query_balance",
    ],
];
function asAmount(value) {
    if (
        typeof value !== "number" &&
        !(typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value.trim()))
    )
        return null;
    return Number.isFinite(Number(value)) ? Number(value) : null;
}
function currencyValue(amount, currency = "CNY") {
    return new Intl.NumberFormat("zh-CN", {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 4,
    }).format(amount);
}
async function providerRequest(url, key) {
    const response = await fetch(url, {
        headers: { Authorization: "Bearer " + key, Accept: "application/json" },
        redirect: "error",
        signal: AbortSignal.timeout(8500),
        cache: "no-store",
    });
    if (!response.ok) {
        await response.body?.cancel();
        return {
            error: [401, 403].includes(response.status) ? "无查询权限" : "HTTP " + response.status,
        };
    }
    const body = await response.json();
    if (body?.base_resp?.status_code || body?.error) return { error: "接口未授权或不适用" };
    return { body: body.data ?? body };
}
function providerMoney(id, data) {
    const row = Array.isArray(data) ? data[0] : data;
    const raw =
        id === "stepfun"
            ? row?.balance
            : id === "minimax-cn"
              ? row?.available_amount
              : row?.available_balance;
    const amount = asAmount(raw);
    if (amount === null) return null;
    const currency = /^[A-Z]{3}$/.test(row.currency) ? row.currency : "CNY";
    return { value: currencyValue(amount, currency), label: "可用余额" };
}
async function accountReadout(ctx, req, spec) {
    const [id, , ref, url] = spec;
    if (id === "deepseek-account") {
        const account = ctx.get("deepseekAccount");
        if (!account?.getBalance) return { error: "账户服务不可用" };
        const result = await withBalanceLock(() =>
            account.getBalance({
                version: packageVersion(),
                locale: localeOf(req),
                timezoneOffsetSeconds: -new Date().getTimezoneOffset() * 60,
            })
        );
        if (result?.status !== "ready") return { error: "请检查登录状态" };
        const sums = new Map();
        for (const wallet of [...(result.value ?? []), ...(result.bonusWallets ?? [])]) {
            const amount = asAmount(wallet?.balance);
            if (amount !== null && /^[A-Z]{3}$/.test(wallet.currency)) {
                sums.set(wallet.currency, (sums.get(wallet.currency) ?? 0) + amount);
            }
        }
        if (!sums.size) return { error: "未返回钱包余额" };
        return {
            value: [...sums].map(([c, n]) => currencyValue(n, c)).join(" / "),
            label: "含赠金",
        };
    }
    const service = ctx.get("credentials");
    if (!service?.resolve) return { error: "凭据服务不可用" };
    const key = (await service.resolve(ref))?.value?.trim();
    if (!key) return { error: "未配置密钥" };
    const response = await providerRequest(url, key);
    const money = providerMoney(id, response.body);
    if (money) return money;
    if (id === "minimax-cn") {
        const plan = await providerRequest("https://api.minimaxi.com/v1/token_plan/remains", key);
        const entries = plan.body?.model_remains;
        if (Array.isArray(entries)) {
            const entry = entries.find((item) => /MiniMax-M4/i.test(item.model_name)) ?? entries[0];
            const left = asAmount(entry?.current_interval_usage_count);
            const total = asAmount(entry?.current_interval_total_count);
            if (left !== null && total > 0 && left >= 0 && left <= total) {
                return {
                    value: left + " / " + total,
                    label: "套餐剩余 · " + String(entry.model_name ?? "当前周期").slice(0, 36),
                };
            }
        }
    }
    return { error: response.error ?? "未返回可用余额" };
}
function attachProviderStats(ctx) {
    const pending = new Map();
    for (const spec of providerSpecs) {
        const id = spec[0];
        ctx.effect(
            () =>
                ctx.webServer.register({
                    kind: "exact",
                    auth: "required",
                    path: "/api/dsh-usage-hub-5fffx/provider/" + id,
                    handler: async (req, res, peer) => {
                        if (
                            !peer ||
                            (req.headers["sec-fetch-site"] &&
                                req.headers["sec-fetch-site"] !== "same-origin")
                        )
                            return json(res, 403, { ok: false });
                        if (rejectForeignCaller(req, res)) return;
                        if (
                            req.headers["x-usage-hub-panel"] !== "providers" ||
                            (req.headers["sec-fetch-site"] &&
                                req.headers["sec-fetch-site"] !== "same-origin")
                        ) {
                            return json(res, 403, { ok: false });
                        }
                        res.setHeader("Cache-Control", "no-store");
                        if (!pending.has(id)) {
                            const task = accountReadout(ctx, req, spec)
                                .catch((e) => ({
                                    error: e?.name === "TimeoutError" ? "查询超时" : "查询失败",
                                }))
                                .finally(() => pending.delete(id));
                            pending.set(id, task);
                        }
                        json(res, 200, { ok: true, ...(await pending.get(id)) });
                    },
                }),
            "dsh-usage-hub-5fffx: provider " + id
        );
    }
}

import { spawn as launchRecharge } from "node:child_process";
import { fileURLToPath as rechargeFile } from "node:url";

function attachRecharge(ctx) {
    const windows = new Map();
    const exe = rechargeFile(new URL("../windows/bin/DshRecharge.exe", import.meta.url));
    async function start(id) {
        const previous = windows.get(id);
        if (previous && previous.proc.exitCode === null && previous.proc.stdin.writable) {
            previous.proc.stdin.write("focus\n");
            return previous.ready;
        }
        const env = {};
        for (const name of [
            "SystemRoot",
            "WINDIR",
            "TEMP",
            "TMP",
            "USERPROFILE",
            "LOCALAPPDATA",
            "APPDATA",
            "ProgramFiles",
            "ProgramFiles(x86)",
            "ProgramData",
            "USERNAME",
            "USERDOMAIN",
            "HOMEDRIVE",
            "HOMEPATH",
            "SystemDrive",
        ]) {
            if (process.env[name]) env[name] = process.env[name];
        }
        env.DSH_USAGE_HUB_DATA = join(dirname(cachePath()), "dsh-usage-hub-webview");
        env.TEMP = env.TMP = join(env.DSH_USAGE_HUB_DATA, "temp");
        await mkdir(env.TEMP, { recursive: true });
        env.PATH = join(env.SystemRoot, "System32") + ";" + env.SystemRoot;
        const proc = launchRecharge(exe, [id], {
            cwd: dirname(exe),
            env,
            stdio: ["pipe", "pipe", "ignore"],
        });
        const state = { proc };
        windows.set(id, state);
        proc.stdin.on("error", () => {});
        state.ready = new Promise((resolve) => {
            const timer = setTimeout(() => {
                resolve(false);
                if (proc.stdin.writable) proc.stdin.end("close\n");
            }, 25000);
            const done = () => {
                clearTimeout(timer);
                if (windows.get(id) === state) windows.delete(id);
                resolve(false);
            };
            proc.once("error", done);
            proc.once("exit", done);
            let line = "";
            proc.stdout.on("data", (chunk) => {
                line = (line + chunk.toString()).slice(-128);
                if (line.includes("ready")) {
                    clearTimeout(timer);
                    resolve(true);
                }
            });
        });
        return state.ready;
    }
    ctx.effect(() => {
        const disposers = providerSpecs.map(([id]) =>
            ctx.webServer.register({
                kind: "exact",
                auth: "required",
                path: "/api/dsh-usage-hub-5fffx/recharge/" + id,
                handler: async (req, res, peer) => {
                    if (
                        !peer ||
                        (req.headers["sec-fetch-site"] &&
                            req.headers["sec-fetch-site"] !== "same-origin")
                    )
                        return json(res, 403, { ok: false });
                    res.setHeader("Cache-Control", "no-store");
                    if (
                        !isLoopbackAddress(req.socket?.remoteAddress) ||
                        !isLoopbackHostHeader(req) ||
                        req.headers["x-usage-hub-panel"] !== "recharge" ||
                        (req.headers["sec-fetch-site"] &&
                            req.headers["sec-fetch-site"] !== "same-origin") ||
                        (req.headers.origin &&
                            req.headers.origin !== "http://" + req.headers.host &&
                            req.headers.origin !== "https://" + req.headers.host)
                    ) {
                        return json(res, 403, { ok: false });
                    }
                    if (req.method === "GET") return json(res, 200, { active: windows.has(id) });
                    if (req.method !== "POST") return json(res, 405, { ok: false });
                    try {
                        const ok = await start(id);
                        json(res, ok ? 200 : 503, { ok });
                    } catch {
                        json(res, 503, { ok: false });
                    }
                },
            })
        );
        return () => {
            for (const { proc } of windows.values())
                if (proc.stdin.writable) proc.stdin.end("close\n");
            for (const dispose of disposers) if (typeof dispose === "function") dispose();
        };
    }, "dsh-usage-hub-5fffx: recharge windows");
}
