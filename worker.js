// Serves the site and keeps a visitor count.
//   GET  /api/visits  -> { count }  (read only)
//   POST /api/visits  -> { count }  (adds one, used on a browser's first visit)
// On the workers.dev address, every other page forwards to kagaya-lab.pages.dev.
// Anywhere else, everything is served from the static files (index.html, images).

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

const MAIN_SITE = "https://kagaya-lab.pages.dev";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/visits") {
      if (request.method !== "GET" && request.method !== "POST") {
        return new Response("Method not allowed", { status: 405 });
      }
      const counter = env.COUNTER.get(env.COUNTER.idFromName("site"));
      const count = await counter.hit(request.method === "POST");
      // Allow the pages.dev copy of the site (or any other address) to read the count too.
      return Response.json({ count }, {
        headers: { "cache-control": "no-store", "access-control-allow-origin": "*" }
      });
    }

    // Visitors to the old workers.dev address are sent to the main site.
    if (url.hostname.endsWith(".workers.dev")) {
      return Response.redirect(MAIN_SITE + url.pathname + url.search, 301);
    }

    return env.ASSETS.fetch(request);
  }
};
