export async function POST(request: Request) {
  const api = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "");
  try {
    const raw = await request.text();
    if (raw.length > 4096) return Response.json({ message: "Event too large." }, { status: 413 });
    let event;
    try { event = JSON.parse(raw); } catch { return Response.json({ message: "Invalid event." }, { status: 400 }); }
    // Hosting-provider geolocation is optional; localhost has no geographic lookup.
    if (event.type === "page") {
      event.localDevelopment = process.env.NODE_ENV !== "production" && ["localhost", "127.0.0.1", "[::1]"].includes(new URL(request.url).hostname);
      event.country = request.headers.get("cf-ipcountry") || request.headers.get("x-vercel-ip-country") || "";
      event.region = request.headers.get("x-vercel-ip-country-region") || "";
      event.city = request.headers.get("x-vercel-ip-city") || "";
    }
    const payload = JSON.stringify(event);
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    const userAgent = request.headers.get("user-agent");
    if (userAgent) headers["User-Agent"] = userAgent;
    // Preserve the visitor address through the proxy for the API's existing country lookup.
    for (const name of ["cf-connecting-ip", "x-real-ip", "x-forwarded-for", "cf-ipcountry", "x-vercel-ip-country"]) {
      const value = request.headers.get(name);
      if (value) headers[name] = value;
    }
    const response = await fetch(api + "/api/web-insights/events", {
      method: "POST", headers, body: payload,
      signal: AbortSignal.timeout(8000),
    });
    return new Response(await response.text(), { status: response.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ message: "Telemetry temporarily unavailable." }, { status: 503 });
  }
}
