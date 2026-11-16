function createWebGeolocation(resolvePublicIp, resolveCountry, fetcher = fetch) {
  const cache = new Map();
  const pending = new Map();
  return async function resolve(req) {
    const ip = resolvePublicIp(req);
    const remote = String(req.socket?.remoteAddress || '').replace(/^::ffff:/, '');
    const local = !ip && process.env.NODE_ENV !== 'production' && req.body?.localDevelopment && ['::1', '127.0.0.1'].includes(remote);
    if (!ip && !local) return resolveCountry(req);
    const key = ip || 'development-network';
    let location = cache.get(key);
    if (!location || location.expiresAt <= Date.now()) {
      let lookup = pending.get(key);
      if (!lookup) {
        lookup = (async () => {
          try {
            const response = await fetcher(`https://free.freeipapi.com/api/v1/json/${ip ? encodeURIComponent(ip) : ''}`, { signal: AbortSignal.timeout(3000) });
            if (!response.ok) throw Error('Lookup unavailable');
            const body = await response.json();
            const clean = value => typeof value === 'string' ? value.replace(/[<>\r\n]/g, '').trim().slice(0, 120) : '';
            const country = /^[A-Z]{2}$/.test(body.countryCode || '') ? body.countryCode : '';
            const result = { country, region: clean(body.regionName), city: clean(body.cityName), expiresAt: Date.now() + 3600000 };
            if (!country) throw Error('Invalid location');
            // Bound cache growth; public addresses are never saved to the event database.
            if (cache.size >= 5000) cache.delete(cache.keys().next().value);
            cache.set(key, result);
            return result;
          } catch {
            const empty = { country: '', region: '', city: '', expiresAt: Date.now() + 60000 };
            cache.set(key, empty);
            return empty;
          } finally { pending.delete(key); }
        })();
        pending.set(key, lookup);
      }
      location = await lookup;
    }
    req.insightLocation = { region: location.region, city: location.city };
    if (local && location.country) req.localNetworkCountry = true;
    return location.country || resolveCountry(req);
  };
}
module.exports = { createWebGeolocation };
