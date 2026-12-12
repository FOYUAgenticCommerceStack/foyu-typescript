// List the FOYU Agent Store with a developer API key: FOYU_API_KEY=fyk_... node examples/agent-store.mjs
import { FoyuClient } from "@foyu/client";

const foyu = new FoyuClient({ apiKey: process.env.FOYU_API_KEY });
console.log(JSON.stringify(await foyu.agentStore(), null, 2));
