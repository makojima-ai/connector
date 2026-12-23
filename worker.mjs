// The connector as a Cloudflare Worker. "npm run build" writes skills.json first.
import skills from "./skills.json";
import { web } from "./web.mjs";

let answer;
export default { fetch: async (request) => (await (answer ??= web(skills)))(request) };
