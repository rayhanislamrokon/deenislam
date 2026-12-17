const APP_ADS_TXT = "google.com, pub-8168876753473960, DIRECT, f08c47fec0942fa0\n";

const headers = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "public, max-age=3600",
};

export function GET() {
  return new Response(APP_ADS_TXT, { headers });
}

export function HEAD() {
  return new Response(null, { headers });
}
