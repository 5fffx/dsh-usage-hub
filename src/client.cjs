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
let react = require("react");
let react_jsx_runtime = require("react/jsx-runtime");
//#region src/client/ContextLens.jsx
/**
 * ContextLens — session-header entry that visualizes the official token-meter
 * projections for the current session: window occupancy with a segmented
 * system/tools/messages bar, per-bucket session totals, and the KV-cache hit
 * rate. Know what fills the window before compaction decides for you.
 */
/** fmt: 58123 → "58.1K", 1234567 → "1.23M". */
function fmt(n) {
    if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
    if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
    return String(n);
}
/** pct for a filled ratio row; keeps 0 when the part is empty. */
function pct(part, total) {
    if (!total || part <= 0) return 0;
    return Math.max(1, Math.round((100 * part) / total));
}
/**
 * The header trigger + popover panel.
 * @param props - session standard kit (sessionId, useProjection) + locale.
 */
function ContextLens({ useProjection, t }) {
    const usage = useProjection("tokenUsage");
    const pressure = useProjection("contextPressure");
    const breakdown = useProjection("contextBreakdown");
    const [open, setOpen] = (0, react.useState)(false);
    const rootRef = (0, react.useRef)(null);
    const hasData = usage !== void 0 || pressure !== void 0 || breakdown !== void 0;
    (0, react.useEffect)(() => {
        if (!open) return;
        const close = (e) => {
            if (e.target instanceof Node && !rootRef.current?.contains(e.target)) setOpen(false);
        };
        document.addEventListener("pointerdown", close);
        return () => {
            document.removeEventListener("pointerdown", close);
        };
    }, [open]);
    const window_ = pressure?.contextWindow;
    const used = pressure?.pressureTokens;
    const usedPct = window_ && used !== void 0 ? Math.min(100, (100 * used) / window_) : void 0;
    const sys = breakdown?.systemTokens ?? 0;
    const tools = breakdown?.toolsTokens ?? 0;
    const msgs = breakdown?.messageTokens ?? 0;
    const compTotal = sys + tools + msgs;
    const inTok = usage?.uncachedInputTokens ?? 0;
    const crTok = usage?.cacheReadTokens ?? 0;
    const cwTok = usage?.cacheWriteTokens ?? 0;
    const outTok = usage?.outputTokens ?? 0;
    const promptTok = inTok + crTok + cwTok;
    const hit = promptTok > 0 ? (100 * crTok) / promptTok : void 0;
    const triggerLabel = usedPct !== void 0 ? `${Math.round(usedPct)}%` : t("lens.title");
    return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
        className: "duh-wrap",
        ref: rootRef,
        children: [
            /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
                type: "button",
                className: "duh-trigger",
                "data-open": open || void 0,
                "aria-haspopup": "dialog",
                "aria-expanded": open,
                onClick: () => {
                    setOpen((v) => !v);
                },
                title: t("lens.title"),
                children: [
                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Ring, { value: usedPct }),
                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
                        className: "duh-trigger-text",
                        children: triggerLabel,
                    }),
                ],
            }),
            open &&
                /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                    className: "duh-panel",
                    role: "dialog",
                    "aria-label": t("lens.title"),
                    children: [
                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)("header", {
                            className: "duh-head",
                            children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
                                className: "duh-title",
                                children: t("lens.title"),
                            }),
                        }),
                        !hasData &&
                            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
                                className: "duh-hint",
                                children: t("lens.empty"),
                            }),
                        hasData &&
                            usage === void 0 &&
                            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
                                className: "duh-hint",
                                children: t("lens.absent"),
                            }),
                        hasData &&
                            /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                                className: "duh-body",
                                children: [
                                    window_ !== void 0 &&
                                        used !== void 0 &&
                                        /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
                                            className: "duh-section",
                                            children: [
                                                /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                                                    className: "duh-rowhead",
                                                    children: [
                                                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                                            "span",
                                                            { children: t("lens.window") }
                                                        ),
                                                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                                            "span",
                                                            {
                                                                className: "duh-num",
                                                                children: t("lens.windowOf", {
                                                                    used: fmt(used),
                                                                    total: fmt(window_),
                                                                }),
                                                            }
                                                        ),
                                                    ],
                                                }),
                                                /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                                                    className: "duh-track",
                                                    role: "img",
                                                    "aria-label": `${Math.round(usedPct)}%`,
                                                    children: [
                                                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                                            "span",
                                                            {
                                                                className: "duh-seg duh-seg-system",
                                                                style: {
                                                                    width: `${pct(sys, window_)}%`,
                                                                },
                                                            }
                                                        ),
                                                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                                            "span",
                                                            {
                                                                className: "duh-seg duh-seg-tools",
                                                                style: {
                                                                    width: `${pct(tools, window_)}%`,
                                                                },
                                                            }
                                                        ),
                                                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                                            "span",
                                                            {
                                                                className:
                                                                    "duh-seg duh-seg-messages",
                                                                style: {
                                                                    width: `${pct(msgs, window_)}%`,
                                                                },
                                                            }
                                                        ),
                                                    ],
                                                }),
                                            ],
                                        }),
                                    compTotal > 0 &&
                                        /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
                                            className: "duh-section",
                                            children: [
                                                /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                                    className: "duh-rowhead",
                                                    children: /* @__PURE__ */ (0,
                                                    react_jsx_runtime.jsx)("span", {
                                                        children: t("lens.composition"),
                                                    }),
                                                }),
                                                /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                                    CompRow,
                                                    {
                                                        label: t("lens.system"),
                                                        dot: "duh-dot-system",
                                                        value: sys,
                                                        total: compTotal,
                                                    }
                                                ),
                                                /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                                    CompRow,
                                                    {
                                                        label: t("lens.tools"),
                                                        dot: "duh-dot-tools",
                                                        value: tools,
                                                        total: compTotal,
                                                    }
                                                ),
                                                /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                                    CompRow,
                                                    {
                                                        label: t("lens.messages"),
                                                        dot: "duh-dot-messages",
                                                        value: msgs,
                                                        total: compTotal,
                                                    }
                                                ),
                                                /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
                                                    className: "duh-footnote",
                                                    children: t("lens.approx"),
                                                }),
                                            ],
                                        }),
                                    usage !== void 0 &&
                                        /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
                                            className: "duh-section",
                                            children: [
                                                /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                                    className: "duh-rowhead",
                                                    children: /* @__PURE__ */ (0,
                                                    react_jsx_runtime.jsx)("span", {
                                                        children: t("lens.sessionTotal"),
                                                    }),
                                                }),
                                                /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                                                    className: "duh-stat",
                                                    children: [
                                                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                                            "span",
                                                            {
                                                                className: "duh-stat-label",
                                                                children: t("lens.input"),
                                                            }
                                                        ),
                                                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                                            "span",
                                                            {
                                                                className: "duh-num",
                                                                children: fmt(inTok),
                                                            }
                                                        ),
                                                    ],
                                                }),
                                                /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                                                    className: "duh-stat",
                                                    children: [
                                                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                                            "span",
                                                            {
                                                                className: "duh-stat-label",
                                                                children: t("lens.cacheRead"),
                                                            }
                                                        ),
                                                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                                            "span",
                                                            {
                                                                className: "duh-num",
                                                                children: fmt(crTok),
                                                            }
                                                        ),
                                                    ],
                                                }),
                                                /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                                                    className: "duh-stat",
                                                    children: [
                                                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                                            "span",
                                                            {
                                                                className: "duh-stat-label",
                                                                children: t("lens.cacheWrite"),
                                                            }
                                                        ),
                                                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                                            "span",
                                                            {
                                                                className: "duh-num",
                                                                children: fmt(cwTok),
                                                            }
                                                        ),
                                                    ],
                                                }),
                                                /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                                                    className: "duh-stat",
                                                    children: [
                                                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                                            "span",
                                                            {
                                                                className: "duh-stat-label",
                                                                children: t("lens.output"),
                                                            }
                                                        ),
                                                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                                            "span",
                                                            {
                                                                className: "duh-num",
                                                                children: fmt(outTok),
                                                            }
                                                        ),
                                                    ],
                                                }),
                                                hit !== void 0 &&
                                                    /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(
                                                        "div",
                                                        {
                                                            className: "duh-hitblock",
                                                            children: [
                                                                /* @__PURE__ */ (0,
                                                                react_jsx_runtime.jsxs)("div", {
                                                                    className: "duh-rowhead",
                                                                    children: [
                                                                        /* @__PURE__ */ (0,
                                                                        react_jsx_runtime.jsx)(
                                                                            "span",
                                                                            {
                                                                                children:
                                                                                    t(
                                                                                        "lens.cacheHit"
                                                                                    ),
                                                                            }
                                                                        ),
                                                                        /* @__PURE__ */ (0,
                                                                        react_jsx_runtime.jsxs)(
                                                                            "span",
                                                                            {
                                                                                className:
                                                                                    "duh-num",
                                                                                children: [
                                                                                    hit.toFixed(0),
                                                                                    "%",
                                                                                ],
                                                                            }
                                                                        ),
                                                                    ],
                                                                }),
                                                                /* @__PURE__ */ (0,
                                                                react_jsx_runtime.jsx)("div", {
                                                                    className: "duh-track",
                                                                    children: /* @__PURE__ */ (0,
                                                                    react_jsx_runtime.jsx)("span", {
                                                                        className:
                                                                            "duh-seg duh-seg-hit",
                                                                        style: {
                                                                            width: `${Math.max(1, Math.round(hit))}%`,
                                                                        },
                                                                    }),
                                                                }),
                                                            ],
                                                        }
                                                    ),
                                            ],
                                        }),
                                ],
                            }),
                    ],
                }),
        ],
    });
}
/** 12px occupancy ring on the trigger; hollow until pressure is known. */
function Ring({ value }) {
    const r = 5;
    const c = 2 * Math.PI * r;
    const filled = value === void 0 ? 0 : Math.min(1, value / 100);
    return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
        className: "duh-ring",
        width: "14",
        height: "14",
        viewBox: "0 0 14 14",
        "aria-hidden": "true",
        children: [
            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
                cx: "7",
                cy: "7",
                r,
                className: "duh-ring-bg",
            }),
            filled > 0 &&
                /* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
                    cx: "7",
                    cy: "7",
                    r,
                    className: "duh-ring-fg",
                    strokeDasharray: `${c * filled} ${c}`,
                    strokeLinecap: "round",
                    transform: "rotate(-90 7 7)",
                }),
        ],
    });
}
/** One composition row: color dot + label + share bar + tokens. */
function CompRow({ label, dot, value, total }) {
    return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
        className: "duh-comp",
        children: [
            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: `duh-dot ${dot}` }),
            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
                className: "duh-comp-label",
                children: label,
            }),
            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                className: "duh-comp-track",
                children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
                    className: "duh-comp-fill",
                    style: { width: `${pct(value, total)}%` },
                }),
            }),
            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
                className: "duh-comp-value",
                children: fmt(value),
            }),
            /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
                className: "duh-comp-pct",
                children: [pct(value, total), "%"],
            }),
        ],
    });
}
//#endregion

const import_lib = require("recharts");
/**
 * Derivation helpers for the usage panel: raw day records in, view models out.
 *
 * Kept free of React so the windowing, bucketing and ranking rules stay
 * unit-testable and so the components below are only about presentation.
 *
 * Every helper works on UTC day indices rather than local dates. Usage is
 * bucketed by local day on the host, but the panel only ever compares and
 * labels those keys, so pinning the arithmetic to UTC avoids a class of
 * off-by-one bugs around DST without needing a timezone at all.
 *
 * @module dsh-usage-hub-5fffx/statsModel
 */
const DAY_MS = 864e5;
/** Selectable windows, in days. */
const RANGE_DAYS = {
    "7d": 7,
    "30d": 30,
};
/** Heatmap aggregations: per-day values, per-week sums, or a running total. */
const HEATMAP_MODES = ["daily", "weekly", "cumulative"];
/** UTC day index for a `YYYY-MM-DD` key, or null when unparseable. */
function dayIndexOf(dateKey) {
    const ms = Date.parse(`${dateKey}T00:00:00.000Z`);
    return Number.isNaN(ms) ? null : Math.floor(ms / DAY_MS);
}
/** `YYYY-MM-DD` for a UTC day index. */
function dateKeyOf(dayIndex) {
    return /* @__PURE__ */ new Date(dayIndex * DAY_MS).toISOString().slice(0, 10);
}
/** Ascending UTC day indices for every record that parses. */
function indicesOf(days) {
    return days.map((day) => dayIndexOf(day.date)).filter((index) => index !== null);
}
/** Map a value onto the five-step colour scale (0 = empty). */
function levelFor(value, max) {
    if (value <= 0 || max <= 0) return 0;
    return Math.min(4, Math.max(1, Math.ceil((value / max) * 4)));
}
/** The window `[start, end]` of UTC day indices ending at the newest record. */
function windowOf(days, span) {
    const indices = indicesOf(days);
    if (indices.length === 0) return null;
    const end = Math.max(...indices);
    return {
        end,
        start: end - span + 1,
    };
}
/**
 * The rolling activity grid.
 *
 * Columns are Sunday-start weeks, oldest first, and the newest column is
 * padded out to a whole week. Padding matters: without it a fresh install
 * would render a stub of a graph that grows sideways as history accumulates,
 * which reads as a rendering bug rather than as "you are new here". Filling
 * the window with empty cells keeps the layout stable from day one.
 *
 * @param days - day records from the host payload.
 * @returns one entry per column: its cells plus the date its month label anchors to.
 */
function buildWeeks(days) {
    const byDate = new Map(days.map((day) => [day.date, day]));
    const indices = indicesOf(days);
    if (indices.length === 0) return [];
    const end = Math.max(...indices);
    const start = end - /* @__PURE__ */ new Date(end * DAY_MS).getUTCDay() - 357;
    return Array.from({ length: 52 }, (_, week) => {
        const cells = Array.from({ length: 7 }, (_, offset) => {
            const date = dateKeyOf(start + week * 7 + offset);
            const entry = byDate.get(date);
            return {
                date,
                tokens: entry?.tokens ?? 0,
                turns: entry?.turns ?? 0,
                tools: entry?.tools ?? 0,
                models: entry?.models ?? [],
            };
        });
        return {
            cells,
            monthDate: cells.find((cell) => cell.date.endsWith("-01"))?.date ?? cells[0].date,
        };
    });
}
/**
 * Per-mode heatmap values: the column totals to colour by, whether to fill
 * columns bottom-up, and each cell's own level.
 *
 * Daily colours every cell independently. Weekly and cumulative collapse each
 * column to one value and fill from the bottom, so a column reads as a bar
 * whose height is its magnitude — the grid stays legible when a single week
 * dominates the year.
 */
function buildHeatmapColumns(weeks, mode) {
    if (weeks.length === 0)
        return {
            columns: [],
            max: 0,
        };
    const weekly = weeks.map((week) => week.cells.reduce((sum, cell) => sum + cell.tokens, 0));
    let running = 0;
    const cumulative = weekly.map((value) => (running += value));
    const perColumn = mode === "weekly" ? weekly : mode === "cumulative" ? cumulative : null;
    const max =
        perColumn === null
            ? Math.max(0, ...weeks.flatMap((week) => week.cells.map((cell) => cell.tokens)))
            : Math.max(0, ...perColumn);
    return {
        columns: weeks.map((week, index) => {
            const value = perColumn === null ? 0 : perColumn[index];
            const filled =
                perColumn === null || value <= 0 || max <= 0
                    ? 0
                    : Math.min(7, Math.max(1, Math.ceil((value / max) * 7)));
            return {
                key: `w-${index}`,
                monthDate: week.monthDate,
                value,
                tokens: week.cells.reduce((sum, cell) => sum + cell.tokens, 0),
                turns: week.cells.reduce((sum, cell) => sum + cell.turns, 0),
                tools: week.cells.reduce((sum, cell) => sum + cell.tools, 0),
                cells: week.cells.map((cell, row) => ({
                    ...cell,
                    level:
                        perColumn === null
                            ? levelFor(cell.tokens, max)
                            : row >= 7 - filled
                              ? levelFor(value, max)
                              : 0,
                })),
            };
        }),
        max,
    };
}
/**
 * Chart rows for the trend line, plus the model series to draw.
 *
 * Only models used inside the window become series: a model that has not run
 * for a month would otherwise add a permanently flat line and a legend entry
 * that says nothing.
 */
function buildTrend(days, rangeDays) {
    const window = windowOf(days, rangeDays);
    if (window === null)
        return {
            rows: [],
            models: [],
        };
    const byDate = new Map(days.map((day) => [day.date, day]));
    const totals = /* @__PURE__ */ new Map();
    const rows = [];
    for (let index = window.start; index <= window.end; index += 1) {
        const date = dateKeyOf(index);
        const entry = byDate.get(date);
        for (const model of entry?.models ?? [])
            totals.set(model.model, (totals.get(model.model) ?? 0) + model.tokens);
        rows.push({
            date,
            entry,
        });
    }
    const models = [...totals.entries()].sort((a, b) => b[1] - a[1]).map(([model]) => model);
    return {
        rows: rows.map(({ date, entry }) => {
            const row = { date };
            let total = 0;
            for (const model of models) {
                const tokens = entry?.models.find((item) => item.model === model)?.tokens ?? 0;
                row[model] = tokens;
                total += tokens;
            }
            row.total = total;
            return row;
        }),
        models,
    };
}
/** Per-model totals inside the window, ranked, with each slice's share. */
function buildModelShares(days, rangeDays) {
    const window = windowOf(days, rangeDays);
    if (window === null)
        return {
            slices: [],
            total: 0,
        };
    const totals = /* @__PURE__ */ new Map();
    for (const day of days) {
        const index = dayIndexOf(day.date);
        if (index === null || index < window.start || index > window.end) continue;
        for (const model of day.models ?? [])
            totals.set(model.model, (totals.get(model.model) ?? 0) + model.tokens);
    }
    const total = [...totals.values()].reduce((sum, value) => sum + value, 0);
    return {
        slices: [...totals.entries()]
            .sort((a, b) => b[1] - a[1])
            .map(([model, tokens], index) => ({
                model,
                tokens,
                share: total > 0 ? tokens / total : 0,
                color: `var(--duh-chart-${(index % 6) + 1})`,
            })),
        total,
    };
}
/**
 * Month labels for the grid ruler.
 *
 * Consecutive columns in the same month merge into one span. A rolling year
 * starts and ends mid-month, so the first and last spans are partial and can
 * carry the same month name (a trailing Oct 2026 after a leading Oct 2025).
 * Rendering both would read as a duplicated label, so those partial edges are
 * withheld — the grid is a rolling window, and anchoring it on the left edge
 * would imply a calendar year it is not.
 *
 * @param columns - grid columns, each with the date its label anchors to.
 * @param formatMonth - `(dateKey) => string` month label for the active locale.
 */
function buildMonthSpans(columns, formatMonth) {
    const spans = [];
    for (const column of columns) {
        const label = formatMonth(column.monthDate);
        const last = spans[spans.length - 1];
        if (last !== void 0 && last.label === label) last.span += 1;
        else
            spans.push({
                key: column.monthDate,
                label,
                span: 1,
            });
    }
    if (spans.length === 0) return spans;
    if (spans.length > 1 && spans[0].label === spans[spans.length - 1].label) {
        spans[0].label = "";
        spans[0].suppressed = true;
    }
    return spans;
}
//#endregion
//#region src/client/statsFormat.js
/**
 * Formatting helpers for the usage panel.
 *
 * Everything routes through `Intl`, so zh renders 万/亿 and en renders K/M/B
 * from the same call — no per-locale string tables to keep in sync.
 *
 * @module dsh-usage-hub-5fffx/statsFormat
 */
/** Compact number via Intl (`1.2万` / `12.3K`), em dash when not finite. */
function formatCompactNumber(locale, value) {
    if (!Number.isFinite(value)) return "--";
    if (value < 1e3) return new Intl.NumberFormat(locale).format(value);
    return new Intl.NumberFormat(locale, {
        notation: "compact",
        maximumFractionDigits: 1,
    }).format(value);
}
/** Compact token count. */
function formatCompactTokens(locale, value) {
    return formatCompactNumber(locale, value);
}
/**
 * Summary-strip token format: zh compact units sit flush against the digits
 * (`1.2亿`), so a thin space is inserted to match the duration/day items.
 */
function formatSummaryTokens(locale, value) {
    const formatted = formatCompactTokens(locale, value);
    return locale.startsWith("zh") ? formatted.replace(/(?<=\d)(?=[万亿])/u, " ") : formatted;
}
/** Percentage (`35%`, `3.9%`). */
function formatPercent(locale, ratio) {
    if (!Number.isFinite(ratio)) return "--";
    return new Intl.NumberFormat(locale, {
        style: "percent",
        maximumFractionDigits: ratio >= 0.1 ? 0 : 1,
    }).format(ratio);
}
/** `M/D` short date for chart axes. Parsed as UTC so the label never shifts a day. */
function formatShortDay(locale, dateKey) {
    const date = /* @__PURE__ */ new Date(`${dateKey}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime())) return dateKey;
    return new Intl.DateTimeFormat(locale, {
        timeZone: "UTC",
        month: "short",
        day: "numeric",
    }).format(date);
}
/** `YYYY年M月D日` full date for tooltips. */
function formatFullDay(locale, dateKey) {
    const date = /* @__PURE__ */ new Date(`${dateKey}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime())) return dateKey;
    return new Intl.DateTimeFormat(locale, {
        timeZone: "UTC",
        year: "numeric",
        month: "long",
        day: "numeric",
    }).format(date);
}
/** Short month label for the heatmap's month ruler. */
function formatMonth(locale, dateKey) {
    const date = /* @__PURE__ */ new Date(`${dateKey}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime())) return dateKey.slice(5, 7);
    return new Intl.DateTimeFormat(locale, {
        timeZone: "UTC",
        month: "short",
    }).format(date);
}
/** `{n}天{h}小时{m}分钟` — zero units are dropped, always at least minutes. */
function formatDuration(t, durationMs) {
    const totalMinutes = Math.max(0, Math.floor((durationMs ?? 0) / 6e4));
    const days = Math.floor(totalMinutes / 1440);
    const hours = Math.floor((totalMinutes % 1440) / 60);
    const minutes = totalMinutes % 60;
    const parts = [];
    if (days > 0) parts.push(`${days}${t("stats.day")}`);
    if (hours > 0) parts.push(`${hours}${t("stats.hour")}`);
    if (minutes > 0 || parts.length === 0) parts.push(`${minutes}${t("stats.minute")}`);
    return parts.join(" ");
}
/**
 * Format a platform wallet amount: `('zh-CN', '42.5', 'CNY')` → `¥42.50`.
 *
 * The amount arrives as a decimal string, so a non-numeric value is passed
 * through rather than rendered as `NaN`; an unrecognized currency code falls
 * back to a plain `42.50 XXX` instead of throwing out of `Intl`.
 */
function formatCurrency(locale, amount, currency) {
    const value = Number(amount);
    if (!Number.isFinite(value)) return `${String(amount)} ${String(currency)}`;
    try {
        return new Intl.NumberFormat(locale, {
            style: "currency",
            currency,
            currencyDisplay: "narrowSymbol",
        }).format(value);
    } catch {
        return `${value.toFixed(2)} ${String(currency)}`;
    }
}
/** Sum wallet amounts per currency, preserving first-seen order. */
function sumWallets(wallets) {
    const totals = /* @__PURE__ */ new Map();
    for (const wallet of wallets) {
        if (wallet === null || typeof wallet !== "object") continue;
        const value = Number(wallet.balance);
        if (!Number.isFinite(value)) continue;
        totals.set(wallet.currency, (totals.get(wallet.currency) ?? 0) + value);
    }
    return [...totals.entries()].map(([currency, amount]) => ({
        currency,
        amount,
    }));
}
/**
 * @param path - same-origin endpoint answering `{ ok: true, ... }` JSON.
 * @param cache - mutable box (`{ value }`) owned by the caller, one per endpoint.
 * @returns the latest payload, loading and error state, and a stable refresh.
 */
function useRemote(path, cache) {
    const [data, setData] = (0, react.useState)(cache.value);
    const [loading, setLoading] = (0, react.useState)(cache.value === null);
    const [error, setError] = (0, react.useState)(null);
    const requestRef = (0, react.useRef)(0);
    const load = (0, react.useCallback)(() => {
        const request = ++requestRef.current;
        const startedAt = Date.now();
        setLoading(true);
        setError(null);
        const settle = (apply) => {
            const remaining = Math.max(0, 450 - (Date.now() - startedAt));
            setTimeout(() => {
                if (request !== requestRef.current) return;
                apply();
                setLoading(false);
            }, remaining);
        };
        fetch(path, { headers: { accept: "application/json" } })
            .then((response) => {
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                return response.json();
            })
            .then((payload) => {
                if (payload?.ok === false)
                    throw new Error(payload.message ?? payload.error ?? "request failed");
                settle(() => {
                    cache.value = payload;
                    setData(payload);
                });
            })
            .catch((reason) => {
                settle(() => setError(String(reason?.message ?? reason)));
            });
    }, [path, cache]);
    (0, react.useEffect)(() => {
        load();
    }, [load]);
    return {
        data,
        loading,
        error,
        load,
    };
}
//#endregion
//#region src/client/AppUsagePanel.jsx
/**
 * AppUsagePanel — the usage-statistics surface.
 *
 * Reads one payload from the host half and renders, in order:
 *   1. a lifetime summary strip
 *   2. the rolling activity grid, in daily / weekly / cumulative modes
 *   3. the window switch that drives the two charts below
 *   4. a per-model daily trend
 *   5. per-model shares as a donut with a ranked list
 *
 * All derivation lives in `statsModel.js`; this file is presentation plus the
 * single fetch. The refresh control is reported upward so the panel header
 * can host it beside the title.
 */
const DAYS_PATH = "/api/dsh-usage-hub-5fffx/days";
const RANGES = Object.keys(RANGE_DAYS);
/** Survives remounts so reopening the panel does not replay the placeholder. */
const usageCache = { value: null };
/**
 * @param props - `t` and `locale` from the slot runtime, plus `onRefreshState`
 *   which reports `{ loading, refresh }` so the header can render the control.
 */
function AppUsagePanel({ t, locale, onRefreshState }) {
    const { data, loading, error, load } = useRemote(DAYS_PATH, usageCache);
    const [range, setRange] = (0, react.useState)("7d");
    const [mode, setMode] = (0, react.useState)("daily");
    (0, react.useEffect)(() => {
        onRefreshState?.({
            loading,
            refresh: load,
        });
    }, [onRefreshState, loading, load]);
    const days = data?.days ?? [];
    const summary = data?.summary;
    const rangeDays = RANGE_DAYS[range];
    const weeks = (0, react.useMemo)(() => buildWeeks(days), [days]);
    const grid = (0, react.useMemo)(() => buildHeatmapColumns(weeks, mode), [weeks, mode]);
    const months = (0, react.useMemo)(
        () => buildMonthSpans(grid.columns, (date) => formatMonth(locale, date)),
        [grid.columns, locale]
    );
    const trend = (0, react.useMemo)(() => buildTrend(days, rangeDays), [days, rangeDays]);
    const donut = (0, react.useMemo)(() => buildModelShares(days, rangeDays), [days, rangeDays]);
    const hasUsage = days.some((day) => day.tokens > 0);
    if (loading && data === null)
        return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PanelSkeleton, { t });
    return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
        className: "duh-stats",
        children: [
            /* @__PURE__ */ (0, react_jsx_runtime.jsx)(SummaryStrip, {
                t,
                locale,
                summary,
            }),
            error !== null
                ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                      className: "duh-heaterror",
                      children: [
                          /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
                              children: [t("heat.error"), ": ", error],
                          }),
                          /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
                              type: "button",
                              className: "duh-retry",
                              onClick: load,
                              children: t("heat.retry"),
                          }),
                      ],
                  })
                : null,
            hasUsage && grid.columns.length > 0
                ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
                      className: "duh-card",
                      children: [
                          /* @__PURE__ */ (0, react_jsx_runtime.jsx)(SectionHead, {
                              title: t("stats.tokenActivity"),
                              options: HEATMAP_MODES,
                              value: mode,
                              onChange: setMode,
                              labelOf: (option) =>
                                  t(`stats.mode${option[0].toUpperCase()}${option.slice(1)}`),
                          }),
                          /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ActivityGrid, {
                              t,
                              locale,
                              columns: grid.columns,
                              months,
                              mode,
                          }),
                      ],
                  })
                : null,
            /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                className: "duh-card-head",
                children: [
                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                        className: "duh-card-title",
                        children: t("stats.rangeTitle"),
                    }),
                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Tabs, {
                        options: RANGES,
                        value: range,
                        onChange: setRange,
                        labelOf: (option) => t(`stats.range${option}`),
                    }),
                ],
            }),
            !hasUsage
                ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(EmptyState, {
                      title: t("stats.emptyTitle"),
                      description: t("stats.emptyDescription"),
                  })
                : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, {
                      children: [
                          /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
                              className: "duh-card",
                              children: [
                                  /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                      className: "duh-card-title",
                                      children: t("stats.dailyTrend"),
                                  }),
                                  /* @__PURE__ */ (0, react_jsx_runtime.jsx)(TrendChart, {
                                      t,
                                      locale,
                                      rows: trend.rows,
                                      models: trend.models,
                                  }),
                              ],
                          }),
                          /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
                              className: "duh-card",
                              children: [
                                  /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                      className: "duh-card-title",
                                      children: t("stats.modelUsage"),
                                  }),
                                  /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ModelDonut, {
                                      t,
                                      locale,
                                      slices: donut.slices,
                                      total: donut.total,
                                  }),
                              ],
                          }),
                      ],
                  }),
        ],
    });
}
/**
 * Header refresh control; the panel header owns its placement.
 *
 * Icon-only: the header already carries the title and the page tabs, and a
 * third labelled control competes with both. The spinning icon is the whole
 * progress signal (`aria-busy` carries it to assistive tech), and because the
 * label never changes the header row cannot reflow mid-request.
 */
function RefreshButton({ t, loading, onClick }) {
    return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
        type: "button",
        className: "duh-refresh duh-refresh-head",
        onClick,
        disabled: loading,
        title: t("heat.refresh"),
        "aria-label": t("heat.refresh"),
        "aria-busy": loading || void 0,
        children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(RefreshIcon, {}),
    });
}
/** Segmented control used for both the mode and range switches. */
function Tabs({ options, value, onChange, labelOf }) {
    return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
        className: "duh-tabs",
        role: "tablist",
        children: options.map((option) =>
            /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                "button",
                {
                    type: "button",
                    role: "tab",
                    "aria-selected": value === option,
                    className: "duh-tab",
                    "data-active": value === option ? "" : void 0,
                    onClick: () => onChange(option),
                    children: labelOf(option),
                },
                option
            )
        ),
    });
}
/** Section title with an optional trailing control. */
function SectionHead({ title, options, value, onChange, labelOf }) {
    return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
        className: "duh-card-head",
        children: [
            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                className: "duh-card-title",
                children: title,
            }),
            options
                ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Tabs, {
                      options,
                      value,
                      onChange,
                      labelOf,
                  })
                : null,
        ],
    });
}
/** Five lifetime metrics separated by hairlines. */
function SummaryStrip({ t, locale, summary }) {
    const items = [
        {
            key: "stats.lifetimeTotal",
            value: summary ? formatSummaryTokens(locale, summary.totalTokens) : "--",
        },
        {
            key: "stats.lifetimePeak",
            value: summary ? formatSummaryTokens(locale, summary.peakDayTokens) : "--",
        },
        {
            key: "stats.longestSession",
            value: summary ? formatDuration(t, summary.longestSessionMs) : "--",
        },
        {
            key: "stats.currentStreak",
            value: summary ? `${summary.currentStreakDays}${t("stats.day")}` : "--",
        },
        {
            key: "stats.longestStreak",
            value: summary ? `${summary.longestStreakDays}${t("stats.day")}` : "--",
        },
    ];
    return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("section", {
        className: "duh-summary",
        children: items.map((item, index) =>
            /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(
                "div",
                {
                    className: "duh-summary-cell",
                    children: [
                        index > 0
                            ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                  className: "duh-summary-div",
                                  "aria-hidden": "true",
                              })
                            : null,
                        /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                            className: "duh-summary-item",
                            children: [
                                /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                    className: "duh-summary-value",
                                    title:
                                        summary && index < 2
                                            ? (index === 0
                                                  ? summary.totalTokens
                                                  : summary.peakDayTokens
                                              ).toLocaleString(locale) + " Tokens"
                                            : item.value,
                                    children: item.value,
                                }),
                                /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                    className: "duh-summary-label",
                                    title: t(item.key),
                                    children: t(item.key),
                                }),
                            ],
                        }),
                    ],
                },
                item.key
            )
        ),
    });
}
function EmptyState({ title, description }) {
    return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
        className: "duh-empty",
        children: [
            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                className: "duh-empty-title",
                children: title,
            }),
            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                className: "duh-empty-desc",
                children: description,
            }),
        ],
    });
}
/**
 * Placeholder shown only on the very first open, before any payload exists.
 *
 * It mirrors the loaded layout block for block and reuses the same layout
 * classes, so the panel opens at its final size and the content later fills in
 * place. A shorter stub here would make the panel grow the moment data landed
 * — the jump this exists to prevent.
 */
function PanelSkeleton({ t }) {
    const columns = `repeat(52,minmax(0,1fr))`;
    return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
        className: "duh-stats",
        "aria-busy": "true",
        "aria-live": "polite",
        children: [
            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("section", {
                className: "duh-summary",
                children: Array.from({ length: 5 }, (_, index) =>
                    /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(
                        "div",
                        {
                            className: "duh-summary-cell",
                            children: [
                                index > 0
                                    ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                          className: "duh-summary-div",
                                          "aria-hidden": "true",
                                      })
                                    : null,
                                /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                                    className: "duh-summary-item",
                                    children: [
                                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                            className: "duh-skel duh-skel-summary-value",
                                        }),
                                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                            className: "duh-skel duh-skel-summary-label",
                                        }),
                                    ],
                                }),
                            ],
                        },
                        index
                    )
                ),
            }),
            /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
                className: "duh-card",
                children: [
                    /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                        className: "duh-card-head",
                        children: [
                            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                className: "duh-card-title",
                                children: t("stats.tokenActivity"),
                            }),
                            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                className: "duh-skel duh-skel-tabs",
                            }),
                        ],
                    }),
                    /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                        className: "duh-hm",
                        children: [
                            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                className: "duh-hm-months",
                                style: { gridTemplateColumns: columns },
                            }),
                            /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                                className: "duh-hm-body",
                                children: [
                                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                        className: "duh-hm-days",
                                        "aria-hidden": "true",
                                    }),
                                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                        className: "duh-hm-cols",
                                        style: { gridTemplateColumns: columns },
                                        children: Array.from({ length: 52 }, (_, column) =>
                                            /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                                "div",
                                                {
                                                    className: "duh-hm-col",
                                                    children: Array.from({ length: 7 }, (_, row) =>
                                                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                                            "div",
                                                            { className: "duh-hm-cell duh-hm-l0" },
                                                            row
                                                        )
                                                    ),
                                                },
                                                column
                                            )
                                        ),
                                    }),
                                ],
                            }),
                        ],
                    }),
                ],
            }),
            /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                className: "duh-card-head",
                children: [
                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                        className: "duh-card-title",
                        children: t("stats.rangeTitle"),
                    }),
                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                        className: "duh-skel duh-skel-tabs",
                    }),
                ],
            }),
            /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
                className: "duh-card",
                children: [
                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                        className: "duh-card-title",
                        children: t("stats.dailyTrend"),
                    }),
                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                        className: "duh-legend",
                        children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                            className: "duh-skel duh-skel-legend",
                        }),
                    }),
                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                        className: "duh-chart",
                        children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                            className: "duh-skel duh-skel-fill",
                        }),
                    }),
                ],
            }),
            /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
                className: "duh-card",
                children: [
                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                        className: "duh-card-title",
                        children: t("stats.modelUsage"),
                    }),
                    /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                        className: "duh-donut",
                        children: [
                            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                className: "duh-donut-wrap",
                                children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                    className: "duh-skel-ring",
                                }),
                            }),
                            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                className: "duh-skel duh-skel-list",
                            }),
                        ],
                    }),
                ],
            }),
        ],
    });
}
/**
 * The activity grid. Cells are square and share the row width, so the whole
 * window always fits without a second horizontal scrollbar inside the popover.
 */
function ActivityGrid({ t, locale, columns, months, mode }) {
    const [selected, setSelected] = (0, react.useState)(null);
    const cellTitle = (column, cell) => {
        if (mode !== "daily")
            return t(
                mode === "weekly" ? "stats.heatmapWeeklyCell" : "stats.heatmapCumulativeCell",
                {
                    date: formatFullDay(locale, column.monthDate),
                    tokens: column.value.toLocaleString(locale),
                    turns: formatCompactTokens(locale, column.turns),
                    tools: formatCompactTokens(locale, column.tools),
                }
            );
        return t("stats.heatmapCell", {
            date: formatFullDay(locale, cell.date),
            tokens: cell.tokens.toLocaleString(locale),
            turns: formatCompactTokens(locale, cell.turns),
            tools: formatCompactTokens(locale, cell.tools),
        });
    };
    return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
        className: "duh-hm",
        children: [
            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                className: "duh-hm-months",
                style: { gridTemplateColumns: `repeat(${columns.length},minmax(0,1fr))` },
                children: months.map((month) =>
                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                        "div",
                        {
                            className: "duh-hm-month",
                            style: { gridColumn: `span ${month.span}` },
                            children: month.span >= 2 ? month.label : "",
                        },
                        month.key
                    )
                ),
            }),
            /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                className: "duh-hm-body",
                children: [
                    /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                        className: "duh-hm-days",
                        "aria-hidden": "true",
                        children: [
                            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
                                className: "duh-hm-day",
                                children: t("heat.mon"),
                            }),
                            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
                                className: "duh-hm-day",
                                children: t("heat.wed"),
                            }),
                            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
                                className: "duh-hm-day",
                                children: t("heat.fri"),
                            }),
                        ],
                    }),
                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                        className: "duh-hm-cols",
                        style: { gridTemplateColumns: `repeat(${columns.length},minmax(0,1fr))` },
                        role: "img",
                        "aria-label": t("heat.gridLabel"),
                        children: columns.map((column) =>
                            /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                "div",
                                {
                                    className: "duh-hm-col",
                                    children: column.cells.map((cell) =>
                                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                            "button",
                                            {
                                                type: "button",
                                                className: `duh-hm-cell duh-hm-l${cell.level}`,
                                                "data-has-usage": cell.tokens > 0 ? "" : void 0,
                                                "data-selected":
                                                    selected === cell.date ? "" : void 0,
                                                title: cellTitle(column, cell),
                                                "aria-label": cellTitle(column, cell),
                                                onClick: () =>
                                                    setSelected(
                                                        selected === cell.date ? null : cell.date
                                                    ),
                                            },
                                            cell.date
                                        )
                                    ),
                                },
                                column.key
                            )
                        ),
                    }),
                ],
            }),
        ],
    });
}
/** Tooltip body for the trend chart: one row per model with a non-zero value. */
function TrendTip({ active, payload, label, locale }) {
    if (!active || !payload?.length) return null;
    const rows = payload.filter((item) => Number(item.value) > 0);
    if (rows.length === 0) return null;
    return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
        className: "duh-tip",
        children: [
            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                className: "duh-tip-label",
                children: label,
            }),
            rows.map((item) =>
                /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(
                    "div",
                    {
                        className: "duh-tip-row",
                        children: [
                            /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
                                className: "duh-tip-name",
                                children: [
                                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
                                        className: "duh-tip-dot",
                                        style: { background: item.color ?? item.stroke },
                                    }),
                                    item.name,
                                ],
                            }),
                            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
                                className: "duh-tip-val",
                                children: formatCompactTokens(locale, Number(item.value)),
                            }),
                        ],
                    },
                    item.dataKey ?? item.name
                )
            ),
        ],
    });
}
/** Daily token trend, one line per model, with a legend that wraps. */
function TrendChart({ t, locale, rows, models }) {
    if (rows.length === 0 || models.length === 0)
        return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(EmptyState, {
            title: t("stats.emptyTitle"),
            description: t("stats.emptyDescription"),
        });
    const data = rows.map((row) => ({
        ...row,
        label: formatShortDay(locale, row.date),
    }));
    const interval = data.length <= 14 ? 0 : data.length > 45 ? 6 : 4;
    return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, {
        children: [
            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                className: "duh-legend",
                children: models.map((model, index) =>
                    /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(
                        "span",
                        {
                            className: "duh-legend-item",
                            children: [
                                /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
                                    className: "duh-legend-dot",
                                    style: { background: `var(--duh-chart-${(index % 6) + 1})` },
                                }),
                                /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
                                    className: "duh-legend-text",
                                    title: model,
                                    children: model,
                                }),
                            ],
                        },
                        model
                    )
                ),
            }),
            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                className: "duh-chart",
                children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                    import_lib.ResponsiveContainer,
                    {
                        width: "100%",
                        height: "100%",
                        children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(
                            import_lib.LineChart,
                            {
                                data,
                                margin: {
                                    top: 6,
                                    right: 16,
                                    left: 0,
                                    bottom: 2,
                                },
                                children: [
                                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                        import_lib.CartesianGrid,
                                        {
                                            strokeDasharray: "2 4",
                                            vertical: false,
                                        }
                                    ),
                                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)(import_lib.XAxis, {
                                        dataKey: "label",
                                        tickLine: false,
                                        axisLine: false,
                                        interval,
                                        minTickGap: 8,
                                        tickMargin: 7,
                                    }),
                                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)(import_lib.YAxis, {
                                        tickLine: false,
                                        axisLine: false,
                                        width: 62,
                                        tickMargin: 4,
                                        tickCount: 4,
                                        tickFormatter: (value) =>
                                            value === 0 ? "0" : formatCompactTokens(locale, value),
                                    }),
                                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)(import_lib.Tooltip, {
                                        content: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                            TrendTip,
                                            { locale }
                                        ),
                                        cursor: {
                                            stroke: "var(--dsw-alias-border-l1)",
                                            strokeDasharray: "2 3",
                                        },
                                    }),
                                    models.map((model, index) =>
                                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                            import_lib.Line,
                                            {
                                                type: "monotone",
                                                dataKey: model,
                                                name: model,
                                                stroke: `var(--duh-chart-${(index % 6) + 1})`,
                                                strokeWidth: 2,
                                                strokeLinecap: "round",
                                                dot: false,
                                                activeDot: { r: 3 },
                                            },
                                            model
                                        )
                                    ),
                                ],
                            }
                        ),
                    }
                ),
            }),
        ],
    });
}
/** Share donut with the window total in the middle and a ranked list beside it. */
function ModelDonut({ t, locale, slices, total }) {
    if (total <= 0 || slices.length === 0)
        return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(EmptyState, {
            title: t("stats.emptyTitle"),
            description: t("stats.emptyDescription"),
        });
    return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
        className: "duh-donut",
        children: [
            /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                className: "duh-donut-wrap",
                children: [
                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)(import_lib.ResponsiveContainer, {
                        width: "100%",
                        height: "100%",
                        children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(import_lib.PieChart, {
                            children: [
                                /* @__PURE__ */ (0, react_jsx_runtime.jsx)(import_lib.Pie, {
                                    data: slices,
                                    dataKey: "tokens",
                                    nameKey: "model",
                                    innerRadius: "62%",
                                    outerRadius: "90%",
                                    paddingAngle: slices.length > 1 ? 1.5 : 0,
                                    stroke: "var(--dsw-alias-fill-l1,var(--dsw-alias-bg-base))",
                                    strokeWidth: 2,
                                    startAngle: 90,
                                    endAngle: -270,
                                    children: slices.map((slice) =>
                                        /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                            import_lib.Cell,
                                            { fill: slice.color },
                                            slice.model
                                        )
                                    ),
                                }),
                                /* @__PURE__ */ (0, react_jsx_runtime.jsx)(import_lib.Tooltip, {
                                    content: ({ active, payload }) => {
                                        if (!active || !payload?.length) return null;
                                        const slice = payload[0].payload;
                                        return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                            className: "duh-tip",
                                            children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(
                                                "div",
                                                {
                                                    className: "duh-tip-row",
                                                    children: [
                                                        /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(
                                                            "span",
                                                            {
                                                                className: "duh-tip-name",
                                                                children: [
                                                                    /* @__PURE__ */ (0,
                                                                    react_jsx_runtime.jsx)("span", {
                                                                        className: "duh-tip-dot",
                                                                        style: {
                                                                            background: slice.color,
                                                                        },
                                                                    }),
                                                                    slice.model,
                                                                ],
                                                            }
                                                        ),
                                                        /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(
                                                            "span",
                                                            {
                                                                className: "duh-tip-val",
                                                                children: [
                                                                    formatCompactTokens(
                                                                        locale,
                                                                        slice.tokens
                                                                    ),
                                                                    " · ",
                                                                    formatPercent(
                                                                        locale,
                                                                        slice.share
                                                                    ),
                                                                ],
                                                            }
                                                        ),
                                                    ],
                                                }
                                            ),
                                        });
                                    },
                                }),
                            ],
                        }),
                    }),
                    /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                        className: "duh-donut-center",
                        children: [
                            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                className: "duh-donut-total",
                                title: formatCompactTokens(locale, total),
                                children: formatCompactTokens(locale, total),
                            }),
                            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                className: "duh-donut-unit",
                                children: t("stats.tokenUnit"),
                            }),
                        ],
                    }),
                ],
            }),
            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                className: "duh-modellist2",
                role: "list",
                children: slices.map((slice) =>
                    /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(
                        "div",
                        {
                            className: "duh-modelitem",
                            role: "listitem",
                            children: [
                                /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
                                    className: "duh-modelitem-dot",
                                    style: { background: slice.color },
                                }),
                                /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
                                    className: "duh-modelitem-name",
                                    title: slice.model,
                                    children: slice.model,
                                }),
                                /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
                                    className: "duh-modelitem-pct",
                                    children: formatPercent(locale, slice.share),
                                }),
                                /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
                                    className: "duh-modelitem-tokens",
                                    children: [
                                        formatCompactTokens(locale, slice.tokens),
                                        " ",
                                        t("stats.tokenUnit"),
                                    ],
                                }),
                            ],
                        },
                        slice.model
                    )
                ),
            }),
        ],
    });
}
function RefreshIcon() {
    return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
        width: "13",
        height: "13",
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "2",
        strokeLinecap: "round",
        strokeLinejoin: "round",
        "aria-hidden": "true",
        children: [
            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M21 12a9 9 0 1 1-2.64-6.36" }),
            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M21 3v6h-6" }),
        ],
    });
}
//#endregion
const topUp = {
    "deepseek-account": "https://platform.deepseek.com/top_up",
    "moonshotai-cn": "https://platform.kimi.com/console/recharge",
    stepfun: "https://platform.stepfun.com/top-up",
    "minimax-cn": "https://platform.minimax.cn/console/recharge-records",
};
const openRecharges = new Set();
function useRecharge(refresh) {
    const [active, setActive] = react.useState(() => [...openRecharges]);
    const [native, setNative] = react.useState(false);
    react.useEffect(() => {
        let alive = true;
        request("deepseek-account", "GET")
            .then(() => {
                if (alive) setNative(true);
            })
            .catch(() => {});
        return () => {
            alive = false;
        };
    }, []);
    const [note, setNote] = react.useState("");
    const mounted = react.useRef(false);
    const endpoint = (id) => "/api/dsh-usage-hub-5fffx/recharge/" + id;
    async function request(id, method) {
        const response = await fetch(endpoint(id), {
            method,
            cache: "no-store",
            headers: { "X-Usage-Hub-Panel": "recharge" },
            signal: AbortSignal.timeout(method === "POST" ? 30000 : 5000),
        });
        if (!response.ok) throw new Error("Unavailable");
        return response.json();
    }
    react.useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);
    react.useEffect(() => {
        if (!active.length) return;
        let cancelled = false;
        let timer;
        async function poll() {
            let closed = false;
            for (const id of active) {
                try {
                    const result = await request(id, "GET");
                    if (cancelled) return;
                    if (result.active === false) {
                        openRecharges.delete(id);
                        closed = true;
                    }
                } catch {
                    if (!cancelled) setNote("暂时无法检查窗口状态，恢复连接后将重试。");
                }
            }
            if (cancelled) return;
            if (closed) {
                setActive([...openRecharges]);
                setNote("充值窗口已关闭，已请求刷新余额。到账有延迟时可再点右上角刷新。");
                refresh();
            } else timer = setTimeout(poll, 1000);
        }
        timer = setTimeout(poll, 900);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [active, refresh]);
    async function launch(id) {
        setNote("正在打开官方充值页…");
        try {
            const result = await request(id, "POST");
            if (!result.ok) throw new Error("Unavailable");
            openRecharges.add(id);
            if (mounted.current) {
                setActive([...openRecharges]);
                setNote("请在独立窗口核对官网账号和金额，关窗后自动刷新余额。");
            }
        } catch {
            if (mounted.current) setNote("充值窗口未能打开，请检查 WebView2 或重启 DSH 后重试。");
        }
    }
    return { active, note, launch, native };
}
const scopeVendors = [
    ["deepseek-account", "DeepSeek", "#7daaff"],
    ["moonshotai-cn", "Kimi", "#56d6c1"],
    ["stepfun", "阶跃星辰", "#ffbf71"],
    ["minimax-cn", "MiniMax", "#d1a4ff"],
];
function providerRows(days, range, now) {
    const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0"),
    ].join("-");
    const prefix = range === "today" ? today : range === "month" ? today.slice(0, 7) : "";
    const rows = new Map(
        scopeVendors.map(([id, title, color]) => [
            id,
            {
                id,
                title,
                color,
                models: new Map(),
                total: 0,
                input: 0,
                output: 0,
                cached: 0,
            },
        ])
    );
    for (const day of days) {
        if (!day.date.startsWith(prefix)) continue;
        for (const item of day.models) {
            const [id, ...suffix] = item.model.split("/");
            const row = rows.get(id);
            if (!row) continue;
            const name = suffix.join("/") || id;
            row.models.set(name, (row.models.get(name) || 0) + item.tokens);
            row.total += item.tokens;
            row.input += item.inputTokens || 0;
            row.output += item.outputTokens || 0;
            row.cached += (item.cacheReadTokens || 0) + (item.cacheWriteTokens || 0);
        }
    }
    return [...rows.values()];
}
function ProviderPanel({ onRefreshState }) {
    const h = react.createElement;
    const [range, setRange] = react.useState("all");
    const [queryWallets, setQueryWallets] = react.useState(false);
    const [balances, setBalances] = react.useState({});
    const [version, setVersion] = react.useState(0);
    const [usage, setUsage] = react.useState(null);
    const [failed, setFailed] = react.useState(false);
    const refresh = react.useCallback(() => setVersion((v) => v + 1), []);
    react.useEffect(() => {
        let active = true;
        const control = new AbortController();
        const timer = setTimeout(() => control.abort(), 20000);
        setUsage(null);
        setBalances({});
        setFailed(false);
        const request = async (path) => {
            const response = await fetch(path, {
                headers: { "X-Usage-Hub-Panel": "providers" },
                signal: control.signal,
                cache: "no-store",
            });
            if (!response.ok) throw new Error("HTTP " + response.status);
            const result = await response.json();
            if (!result.ok) throw new Error("HTTP " + response.status);
            return result;
        };
        request(DAYS_PATH)
            .then((data) => {
                if (active) setUsage(data);
            })
            .catch(() => {
                if (active) setFailed(true);
            });
        if (queryWallets)
            for (const [id] of scopeVendors) {
                request("/api/dsh-usage-hub-5fffx/provider/" + id)
                    .catch((err) => ({
                        error: control.signal.aborted
                            ? "查询超时"
                            : /^HTTP [0-9]+$/.test(err.message)
                              ? err.message
                              : "没有收到有效响应",
                    }))
                    .then((value) => {
                        if (active) setBalances((previous) => ({ ...previous, [id]: value }));
                    });
            }
        return () => {
            active = false;
            clearTimeout(timer);
            control.abort();
        };
    }, [version, queryWallets]);
    const loading =
        (!usage && !failed) || (queryWallets && Object.keys(balances).length < scopeVendors.length);
    react.useEffect(() => {
        onRefreshState({ loading, refresh });
    }, [loading, refresh, onRefreshState]);
    const recharge = useRecharge(refresh);
    const rows = providerRows(usage?.days || [], range, new Date());
    const fmt = (n) => n.toLocaleString("zh-CN");
    const total = rows.reduce((n, row) => n + row.total, 0);
    return h(
        "div",
        { className: "duh-vendors" },
        h(
            "div",
            { className: "sv-line" },
            h(
                "strong",
                null,
                usage
                    ? "四家合计 " + fmt(total) + " Tokens"
                    : failed
                      ? "用量读取失败"
                      : "读取本机用量…"
            ),
            h(
                "div",
                { className: "sv-tabs" },
                [
                    ["today", "今日"],
                    ["month", "本月"],
                    ["all", "累计"],
                ].map(([key, name]) =>
                    h(
                        "button",
                        {
                            key,
                            type: "button",
                            "aria-pressed": range === key,
                            onClick: () => setRange(key),
                        },
                        name
                    )
                )
            )
        ),
        !queryWallets &&
            h(
                "button",
                { type: "button", className: "sv-recharge", onClick: () => setQueryWallets(true) },
                "向已配置的服务商查询余额"
            ),
        h(
            "div",
            { className: "sv-note" },
            recharge.note || "用量按本机记录统计。请在官网核对账号，充值后点击右上角刷新。"
        ),
        rows.map((row) => {
            const amount = balances[row.id];
            return h(
                "section",
                { key: row.id, className: "sv-card", style: { "--sv-color": row.color } },
                h(
                    "div",
                    { className: "sv-line" },
                    h("strong", null, row.title),
                    h(
                        "div",
                        { className: "sv-amount" },
                        h("span", null, amount?.label || ""),
                        h(
                            "b",
                            null,
                            amount?.value ??
                                (amount?.error === "请检查登录状态"
                                    ? "钱包暂不可用，请刷新"
                                    : amount?.error) ??
                                (queryWallets ? "查询中…" : "尚未查询")
                        ),
                        h(
                            "a",
                            {
                                className: "sv-recharge",
                                href: topUp[row.id],
                                target: "_blank",
                                rel: "noopener noreferrer",
                                referrerPolicy: "no-referrer",
                                "aria-label": row.title + " 官网充值",
                            },
                            "官网充值"
                        ),
                        recharge.native &&
                            h(
                                "button",
                                {
                                    className: "sv-recharge",
                                    type: "button",
                                    onClick: () => recharge.launch(row.id),
                                    "aria-label": row.title + " 充值",
                                    title: "前往 " + row.title + " 官方平台充值，请核对登录账号",
                                },
                                recharge.active.includes(row.id) ? "查看窗口" : "独立窗口"
                            )
                    )
                ),
                h(
                    "div",
                    { className: "sv-numbers" },
                    [
                        ["Token 总量", row.total],
                        ["非缓存输入", row.input],
                        ["缓存读写", row.cached],
                        ["输出", row.output],
                    ].map(([label, value]) =>
                        h(
                            "div",
                            { key: label },
                            h("span", null, label),
                            h("b", null, usage ? fmt(value) : "—")
                        )
                    )
                ),
                [...row.models]
                    .sort((a, b) => b[1] - a[1])
                    .map(([name, count]) =>
                        h(
                            "div",
                            { key: name, className: "sv-line sv-model" },
                            h("span", null, name),
                            fmt(count)
                        )
                    )
            );
        }),
        h(
            "div",
            { className: "sv-note" },
            "用量按本地日期汇总，含缓存读写。账户余额还会受到其他设备或应用消费的影响。"
        )
    );
}
const PAGES = ["usage", "providers"];
/** Reopening returns to the last page viewed. */
let lastPage = "usage";
/**
 * The usage page's natural height, remembered at module scope.
 *
 * It is the height the whole panel is held to, across pages and across opens.
 * Keeping it here (rather than in component state) is what makes the panel
 * open at full size even when the last page viewed was the short one: the
 * anchor survives the unmount, so the balance page pins to the same height
 * the usage page had.
 */
let usageHeightRef = { current: null };
/**
 * @param props - `wide` from the sidebar shell + `t` from the slot runtime.
 */
function UsageStats({ t }) {
    const [page, setPage] = (0, react.useState)(lastPage);
    const [refresh, setRefresh] = (0, react.useState)(null);
    const locale = typeof navigator !== "undefined" ? navigator.language : "en";
    const selectPage = (next) => {
        lastPage = next;
        setRefresh(null);
        setPage(next);
    };
    return (0, react_jsx_runtime.jsxs)("section", {
        className: "duh-settings-panel duh-settings",
        style: {
            position: "relative",
            inset: "auto",
            width: "100%",
            maxHeight: "none",
            backgroundColor: "#151921",
            opacity: 1,
        },
        "aria-label": t("stats.title"),
        children: [
            /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("header", {
                className: "duh-head",
                children: [
                    /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
                        className: "duh-head-lead",
                        children: [
                            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
                                className: "duh-title",
                                children: t("stats.title"),
                            }),
                            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                                className: "duh-headtabs",
                                role: "tablist",
                                children: PAGES.map((id) =>
                                    /* @__PURE__ */ (0, react_jsx_runtime.jsx)(
                                        "button",
                                        {
                                            type: "button",
                                            role: "tab",
                                            "aria-selected": page === id,
                                            className: "duh-headtab",
                                            "data-active": page === id ? "" : void 0,
                                            onClick: () => selectPage(id),
                                            children: t(`tab.${id}`),
                                        },
                                        id
                                    )
                                ),
                            }),
                        ],
                    }),
                    refresh !== null
                        ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(RefreshButton, {
                              t,
                              loading: refresh.loading,
                              onClick: refresh.refresh,
                          })
                        : null,
                ],
            }),
            /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                className: "duh-heatbody",
                children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
                    className: "duh-heatcontent",
                    children:
                        page === "usage"
                            ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(AppUsagePanel, {
                                  t,
                                  locale,
                                  onRefreshState: setRefresh,
                              })
                            : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ProviderPanel, {
                                  t,
                                  locale,
                                  onRefreshState: setRefresh,
                              }),
                }),
            }),
        ],
    });
}
//#endregion
//#region src/client/locales.js
/** zh dictionary. */
const zh = {
    "lens.title": "上下文",
    "lens.window": "窗口占用",
    "lens.windowOf": "{used} / {total}",
    "lens.composition": "构成（最近请求）",
    "lens.system": "system",
    "lens.tools": "tools",
    "lens.messages": "messages",
    "lens.sessionTotal": "会话累计",
    "lens.input": "输入（未命中）",
    "lens.cacheRead": "缓存读取",
    "lens.cacheWrite": "缓存写入",
    "lens.output": "输出",
    "lens.cacheHit": "KV 缓存命中率",
    "lens.empty": "本会话还没有请求。发一条消息后这里会显示 context 构成。",
    "lens.absent": "当前环境未提供 token 统计（token-meter 未挂载）。",
    "lens.approx": "构成为启发式估算，非 provider 精确值。",
    "heat.refresh": "刷新",
    "heat.error": "加载失败",
    "heat.retry": "重试",
    "heat.mon": "一",
    "heat.wed": "三",
    "heat.fri": "五",
    "heat.gridLabel": "按周的 token 用量热力图",
    "stats.title": "使用统计",
    "stats.lifetimeTotal": "全部服务商累计",
    "stats.lifetimePeak": "单日合计峰值",
    "stats.longestSession": "最长聊天时长",
    "stats.currentStreak": "当前连续天数",
    "stats.longestStreak": "最长连续天数",
    "stats.rangeTitle": "时间范围",
    "stats.range7d": "近 7 日",
    "stats.range30d": "近 30 日",
    "stats.tokenActivity": "全部服务商 · Token 活动",
    "stats.modeDaily": "每日",
    "stats.modeWeekly": "每周",
    "stats.modeCumulative": "累计",
    "stats.dailyTrend": "每日 Token 趋势图",
    "stats.modelUsage": "模型用量",
    "stats.tokenUnit": "tokens",
    "stats.day": "天",
    "stats.hour": "小时",
    "stats.minute": "分钟",
    "stats.heatmapCell": "{date} · {tokens} tokens · {turns} 轮 · {tools} 次工具",
    "stats.heatmapWeeklyCell": "{date} 当周 · {tokens} tokens · {turns} 轮 · {tools} 次工具",
    "stats.heatmapCumulativeCell":
        "截至 {date} · 累计 {tokens} tokens · {turns} 轮 · {tools} 次工具",
    "stats.emptyTitle": "暂无用量数据",
    "stats.emptyDescription": "开始对话后，这里会按模型和日期统计 token 用量。",
    "tab.usage": "应用用量",
    "tab.providers": "服务商",
    "balance.title": "账户余额",
    "balance.available": "可用余额",
    "balance.normal": "现金余额",
    "balance.bonus": "赠送余额",
    "balance.emptyTitle": "未登录 DeepSeek 账号",
    "balance.emptyDesc": "登录 DeepSeek 账号后，这里会显示可用余额。",
    "balance.failedTitle": "余额读取失败",
    "balance.failedDesc": "平台暂时无法访问，稍后重试。",
    "balance.unavailableTitle": "当前环境不支持余额查询",
    "balance.unavailableDesc": "该 profile 未挂载 DeepSeek 账号插件。",
    "balance.note": "余额来自 DeepSeek 平台，仅供查看。",
    "balance.orderHint": "消费时优先扣减赠送余额，再扣现金余额。",
    "balance.grantsTitle": "赠金",
    "balance.grantsNote": "仅列出平台尚未确认的赠金；已确认过的请到平台查看。",
    "balance.soonestExpiry": "最近过期",
    "balance.expired": "已过期",
    "balance.expiresToday": "今天过期",
    "balance.expiresSoon": "{n} 天后过期",
    "balance.expiresIn": "{n} 天后过期",
    "balance.accountTitle": "账号",
    "balance.unnamed": "未命名用户",
    "balance.noContact": "未绑定联系方式",
    "balance.usageLink": "平台用量页",
    "balance.topUpLink": "去充值",
};
/** en dictionary. */
const en = {
    "lens.title": "Context",
    "lens.window": "Window",
    "lens.windowOf": "{used} / {total}",
    "lens.composition": "Composition (last request)",
    "lens.system": "system",
    "lens.tools": "tools",
    "lens.messages": "messages",
    "lens.sessionTotal": "Session total",
    "lens.input": "Input (uncached)",
    "lens.cacheRead": "Cache read",
    "lens.cacheWrite": "Cache write",
    "lens.output": "Output",
    "lens.cacheHit": "KV cache hit rate",
    "lens.empty":
        "No requests in this session yet. Send a message and the composition appears here.",
    "lens.absent": "Token statistics are unavailable here (token-meter not mounted).",
    "lens.approx": "Composition is a heuristic estimate, not a provider figure.",
    "heat.refresh": "Refresh",
    "heat.error": "Failed to load",
    "heat.retry": "Retry",
    "heat.mon": "Mon",
    "heat.wed": "Wed",
    "heat.fri": "Fri",
    "heat.gridLabel": "Weekly token-usage heatmap",
    "stats.title": "Usage",
    "stats.lifetimeTotal": "Lifetime tokens",
    "stats.lifetimePeak": "Peak tokens",
    "stats.longestSession": "Longest session",
    "stats.currentStreak": "Current streak",
    "stats.longestStreak": "Longest streak",
    "stats.rangeTitle": "Time range",
    "stats.range7d": "Last 7d",
    "stats.range30d": "Last 30d",
    "stats.tokenActivity": "All providers · Token activity",
    "stats.modeDaily": "Daily",
    "stats.modeWeekly": "Weekly",
    "stats.modeCumulative": "Cumulative",
    "stats.dailyTrend": "Daily token trend",
    "stats.modelUsage": "Model usage",
    "stats.tokenUnit": "tokens",
    "stats.day": "d",
    "stats.hour": "h",
    "stats.minute": "m",
    "stats.heatmapCell": "{date} · {tokens} tokens · {turns} turns · {tools} tool calls",
    "stats.heatmapWeeklyCell":
        "Week of {date} · {tokens} tokens · {turns} turns · {tools} tool calls",
    "stats.heatmapCumulativeCell":
        "Through {date} · {tokens} tokens cumulative · {turns} turns · {tools} tool calls",
    "stats.emptyTitle": "No usage yet",
    "stats.emptyDescription": "Once you start chatting, token usage appears here by model and day.",
    "tab.usage": "App usage",
    "tab.providers": "Providers",
    "balance.title": "Account balance",
    "balance.available": "Available",
    "balance.normal": "Cash balance",
    "balance.bonus": "Bonus balance",
    "balance.emptyTitle": "Not signed in",
    "balance.emptyDesc": "Sign in to a DeepSeek account to see the available balance here.",
    "balance.failedTitle": "Could not read the balance",
    "balance.failedDesc": "The platform could not be reached. Try again shortly.",
    "balance.unavailableTitle": "Balance is unavailable here",
    "balance.unavailableDesc": "This profile does not mount the DeepSeek account plugin.",
    "balance.note": "Read from the DeepSeek platform; view only.",
    "balance.orderHint": "Bonus balance is spent before cash.",
    "balance.grantsTitle": "Bonus grants",
    "balance.grantsNote":
        "Only grants the platform has not yet acknowledged are listed; check the platform for the rest.",
    "balance.soonestExpiry": "Next expiry",
    "balance.expired": "Expired",
    "balance.expiresToday": "Expires today",
    "balance.expiresSoon": "Expires in {n}d",
    "balance.expiresIn": "Expires in {n} days",
    "balance.accountTitle": "Account",
    "balance.unnamed": "Unnamed user",
    "balance.noContact": "No contact info",
    "balance.usageLink": "Platform usage",
    "balance.topUpLink": "Top up",
};
/** Locale namespace owned by this plugin. */
const NS = "dsh-usage-hub-5fffx";
//#endregion
//#region src/client/style.js
/** Plugin identity used for the style tag and slot ids. */
const ID = "dsh-usage-hub-5fffx";
/**
 * All classes are `duh-` prefixed (deepseek context lens) to stay collision
 * free inside the host page. Colors reference the harness design-platform
 * aliases only, so both light and dark themes render correctly with zero
 * media queries: the aliases re-map under body[data-ds-dark-theme].
 *
 * Heatmap cells use color-mix over --dsw-alias-state-business-primary (the
 * theme's brand blue) for the five discrete levels, matching GitHub's
 * contribution-graph look while staying theme-aware.
 */
const CSS = `
/* ---- session-header lens trigger + panel ---- */
.duh-wrap{position:relative;display:inline-flex}
.duh-trigger{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 8px;border:none;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:16px;cursor:pointer}
.duh-trigger:hover,.duh-trigger[data-open]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.duh-trigger-text{font-variant-numeric:tabular-nums;min-width:30px;text-align:left}
.duh-ring{flex:none}
.duh-ring-bg{fill:none;stroke:var(--dsw-alias-border-l2);stroke-width:2}
.duh-ring-fg{fill:none;stroke:var(--dsw-alias-state-business-primary);stroke-width:2;transition:stroke-dasharray .3s ease}

.duh-panel{position:absolute;top:calc(100% + 6px);right:0;z-index:40;width:340px;max-width:calc(100vw - 24px);display:flex;flex-direction:column;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));box-shadow:var(--dsw-shadow-lv2,0 8px 24px rgba(0,0,0,.16));overflow:hidden}
.duh-head{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:46px;padding:0 8px 0 16px;flex:none}
.duh-head-lead{display:flex;align-items:center;gap:10px;min-width:0}
/* The page title carries size; the tabs beside it stay quiet. Negative
   tracking at this size, tightening toward zero as it grows. */
.duh-title{color:var(--dsw-alias-label-primary);font-size:var(--duh-fs-title);font-weight:600;line-height:26px;letter-spacing:-0.02em;white-space:nowrap}

/* Page switcher: borderless pills where only the active one is filled, so the
   row reads as navigation rather than as a second control strip. */
.duh-headtabs{display:inline-flex;align-items:center;gap:2px;flex:none;min-width:0}
.duh-headtab{height:24px;padding:0 11px;border:none;border-radius:999px;background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:12px;font-weight:500;line-height:24px;cursor:pointer;white-space:nowrap;transition:color 120ms ease-out,background-color 120ms ease-out}
.duh-headtab:hover{color:var(--dsw-alias-label-primary)}
.duh-headtab:active{transform:scale(.96)}
.duh-headtab[data-active]{background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);font-weight:600}
@media (prefers-reduced-motion:reduce){ .duh-headtab:active{transform:none} }
.duh-body{padding:8px 14px 14px;overflow-y:auto;max-height:60vh;display:flex;flex-direction:column;gap:12px;--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}
.duh-section{display:flex;flex-direction:column;gap:6px}
.duh-rowhead{display:flex;align-items:baseline;justify-content:space-between;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px;gap:8px}
.duh-num{color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums;font-size:12px;font-weight:600}

.duh-track{position:relative;height:8px;border-radius:999px;background:var(--dsw-alias-interactive-bg-hover);overflow:hidden;display:flex}
.duh-seg{height:100%;min-width:1px}
.duh-seg-system{background:var(--dsw-alias-state-warn-primary)}
.duh-seg-tools{background:var(--dsw-alias-state-business-primary)}
.duh-seg-messages{background:var(--dsw-static-deepseek-300,var(--dsw-alias-state-business-primary))}
.duh-seg-hit{background:var(--dsw-alias-state-success-primary)}

.duh-comp{display:grid;grid-template-columns:10px 64px 1fr 48px 36px;align-items:center;gap:8px;font-size:12px;line-height:18px}
.duh-dot{width:8px;height:8px;border-radius:50%;justify-self:center}
.duh-dot-system{background:var(--dsw-alias-state-warn-primary)}
.duh-dot-tools{background:var(--dsw-alias-state-business-primary)}
.duh-dot-messages{background:var(--dsw-static-deepseek-300,var(--dsw-alias-state-business-primary))}
.duh-comp-label{color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.duh-comp-track{height:6px;border-radius:999px;background:var(--dsw-alias-interactive-bg-hover);overflow:hidden}
.duh-comp-fill{height:100%;border-radius:inherit;min-width:2px;background:var(--dsw-alias-label-tertiary)}
.duh-comp-value{color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums;text-align:right}
.duh-comp-pct{color:var(--dsw-alias-label-caption);font-variant-numeric:tabular-nums;text-align:right;font-size:11px}

.duh-stat{display:flex;justify-content:space-between;font-size:12px;line-height:20px}
.duh-stat-label{color:var(--dsw-alias-label-secondary)}
.duh-hitblock{display:flex;flex-direction:column;gap:5px;margin-top:2px}
.duh-hint{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;margin:6px 0}
.duh-footnote{color:var(--dsw-alias-label-caption);font-size:11px;line-height:16px;margin:4px 0 0}

/* ---- sidebar footer usage trigger + panel ---- */
.duh-heatwrap{position:relative;width:100%;display:flex}
.duh-heatbadge{width:100%;height:34px;display:inline-flex;align-items:center;gap:8px;padding:0 8px 0 6px;border:none;border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;cursor:pointer;overflow:hidden;transition:background-color 120ms ease-out}
.duh-heatbadge:hover,.duh-heatbadge[data-open]{background:var(--dsw-alias-interactive-bg-hover-solid)}
/* Feedback on press, not release. */
.duh-heatbadge:active{transform:scale(.985)}
.duh-heatbadge-label{text-overflow:ellipsis;white-space:nowrap;min-width:0;overflow:hidden;text-align:left}
.duh-heatbadge-rail{width:36px;height:36px;justify-content:center;gap:0;padding:0;border-radius:50%;flex:none}

/* The panel is a floating surface, not a dialog: it anchors to the trigger it
   came from and enters along the axis it will leave along, so the spatial
   relationship between button and content stays obvious.
   Sizing is content-driven and clamped to the viewport, so a tall window
   shows every section at once and a short one scrolls — no fixed height to
   outgrow and no media queries to maintain.
   The background is opaque. A translucent material reads well over uniform
   chrome, but this panel floats over arbitrary chat content, and text over a
   varying blurred backdrop loses contrast — legibility wins over the effect. */
.duh-settings-panel{
  position:fixed;
  left:12px;
  bottom:96px;
  z-index:40;
  /* Grows with the window up to a comfortable reading measure. */
  width:clamp(400px,54vw,860px);
  max-width:calc(100vw - 24px);
  /* Use every pixel of vertical space between the top of the window and the
     trigger. An arbitrary hard cap here is what forced scrolling on tall
     windows — the viewport already knows how much room there is. */
  max-height:calc(100vh - 108px);
  display:flex;
  flex-direction:column;
  /* Type ramp. Each step is a visible jump, and nothing in the body sits
     below micro: small type bought vertical space and cost more legibility
     than the space was worth. Defined on the panel root so the header and the
     page share one scale. */
  --duh-fs-title:20px;
  --duh-fs-section:14px;
  --duh-fs-value:13px;
  --duh-fs-caption:12px;
  --duh-fs-micro:11px;
  border:1px solid var(--dsw-alias-border-l1);
  border-radius:14px;
  background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));
  box-shadow:0 1px 1px rgba(0,0,0,.04),0 8px 24px rgba(0,0,0,.14),0 24px 56px rgba(0,0,0,.12);
  overflow:hidden;
  transform-origin:0 100%;
  /* Critically damped: nothing here was flicked, so no overshoot. */
  animation:duh-panel-in 220ms cubic-bezier(.32,.72,0,1) both;
}
@keyframes duh-panel-in{
  from{opacity:0;transform:scale(.97) translateY(8px)}
  to{opacity:1;transform:none}
}
/* Bright top edge: light catching the top face of the surface. */
.duh-settings-panel::before{
  content:"";
  position:absolute;
  inset:0 0 auto;
  height:1px;
  background:linear-gradient(90deg,transparent,rgba(255,255,255,.5) 20%,rgba(255,255,255,.5) 80%,transparent);
  pointer-events:none;
}
/* flex:1 plus min-height:0 lets the body take exactly the height its content
   needs and only shrink (and scroll) when the panel hits its viewport cap.
   A fixed max-height here was what forced scrolling on tall windows. */
.duh-heatbody{
  flex:1 1 auto;
  min-height:0;
  padding:12px 16px 14px;
  overflow-y:auto;
  overscroll-behavior:contain;
  display:flex;
  flex-direction:column;
  gap:12px;
  /* Fade content at the scroll edge instead of a hard cutoff under the
     header, so the panel reads as one continuous surface. */
  mask-image:linear-gradient(to bottom,transparent 0,#000 12px);
  -webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 12px);
  --dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);
  --dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2);
}
/* The height-locked wrapper: JS pins a min-height to it so switching pages
   never resizes the panel. Pages that need less simply leave space below. */
.duh-heatcontent{display:flex;flex-direction:column;gap:var(--duh-gap)}
.duh-heaterror{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:8px 10px;border-radius:9px;background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);font-size:var(--duh-fs-caption);line-height:18px}
.duh-retry{border:none;background:none;color:inherit;font:inherit;font-size:var(--duh-fs-caption);font-weight:600;cursor:pointer;flex:none;padding:0;text-decoration:underline}

@media (prefers-reduced-motion:reduce){
  /* Cross-fade, no scale or travel. */
  .duh-settings-panel{animation:duh-panel-fade 160ms ease-out both}
  @keyframes duh-panel-fade{from{opacity:0}to{opacity:1}}
  .duh-heatbadge:active{transform:none}
}





/* ---- usage stats panel ---- */
/* One palette source and one type/spacing scale for the whole panel.
   Every size below comes from these variables: the previous version had
   accumulated one-off values between 9px and 12px, and that absence of a
   real ramp is what made the panel read as cramped rather than considered. */
.duh-stats{
  --duh-chart-1:var(--dsw-alias-state-business-primary);
  --duh-chart-2:var(--dsw-alias-state-success-primary);
  --duh-chart-3:color-mix(in srgb,var(--dsw-alias-state-business-primary) 55%,var(--dsw-alias-state-success-primary));
  --duh-chart-4:var(--dsw-alias-state-error-primary);
  --duh-chart-5:var(--dsw-alias-state-warn-primary);
  --duh-chart-6:var(--dsw-alias-label-tertiary);
  /* Spacing. Comfortable by default; when the panel runs out of window it
     scrolls rather than compressing the type to fit. */
  --duh-gap:14px;
  --duh-pad:16px;
  --duh-radius:12px;
  display:flex;
  flex-direction:column;
  gap:var(--duh-gap);
  /* Tabular figures throughout: these numbers are compared column to
     column, and proportional digits make them jitter as values change. */
  font-variant-numeric:tabular-nums;
}

/* A grouping surface: one fill groups a section, so no border is needed and
   nothing draws a box around every part of a box. */
.duh-card{
  display:flex;
  flex-direction:column;
  gap:12px;
  padding:var(--duh-pad);
  border-radius:var(--duh-radius);
  background:var(--dsw-alias-fill-l1,var(--dsw-alias-interactive-bg-hover));
  border:1px solid var(--dsw-alias-border-l2);
}
.duh-card-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;min-height:28px}
/* Size and weight together: the section title is clearly larger than the
   data beneath it, which is what separates a heading from its content. */
.duh-card-title{color:var(--dsw-alias-label-primary);font-size:var(--duh-fs-section);font-weight:600;line-height:20px;letter-spacing:-0.01em}

/* ---- summary ---- */
.duh-summary{display:flex;align-items:stretch;border-radius:var(--duh-radius);background:var(--dsw-alias-fill-l1,var(--dsw-alias-interactive-bg-hover));border:1px solid var(--dsw-alias-border-l2);overflow:hidden}
/* Each cell owns its leading hairline, so the divider count always matches
   the metric count without the caller interleaving separators. */
.duh-summary-cell{display:flex;align-items:stretch;flex:1;min-width:0}
/* The headline metric takes extra width; the four supporting facts stay
   equal, so the row reads as one headline plus four details rather than as
   five peers. It also gives the longer Chinese labels room on one line. */
.duh-summary-cell:first-child{flex:1.35}
.duh-summary-item{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:14px 6px}
.duh-summary-div{width:1px;background:var(--dsw-alias-border-l2);margin:12px 0;flex:none}
.duh-summary-value{color:var(--dsw-alias-label-primary);font-size:17px;font-weight:600;line-height:22px;letter-spacing:-0.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.duh-summary-cell:first-child .duh-summary-value{font-size:21px;letter-spacing:-0.03em}
/* Labels stay on one line: wrapping in a row of five would stagger the
   baselines and break the row rhythm. */
.duh-summary-label{color:var(--dsw-alias-label-tertiary);font-size:var(--duh-fs-caption);line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}

/* ---- segmented control (in-panel filters) ---- */
.duh-tabs{display:inline-flex;align-items:center;gap:2px;height:28px;padding:3px;border-radius:999px;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l2);flex:none}
.duh-tab{height:22px;padding:0 12px;border:none;border-radius:999px;background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:var(--duh-fs-caption);font-weight:500;line-height:22px;cursor:pointer;white-space:nowrap;transition:color 120ms ease-out,background-color 120ms ease-out}
.duh-tab:hover{color:var(--dsw-alias-label-primary)}
/* Feedback on press, not on release. */
.duh-tab:active{transform:scale(.96)}
.duh-tab[data-active]{background:var(--dsw-alias-interactive-bg-hover-solid,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-label-primary);font-weight:600}

/* ---- activity grid ---- */
.duh-hm{display:flex;flex-direction:column;gap:6px}
/* The ruler spans exactly the column track, offset by the weekday gutter, so
   labels sit over the columns they name. */
.duh-hm-months{display:grid;gap:1px;height:15px;margin-left:25px}
.duh-hm-month{font-size:var(--duh-fs-micro);line-height:15px;color:var(--dsw-alias-label-caption);white-space:nowrap;overflow:visible}
.duh-hm-body{display:flex;gap:3px}
.duh-hm-days{display:flex;flex-direction:column;justify-content:space-between;width:22px;flex:none;padding:1px 0}
.duh-hm-day{font-size:var(--duh-fs-micro);line-height:12px;color:var(--dsw-alias-label-caption);display:flex;align-items:center}
.duh-hm-cols{display:grid;gap:1px;flex:1;min-width:0}
.duh-hm-col{display:flex;flex-direction:column;gap:2px;min-width:0}
.duh-hm-cell{width:100%;aspect-ratio:1;min-width:0;border-radius:2px;border:1px solid transparent;padding:0;cursor:pointer;background:var(--dsw-alias-interactive-bg-hover);transition:transform 120ms ease-out}
/* Scale on hover rather than an outline: an outline on a small cell reads as
   a border change and shifts perceived weight across the row. */
.duh-hm-cell:hover{transform:scale(1.16);border-color:var(--dsw-alias-label-secondary)}
.duh-hm-cell[data-selected]{border-color:var(--dsw-alias-state-business-primary);box-shadow:0 0 0 1px var(--dsw-alias-state-business-primary)}
.duh-hm-l0{background:var(--dsw-alias-interactive-bg-hover)}
.duh-hm-l1{background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 25%,var(--dsw-alias-interactive-bg-hover))}
.duh-hm-l2{background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 50%,var(--dsw-alias-interactive-bg-hover))}
.duh-hm-l3{background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 75%,var(--dsw-alias-interactive-bg-hover))}
.duh-hm-l4{background:var(--dsw-alias-state-business-primary)}

/* ---- charts ---- */
.duh-chart{width:100%;height:clamp(168px,20vh,240px)}
.duh-legend{display:flex;flex-wrap:wrap;gap:6px 16px;justify-content:center;padding:0 0 2px}
.duh-legend-item{display:inline-flex;align-items:center;gap:7px;font-size:var(--duh-fs-caption);line-height:16px;color:var(--dsw-alias-label-secondary);max-width:100%}
.duh-legend-dot{width:10px;height:2px;border-radius:1px;flex:none}
.duh-legend-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--dsw-font-mono,ui-monospace,monospace)}

/* Donut beside a ranked list; the list keeps its own column so long model
   names truncate instead of reflowing the chart. */
.duh-donut{display:grid;grid-template-columns:minmax(0,clamp(128px,13vw,172px)) minmax(0,1fr);gap:22px;align-items:center}
.duh-donut-wrap{position:relative;width:100%;height:clamp(128px,13vw,172px)}
.duh-donut-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;pointer-events:none;text-align:center;padding:0 30px}
.duh-donut-total{color:var(--dsw-alias-label-primary);font-size:18px;font-weight:600;line-height:22px;letter-spacing:-0.02em;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.duh-donut-unit{color:var(--dsw-alias-label-tertiary);font-size:var(--duh-fs-micro);line-height:14px;text-transform:uppercase;letter-spacing:0.06em}
.duh-modellist2{display:flex;flex-direction:column;min-width:0}
.duh-modelitem{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:baseline;gap:2px 10px;padding:8px 0;border-bottom:1px solid var(--dsw-alias-border-l2)}
.duh-modelitem:last-child{border-bottom:none}
.duh-modelitem-dot{width:9px;height:9px;border-radius:2px;flex:none;align-self:center}
.duh-modelitem-name{color:var(--dsw-alias-label-primary);font-size:var(--duh-fs-value);line-height:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--dsw-font-mono,ui-monospace,monospace)}
.duh-modelitem-pct{color:var(--dsw-alias-label-primary);font-size:var(--duh-fs-value);font-weight:600;line-height:18px;text-align:right}
.duh-modelitem-tokens{grid-column:2;color:var(--dsw-alias-label-tertiary);font-size:var(--duh-fs-caption);line-height:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

/* ---- controls & states ---- */
.duh-refresh{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:9px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);font:inherit;font-size:var(--duh-fs-caption);cursor:pointer;transition:color 120ms ease-out,background-color 120ms ease-out}
.duh-refresh:hover{color:var(--dsw-alias-label-primary)}
.duh-refresh:active{transform:scale(.97)}
.duh-refresh:disabled{opacity:.5;cursor:default}
/* Header variant: an icon-only target. The header already carries a title and
   the page tabs, and a third labelled control competes with both. */
.duh-refresh-head{width:30px;height:30px;padding:0;justify-content:center;border-color:transparent;background:transparent}
.duh-refresh-head:hover{background:var(--dsw-alias-interactive-bg-hover)}
/* The spinning icon is the entire progress signal: no label changes, so the
   header row never reflows mid-request. */
.duh-refresh-head[aria-busy] svg{animation:duh-spin 900ms linear infinite}
@keyframes duh-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){
  .duh-refresh-head[aria-busy] svg{animation:none;opacity:.5}
  .duh-tab:active,.duh-refresh:active{transform:none}
  .duh-hm-cell{transition:none}
  .duh-hm-cell:hover{transform:none}
}

.duh-empty{display:flex;flex-direction:column;align-items:center;gap:6px;padding:32px 20px;border:1px dashed var(--dsw-alias-border-l2);border-radius:var(--duh-radius);text-align:center}
.duh-empty-title{color:var(--dsw-alias-label-primary);font-size:var(--duh-fs-value);font-weight:600;line-height:19px}
.duh-empty-desc{color:var(--dsw-alias-label-tertiary);font-size:var(--duh-fs-caption);line-height:18px;max-width:36ch}

/* ---- first-open skeleton ---- */
/* Occupies the same boxes as the loaded panel so it opens at its final size.
   A gentle pulse reads as working without a shimmer sweeping across 364
   grid cells. */
.duh-skel{background:var(--dsw-alias-interactive-bg-hover);border-radius:4px;animation:duh-skel-pulse 1500ms ease-in-out infinite}
@keyframes duh-skel-pulse{0%,100%{opacity:.5}50%{opacity:.95}}
.duh-skel-summary-value{height:22px;width:58%}
.duh-skel-summary-label{height:16px;width:78%}
.duh-skel-tabs{height:28px;width:146px;border-radius:999px;flex:none}
.duh-skel-legend{height:16px;width:200px;margin:0 auto;border-radius:8px}
.duh-skel-fill{width:100%;height:100%;border-radius:8px}
.duh-skel-list{width:100%;height:88px;border-radius:8px;align-self:center}
/* A ring, not a disc: it stands in for the donut. */
.duh-skel-ring{width:100%;height:100%;border-radius:50%;border:16px solid var(--dsw-alias-interactive-bg-hover);animation:duh-skel-pulse 1500ms ease-in-out infinite}
/* Balance placeholders, sized to the type they stand in for. */
.duh-skel-balance-row{height:19px;width:70%}
@media (prefers-reduced-motion:reduce){
  .duh-skel,.duh-skel-ring{animation:none;opacity:.7}
}

/* Recharts renders inline SVG; these keep grid and axis on theme tokens. */
.duh-chart .recharts-cartesian-grid line{stroke:var(--dsw-alias-border-l2)}
.duh-chart .recharts-cartesian-axis-line,.duh-chart .recharts-cartesian-axis-tick-line{stroke:transparent}
.duh-chart .recharts-text{fill:var(--dsw-alias-label-caption);font-size:var(--duh-fs-micro)}
.duh-chart .recharts-curve.recharts-tooltip-cursor{stroke:var(--dsw-alias-border-l1)}

/* Opaque: the tooltip covers chart lines and labels, and a blurred backdrop
   under small text costs more legibility than the material is worth. */
.duh-tip{
  border:1px solid var(--dsw-alias-border-l1);
  border-radius:9px;
  background:var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-layer-2));
  box-shadow:var(--dsw-shadow-lv2,0 8px 24px rgba(0,0,0,.16));
  padding:8px 11px;
  font-size:var(--duh-fs-caption);
  line-height:18px;
}
.duh-tip-label{color:var(--dsw-alias-label-tertiary);margin-bottom:5px;font-size:var(--duh-fs-micro)}
.duh-tip-row{display:flex;align-items:center;gap:10px;justify-content:space-between}
.duh-tip-name{display:inline-flex;align-items:center;gap:7px;color:var(--dsw-alias-label-secondary);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--dsw-font-mono,ui-monospace,monospace);font-size:var(--duh-fs-micro)}
.duh-tip-dot{width:8px;height:8px;border-radius:50%;flex:none}
.duh-tip-val{color:var(--dsw-alias-label-primary);font-weight:600}

/* ---- balance page ---- */
/* The headline figure lives in the summary strip now, shared with the usage
   page's rhythm; the balance card below itemizes every wallet. */
.duh-balance-rows{display:flex;flex-direction:column;margin-top:4px}
.duh-balance-row{display:flex;align-items:baseline;justify-content:space-between;gap:14px;padding:7px 0;border-bottom:1px solid var(--dsw-alias-border-l2);font-size:var(--duh-fs-value);line-height:19px}
.duh-balance-row:last-child{border-bottom:none}
.duh-balance-row-label{color:var(--dsw-alias-label-secondary);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.duh-balance-row-value{color:var(--dsw-alias-label-primary);font-weight:600;white-space:nowrap}
.duh-balance-note{color:var(--dsw-alias-label-caption);font-size:var(--duh-fs-micro);line-height:16px;margin-top:4px}
/* Deduction order. It is the one fact that makes the bonus balance actionable
   — it is spent first — so it sits directly under the amounts it explains. */
.duh-orderhint{
  margin-top:12px;
  padding:9px 12px;
  border-radius:9px;
  background:var(--dsw-alias-interactive-bg-hover);
  border-left:2px solid var(--dsw-alias-state-warn-primary);
  color:var(--dsw-alias-label-secondary);
  font-size:var(--duh-fs-caption);
  line-height:18px;
}
/* Unacknowledged bonus grants, each with its expiry. A near expiry is amber
   and carries the amber over to the date, where the eye checks first. */
.duh-grants{display:flex;flex-direction:column;gap:2px;margin-top:4px}
.duh-grants-title{color:var(--dsw-alias-label-secondary);font-size:var(--duh-fs-caption);font-weight:600;line-height:18px;padding-bottom:2px}
.duh-grant{display:flex;align-items:baseline;justify-content:space-between;gap:14px;padding:6px 0;border-bottom:1px solid var(--dsw-alias-border-l2);font-size:var(--duh-fs-value);line-height:19px}
.duh-grant:last-of-type{border-bottom:none}
.duh-grant-label{color:var(--dsw-alias-label-primary);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.duh-grant-expiry{color:var(--dsw-alias-label-tertiary);font-size:var(--duh-fs-micro);white-space:nowrap}
.duh-grant-expiry[data-soon]{color:var(--dsw-alias-state-warn-primary);font-weight:600}
.duh-grant-value{color:var(--dsw-alias-label-primary);font-weight:600;white-space:nowrap}
.duh-grants-note{color:var(--dsw-alias-label-caption);font-size:var(--duh-fs-micro);line-height:15px;padding-top:4px}

/* ---- account card ---- */
/* Avatar plus identity, laid out like the official account menu: picture on
   the left, name over contact on the right. */
.duh-account{display:flex;align-items:center;gap:12px;min-width:0}
.duh-account-avatar{flex:none;width:38px;height:38px;display:inline-flex;align-items:center;justify-content:center;border-radius:50%;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-tertiary);overflow:hidden}
.duh-account-avatar img{width:100%;height:100%;object-fit:cover;display:block}
.duh-account-copy{display:flex;flex-direction:column;gap:2px;min-width:0}
.duh-account-name{color:var(--dsw-alias-label-primary);font-size:var(--duh-fs-value);font-weight:600;line-height:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.duh-account-contact{color:var(--dsw-alias-label-tertiary);font-size:var(--duh-fs-caption);line-height:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* Platform page links sit under the identity, left-aligned so the card reads
   as one block: identity first, actions second. */
.duh-account-links{display:flex;flex-wrap:wrap;gap:8px}
/* Skeleton pieces for the account card, sized to the type they stand in for. */
.duh-skel-avatar{width:38px;height:38px;border-radius:50%;flex:none}
.duh-skel-account-name{height:18px;width:120px}
.duh-skel-account-contact{height:16px;width:170px}
.duh-link{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 13px;border:1px solid var(--dsw-alias-border-l2);border-radius:9px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);font:inherit;font-size:var(--duh-fs-caption);text-decoration:none;cursor:pointer;transition:color 120ms ease-out}
.duh-link:hover{color:var(--dsw-alias-label-primary)}
`;
//#endregion
//#region src/client/index.js
/**
 * dsh-usage-hub-5fffx — browser client half.
 *
 * Two UI contributions, one data flow each:
 *   1. `conversation.session.header.actions` (session scope) — ContextLens:
 *      live window occupancy, composition, and session totals straight from
 *      the official token-meter projections via `useProjection` (no RPC).
 *   2. `settings.section` (root scope) — UsageStats: the lifetime usage
 *      dashboard, fed by this plugin's own host-half endpoint.
 */
/** Services required for locale registration and slot contributions. */
const inject = ["slots", "locale"];
/**
 * Client plugin body: inject the stylesheet, register the dictionaries, and
 * contribute the header action and the settings panel.
 * @param ctx - client root context.
 */
function apply(ctx) {
    injectStyle();
    ctx.effect(
        () =>
            ctx.locale.register(NS, {
                zh,
                en,
            }),
        "dsh-usage-hub-5fffx: dictionaries"
    );
    ctx.slots.inject("conversation.session.header.actions", () =>
        ctx.slots.register(
            {
                name: "conversation.session.header.actions",
                id: "dsh-usage-hub-5fffx",
                order: 30,
                locale: NS,
            },
            ContextLens
        )
    );
    ctx.slots.inject("settings.section", () =>
        ctx.slots.register(
            {
                name: "settings.section",
                id: "dsh-usage-hub-5fffx-settings",
                label: () => "用量中心",
                order: 31,
                locale: NS,
            },
            UsageStats
        )
    );
}
/** One <style> tag per load; the loader removes plugin-owned tags on unload. */
function injectStyle() {
    if (typeof document === "undefined") return;
    const tagId = `${ID}/settings-panel-recharge.css`;
    if (document.querySelector(`style[data-plugin-css=${JSON.stringify(tagId)}]`) === null) {
        const tag = document.createElement("style");
        tag.dataset.pluginCss = tagId;
        tag.textContent =
            CSS +
            ".duh-vendors .sv-amount { flex-wrap:wrap; }\n.duh-vendors .sv-recharge {\n    display:inline-flex; align-items:center; justify-content:center;\n    padding:3px 10px; border-radius:7px; font-size:12px; font-weight:600;\n    line-height:18px; text-decoration:none; color:var(--sv-color);\n    background:color-mix(in srgb,var(--sv-color) 10%,transparent);\n    border:1px solid color-mix(in srgb,var(--sv-color) 38%,transparent);\n}\n.duh-vendors .sv-recharge:hover, .duh-vendors .sv-recharge:focus-visible {\n    background:var(--sv-color); color:#101621; outline-offset:2px;\n}" +
            ".duh-vendors { display:grid; gap:8px; color:#f3f6ff; font-size:14px; font-variant-numeric:tabular-nums; }\n.duh-vendors .sv-line { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px; }\n.duh-vendors .sv-tabs { display:flex; padding:3px; background:#242c3c; border-radius:10px; }\n.duh-vendors button { border:none; background:transparent; color:#bfccdf; padding:5px 12px; font-size:12px; border-radius:7px; cursor:pointer; }\n.duh-vendors button[aria-pressed=true], .duh-vendors button:hover { background:#41516d; color:white; }\n.duh-vendors .sv-note, .duh-vendors span { color:#b4c3da; font-size:12px; line-height:1.55; }\n.duh-vendors .sv-card { padding:10px 14px; background:#222a38; border:1px solid #39465b; border-radius:13px; }\n.duh-vendors .sv-card strong { border-left:4px solid var(--sv-color); padding-left:9px; }\n.duh-vendors .sv-amount { display:flex; align-items:center; gap:8px; color:var(--sv-color); }\n.duh-vendors .sv-numbers { display:grid; grid-template-columns:repeat(auto-fit,minmax(96px,1fr)); gap:8px; margin:8px 0 0; }\n.duh-vendors .sv-numbers b { display:block; font-size:13px; margin-top:4px; }\n.duh-vendors .sv-model { margin-top:6px; border-top:1px solid #39465b; padding-top:5px; color:#c4d0e1; font-size:12px; overflow-wrap:anywhere; }\r\n" +
            ".duh-settings .duh-summary-cell:nth-child(3){flex:1.8}.duh-settings .duh-summary-cell:nth-child(3) .duh-summary-value{font-size:13px;white-space:normal;text-align:center;overflow-wrap:anywhere}.duh-settings .duh-summary-item{padding:12px 3px}" +
            "\n" +
            ".duh-settings-panel.duh-settings {\r\n    color-scheme: dark;\r\n    --dsw-alias-bg-base: #141821;\r\n    --dsw-alias-bg-layer-1: #1d2330;\r\n    --dsw-alias-bg-layer-2: #151921;\r\n    --dsw-alias-bg-overlay: #262f40;\r\n    --dsw-alias-border-l1: #343d4e;\r\n    --dsw-alias-border-l2: #465064;\r\n    --dsw-alias-fill-l1: #293344;\r\n    --dsw-alias-interactive-bg-hover: #303a4c;\r\n    --dsw-alias-interactive-bg-hover-solid: #394660;\r\n    --dsw-alias-interactive-bg-hover-danger: #502635;\r\n    --dsw-alias-label-primary: #f4f6fb;\r\n    --dsw-alias-label-secondary: #c8d1e0;\r\n    --dsw-alias-label-tertiary: #9daec6;\r\n    --dsw-alias-label-caption: #a7b6c9;\r\n    --dsw-alias-state-business-primary: #7daaff;\r\n    --dsw-static-deepseek-300: #8cb6ff;\r\n    --dsw-alias-state-success-primary: #48dfbb;\r\n    --dsw-alias-state-error-primary: #ff8098;\r\n    --dsw-alias-state-warn-primary: #ffc472;\r\n    --dsw-alias-scrollbar-bg-l2: #48536a;\r\n    --dsw-alias-scrollbar-hover-l2: #61708a;\r\n    --dsw-font-mono: Consolas, monospace;\r\n    position: relative;\n    inset: auto;\n    z-index: auto;\n    width: 100%;\n    max-width: 100%;\n    min-width: 0;\n    max-height: none;\n    background: #151921 !important;\n    color: #f4f6fb;\n    opacity: 1 !important;\n    animation: none;\n    box-shadow: none;\n    isolation: isolate;\n    box-sizing: border-box;\n}\n.duh-settings .duh-heatbody {\n    overflow: visible;\n    mask-image: none;\n    padding: 14px;\n}\n.duh-settings .duh-head { flex-wrap: wrap; }\n.duh-settings .duh-heatcontent { min-width: 0; }\r\n";
        document.head.append(tag);
    }
}
//#endregion
module.exports = { apply, inject };
