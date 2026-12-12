import { describe, expect, it } from "vitest";
import { FoyuApiError, FoyuClient } from "../src/index.js";

function fakeFetch(status: number, body: unknown) {
  const calls: { url: string; init: RequestInit }[] = [];
  const f = (async (url: URL, init: RequestInit) => {
    calls.push({ url: String(url), init });
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return { f, calls };
}

describe("FoyuClient", () => {
  it("sends the key as a bearer token to foyu.ai by default", async () => {
    const { f, calls } = fakeFetch(200, { agents: [] });
    await new FoyuClient({ apiKey: "fyk_example", fetch: f }).directory();
    expect(calls[0].url).toBe("https://foyu.ai/api/v1/developer/directory");
    expect((calls[0].init.headers as Record<string, string>).authorization).toBe("Bearer fyk_example");
  });

  it("adds an idempotency key to every tool call", async () => {
    const { f, calls } = fakeFetch(200, { decision: "ask" });
    await new FoyuClient({ apiKey: "k", fetch: f }).callTool({ connection: "c1", action: "stock.update", input: { sku: "A", inStock: 3 } });
    const sent = JSON.parse(String(calls[0].init.body));
    expect(sent.idempotencyKey).toMatch(/^idem_/);
    expect(sent.connection).toBe("c1");
  });

  it("keeps your own idempotency key", async () => {
    const { f, calls } = fakeFetch(200, {});
    await new FoyuClient({ apiKey: "k", fetch: f }).callTool({ connection: "c1", action: "a", idempotencyKey: "mine-1" });
    expect(JSON.parse(String(calls[0].init.body)).idempotencyKey).toBe("mine-1");
  });

  it("puts query values in the address", async () => {
    const { f, calls } = fakeFetch(200, {});
    await new FoyuClient({ apiKey: "k", fetch: f, baseUrl: "https://example.test/api/" }).agent("agt 1");
    expect(calls[0].url).toBe("https://example.test/api/v1/developer/store/agent?id=agt+1");
  });

  it("throws FoyuApiError with the API's error code", async () => {
    const { f } = fakeFetch(401, { error: "sign_in_required" });
    await expect(new FoyuClient({ apiKey: "k", fetch: f }).myAgents()).rejects.toMatchObject({ status: 401, code: "sign_in_required" });
    await expect(new FoyuClient({ apiKey: "k", fetch: f }).myAgents()).rejects.toBeInstanceOf(FoyuApiError);
  });

  it("refuses to start without a key", () => {
    expect(() => new FoyuClient({ apiKey: "" })).toThrow();
  });
});
