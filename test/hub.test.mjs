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

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import React from "react";
import renderer, { act } from "react-test-renderer";
import { apply, collectUsage, name } from "../lib/index.js";

const home = mkdtempSync(join(tmpdir(), "dsh-hub-test-"));
process.env.DSH_HOME = home;
delete process.env.DSH_USAGE_HUB_WEBVIEW;
test.after(() => rmSync(home, { recursive: true, force: true }));
const routes = new Map();
const data = new Map();
const ctx = {
    effect: (f) => f(),
    webServer: { register: (route) => routes.set(route.path, route) },
    get: (k) => data.get(k),
    logger: { warn: () => {} },
};
apply(ctx);
async function call(path, options = {}) {
    let reply;
    const ready = new Promise((resolve) => (reply = resolve));
    const res = {
        setHeader() {},
        writeHead(status) {
            this.status = status;
        },
        end(s) {
            reply({ status: this.status, body: JSON.parse(s) });
        },
    };
    const req = {
        method: "GET",
        socket: { remoteAddress: "127.0.0.1" },
        headers: { host: "localhost:4567", "x-usage-hub-panel": "providers", ...options.headers },
        ...options.params,
    };
    const handler = routes.get("/api/dsh-usage-hub-5fffx/" + path).handler;
    await handler(req, res, options.peer ?? true);
    return ready;
}
test("distinct bundle and five authenticated routes", () => {
    const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    assert.equal(pkg.name, "dsh-usage-hub-5fffx");
    assert.equal(name, pkg.name);
    const patch = readFileSync(new URL("../cordis.patch.yml", import.meta.url), "utf8");
    assert.match(patch, /^\s*name: dsh-usage-hub-5fffx$/m);
    assert.match(patch, /^\s*- id: dsh-usage-hub-5fffx$/m);
    assert.ok([...routes.keys()].every(path => path.startsWith("/api/dsh-usage-hub-5fffx/")));
    assert.equal(routes.size, 5);
    for (const row of routes.values()) assert.equal(row.auth, "required");
});
test("reject unauthenticated, remote and cross-site requests", async () => {
    for (const opts of [
        { peer: false },
        { headers: { host: "foreign.invalid" } },
        { headers: { origin: "https://foreign.invalid" } },
        { headers: { "sec-fetch-site": "cross-site" } },
        { params: { socket: { remoteAddress: "192.0.2.1" } } },
    ]) {
        assert.equal((await call("days", opts)).status, 403);
    }
    assert.equal((await call("days", { params: { method: "POST" } })).status, 405);
    assert.equal(
        (await call("provider/stepfun", { headers: { "x-usage-hub-panel": "other" } })).status,
        403
    );
});
test("usage is local and the final event replaces the streamed sample", async () => {
    const time = new Date(2026, 5, 7, 12).getTime();
    const meta = { turn: 1, step: 1 };
    const events = [
        {
            type: "assistant/chunk",
            time,
            data: { ...meta, chunk: { type: "usage", usage: { inputTokens: 5 } } },
        },
        {
            type: "assistant/message",
            time,
            data: {
                ...meta,
                message: { source: { provider: "stepfun", model: "demo" } },
                usage: {
                    inputTokens: 10,
                    cacheReadTokens: 4,
                    cacheWriteTokens: 1,
                    outputTokens: 2,
                },
            },
        },
    ].map((e, i) => ({ ...e, seq: i + 1 }));
    data.set("sessions", { list: () => [{ id: "demo", events }] });
    for (let n = 0; n < 2; n++) {
        const out = await collectUsage(ctx);
        assert.equal(out.days[0].tokens, 17);
        assert.doesNotThrow(() => readFileSync(join(home, "storages", "dsh-usage-hub-cache.json")));
        assert.equal(out.days[0].models[0].model, "stepfun/demo");
    }
});
test("DeepSeek cash and bonus are added only within one currency", async () => {
    data.set("deepseekAccount", {
        getBalance: async () => ({
            status: "ready",
            value: [{ balance: 2, currency: "CNY" }],
            bonusWallets: [{ balance: "1", currency: "CNY" }],
        }),
    });
    assert.match((await call("provider/deepseek-account")).body.value, /3\.00/);
});
test("provider requests use the intended credential and fixed endpoints", async (t) => {
    const replies = [
        [
            "moonshotai-cn",
            "MOONSHOTAI_CN_API_KEY",
            "api.moonshot.cn",
            { data: { available_balance: "6.5" } },
        ],
        ["stepfun", "STEPFUN_API_KEY", "api.stepfun.com", { data: [{ balance: 6.5 }] }],
        ["minimax-cn", "MINIMAX_CN_API_KEY", "api.minimaxi.com", { available_amount: 6.5 }],
    ];
    data.set("credentials", { resolve: async (ref) => ({ value: ref }) });
    for (const [id, ref, host, payload] of replies) {
        const stub = t.mock.method(globalThis, "fetch", async (url, opts) => {
            assert.equal(new URL(url).hostname, host);
            assert.equal(opts.headers.Authorization, "Bearer " + ref);
            assert.equal(opts.redirect, "error");
            return Response.json(payload);
        });
        const { body } = await call("provider/" + id);
        assert.match(body.value, /6\.50/);
        assert.ok(!JSON.stringify(body).includes(ref));
        stub.mock.restore();
    }
});
test("missing credentials do not trigger requests, MiniMax can fall back to its plan", async (t) => {
    const stub = t.mock.method(globalThis, "fetch", async (url) =>
        url.endsWith("/remains")
            ? Response.json({
                  model_remains: [
                      {
                          model_name: "test",
                          current_interval_usage_count: 3,
                          current_interval_total_count: 10,
                      },
                  ],
              })
            : new Response(null, { status: 403 })
    );
    data.set("credentials", { resolve: async () => null });
    assert.equal((await call("provider/stepfun")).body.error, "未配置密钥");
    assert.equal(stub.mock.callCount(), 0);
    data.set("credentials", { resolve: async () => ({ value: "fixture" }) });
    assert.equal((await call("provider/minimax-cn")).body.value, "3 / 10");
});
test("settings panel renders and only checks wallets after a click", async (t) => {
    const requested = [];
    const fake = async (path) => {
        requested.push(path);
        if (path.endsWith("/days")) return Response.json({ ok: true, days: [], summary: {} });
        if (path.includes("/recharge/")) return new Response(null, { status: 404 });
        return Response.json({ ok: true, value: "42.00" });
    };
    let entry;
    const sandbox = {
        window: { __ModuleLoader__: { load: (plugin) => (entry = plugin) } },
        console,
        AbortController,
        AbortSignal,
        fetch: fake,
        setTimeout,
        clearTimeout,
        setInterval,
        clearInterval,
    };
    runInNewContext(readFileSync(new URL("../lib/client.js", import.meta.url), "utf8"), sandbox);
    assert.equal(entry.id, name);
    const client = entry.factory(createRequire(import.meta.url));
    const views = new Map();
    client.apply({
        effect: (f) => f(),
        locale: { register() {} },
        slots: { inject: (_, f) => f(), register: (meta, view) => views.set(meta.name, view) },
    });
    assert.ok(views.has("conversation.session.header.actions"));
    let tree;
    await act(async () => {
        tree = renderer.create(
            React.createElement(views.get("settings.section"), { t: (key) => key, locale: "zh" })
        );
    });
    t.after(() => tree.unmount());
    const button = (label) =>
        tree.root.findAllByType("button").find((b) => b.children.includes(label));
    await act(async () => button("tab.providers").props.onClick());
    assert.equal(
        tree.root.findAllByType("a").filter((a) => a.props.href.startsWith("https://")).length,
        4
    );
    const count = () => requested.filter((x) => x.includes("/provider/")).length;
    assert.equal(count(), 0);
    await act(async () => button("向已配置的服务商查询余额").props.onClick());
    assert.equal(count(), 4);
    assert.ok(requested.every(path => path.startsWith("/api/dsh-usage-hub-5fffx/")));
    assert.equal(
        tree.root.findAllByType("b").filter((b) => b.children.includes("42.00")).length,
        4
    );
});
