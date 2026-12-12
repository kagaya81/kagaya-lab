// Visitor counter for kagaya-lab.pages.dev
//   GET  /api/visits  -> { count }  (read only)
//   POST /api/visits  -> { count }  (adds one, used on a browser's first visit)
// The total is stored in the Workers KV namespace "kagaya-lab-visits" under the key "count".

export async function onRequest({ request, env }) {
  if (request.method !== "GET" && request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }
  let count = parseInt(await env.VISITS.get("count"), 10) || 0;
  if (request.method === "POST") {
    count += 1;
    await env.VISITS.put("count", String(count));
  }
  return Response.json({ count }, { headers: { "cache-control": "no-store" } });
}
