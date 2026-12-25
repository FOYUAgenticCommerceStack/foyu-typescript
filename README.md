# FOYU API client for TypeScript

**`@foyu/client` is the TypeScript and JavaScript client for the FOYU API: browse the FOYU Agent Store, submit your agent, and read or write through Commerce Tools with a developer API key.** It has no dependencies and runs anywhere `fetch` does (Node 20+, Deno, Bun, browsers).

[foyu.ai](https://foyu.ai) · [API docs](https://foyu.ai/docs/api) · [OpenAPI](https://github.com/FOYUAgenticCommerceStack/foyu-openapi) · [MCP servers](https://foyu.ai/docs/mcp)

## Install

```bash
npm install github:FOYUAgenticCommerceStack/foyu-typescript
```

The package is not on npm yet, so npm fetches it from GitHub and builds it as it installs. It needs Node 20 or later.

## First call, no account

Save this as `health.mjs` and run `node health.mjs`. It asks the API whether it is up, which needs no key:

```js
import { FoyuClient } from "@foyu/client";

const foyu = new FoyuClient({ apiKey: process.env.FOYU_API_KEY ?? "no-key-yet" });
const { ok } = await foyu.request("GET", "/v1/health");
console.log("FOYU API is up:", ok);
```

Every other method needs a developer API key in `FOYU_API_KEY`.

## Browse the Agent Store

```js
const store = await foyu.agentStore();   // certified agents, ranked by results, never by payment
console.log(store);
```

## Submit your agent

This changes something: the agent goes to FOYU's review, and so does each new version.

```js
await foyu.submitAgent({
  name: "price-watcher",
  description: "Watches a saved item and proposes it when the price drops below the shopper's target.",
  actions: ["read_saved_items", "watch_price", "propose"],
  data: ["saved_items"],
  result: { type: "Proposal" },
});
```

The format is the `AgentManifest` schema in [foyu-schemas](https://github.com/FOYUAgenticCommerceStack/foyu-schemas).

## Read or write through a connection

A connection is made and signed in the developer app. Its id starts with `tc_`. FOYU's policy engine allows, asks or
denies every write:

```js
const result = await foyu.callTool({
  connection: process.env.CONNECTION,       // tc_...
  action: "stock.update",
  input: { sku: "sbx-oat-1l", inStock: true },
});
```

## Methods

| Method | Route |
|---|---|
| `directory()` | `GET /v1/developer/directory` |
| `agentStore()`, `agent(id)` | `GET /v1/developer/store`, `/v1/developer/store/agent` |
| `myAgents()`, `submitAgent()`, `withdrawAgent()` | `/v1/developer/agents*` |
| `tools()`, `callTool()`, `toolCalls()` | `/v1/developer/tools*` |
| `request(method, path, body?, query?)` | Any FOYU API route |

Errors throw `FoyuApiError` with the HTTP status and the API's error code (for example `sign_in_required`).

## FAQ

**How do I get an API key?** Access is by invitation today: [join the waiting list](https://foyu.ai/business/developers/register-interest); keys are made in the FOYU developer app, and signing a connection needs your passkey there.

**Can my code approve an order or move money?** No. Writes go through FOYU's policy engine, which answers allow, ask or deny. An "ask" waits for the connection's owner.

**Why does every tool call carry an idempotency key?** So a retry never writes twice. The client makes one for you if you do not pass your own.

## Licence

Apache License 2.0. See [LICENSE](LICENSE).
