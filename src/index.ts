// FOYU API client for TypeScript and JavaScript. Works in Node 18+, Deno, Bun and browsers (uses fetch).
// Typed helpers cover the routes a developer API key can call; request() reaches any other FOYU API route.

export interface FoyuClientOptions {
  /** A developer API key (made in the FOYU developer app) or a signed-in session token. */
  apiKey: string;
  /** Defaults to https://foyu.ai/api */
  baseUrl?: string;
  fetch?: typeof fetch;
}

export class FoyuApiError extends Error {
  constructor(readonly status: number, readonly code: string | undefined, readonly body: unknown) {
    super(`FOYU API ${status}${code ? ` ${code}` : ""}`);
    this.name = "FoyuApiError";
  }
}

export interface ToolCall {
  /** The id of a Commerce Tools connection you signed in the developer app. */
  connection: string;
  action: string;
  input?: Record<string, unknown>;
  /** Your own key: the same key never writes twice. One is made for you when left out. */
  idempotencyKey?: string;
}

export class FoyuClient {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(private readonly options: FoyuClientOptions) {
    if (!options.apiKey) throw new Error("FoyuClient needs an apiKey");
    this.baseUrl = (options.baseUrl ?? "https://foyu.ai/api").replace(/\/$/, "");
    this.fetchImpl = options.fetch ?? globalThis.fetch.bind(globalThis);
  }

  /** Calls any FOYU API route, for example request("GET", "/v1/developer/directory"). */
  async request<T = unknown>(method: "GET" | "POST", path: string, body?: unknown, query?: Record<string, string>): Promise<T> {
    const url = new URL(this.baseUrl + path);
    for (const [k, v] of Object.entries(query ?? {})) url.searchParams.set(k, v);
    const res = await this.fetchImpl(url, {
      method,
      headers: { authorization: `Bearer ${this.options.apiKey}`, accept: "application/json", ...(body === undefined ? {} : { "content-type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    const data = text ? safeJson(text) : undefined;
    if (!res.ok) throw new FoyuApiError(res.status, (data as { error?: string } | undefined)?.error, data);
    return data as T;
  }

  /** Agents FOYU has reviewed and listed. */
  directory() { return this.request("GET", "/v1/developer/directory"); }
  /** The FOYU Agent Store: certified agents ranked by results only, never by payment. */
  agentStore() { return this.request("GET", "/v1/developer/store"); }
  /** One listed agent with its signed safety report. */
  agent(id: string) { return this.request("GET", "/v1/developer/store/agent", undefined, { id }); }
  /** Your submitted agents, their versions and review status. */
  myAgents() { return this.request("GET", "/v1/developer/agents"); }
  /** Submit an agent manifest; each new version goes back to review. */
  submitAgent(manifest: Record<string, unknown>) { return this.request("POST", "/v1/developer/agents/submit", { manifest }); }
  /** Withdraw one of your agents from review or from the directory. */
  withdrawAgent(id: string) { return this.request("POST", "/v1/developer/agents/withdraw", { id }); }
  /** Commerce Tools: the tools, your signed connections and whether the policy engine is connected. */
  tools() { return this.request("GET", "/v1/developer/tools"); }
  /** Read or write through a connection. FOYU's policy engine decides every write: allow, ask or deny. */
  callTool(call: ToolCall) {
    return this.request("POST", "/v1/developer/tools/call", { ...call, idempotencyKey: call.idempotencyKey ?? randomKey() });
  }
  /** Your recent Commerce Tools calls, newest first; optionally for one connection or since a time. */
  toolCalls(filter?: { connection?: string; since?: string }) {
    return filter ? this.request("POST", "/v1/developer/tools/calls", filter) : this.request("GET", "/v1/developer/tools/calls");
  }
}

function safeJson(text: string): unknown {
  try { return JSON.parse(text); } catch { return text; }
}

function randomKey(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return `idem_${c.randomUUID()}`;
  return `idem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}
