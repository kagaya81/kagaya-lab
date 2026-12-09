// Serves the site and keeps a visitor count.
//   GET  /api/visits  -> { count }  (read only)
//   POST /api/visits  -> { count }  (adds one, used on a browser's first visit)
// Everything else is served from the static files (index.html, images).

import { DurableObject } from "cloudflare:workers";

// One small storage object holds the running total.
export class Counter extends DurableObject {
  async hit(add) {
    let count = (await this.ctx.storage.get("count")) || 0;
    if (add) {
      count += 1;
      await this.ctx.storage.put("count", count);
    }
    return count;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/visits") {
      if (request.method !== "GET" && request.method !== "POST") {
        return new Response("Method not allowed", { status: 405 });
      }
      const counter = env.COUNTER.get(env.COUNTER.idFromName("site"));
      const count = await counter.hit(request.method === "POST");
      return Response.json({ count }, { headers: { "cache-control": "no-store" } });
    }

    return env.ASSETS.fetch(request);
  }
};
