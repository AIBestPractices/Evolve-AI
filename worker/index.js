// Evolve AI coach: Cloudflare Worker entry point.
// The logic lives in chat.js. The Workers runtime treats every export of this module as an entry
// point, so it exports only the default handler and the UsageCounter Durable Object class.
import { handleRequest } from './chat.js';

export { UsageCounter } from './usage.js';

export default {
  fetch(request, env, ctx) {
    return handleRequest(request, env, { waitUntil: (p) => ctx.waitUntil(p) });
  },
};
