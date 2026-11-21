const { createHash } = require('node:crypto');
const { canonicalBrowser } = require('./client-detection');
const localDay = value => new Date(new Date(value).getTime() + 21600000).toISOString().slice(0, 10);
const average = values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
const number = value => Math.max(0, Number(value) || 0);

function filterOverviewRows(rows, filters = {}) {
  if(filters.browser) {
    filters={...filters,browser:canonicalBrowser(filters.browser)};
    rows=rows.map(row => row.type==='page' ? {...row,browser:canonicalBrowser(row.browser)} : row);
  }
  if (!['country','device','browser','channel'].some(key => filters[key])) return rows;
  const profiles = new Map();
  for (const row of rows.filter(row => row.type === 'page')) {
    const profile = profiles.get(row.sessionId) || {};
    for (const key of ['country', 'device', 'browser', 'channel']) if ((!profile[key] || profile[key] === 'Unknown') && row[key]) profile[key] = row[key];
    profiles.set(row.sessionId, profile);
  }
  const matches = new Set([...profiles].filter(([, profile]) => ['country', 'device', 'browser', 'channel'].every(key => !filters[key] || String(profile[key] || '').toLowerCase() === String(filters[key]).toLowerCase())).map(([id]) => id));
  return rows.filter(row => matches.has(row.sessionId));
}

function overviewReport(rows, days = 7, now = Date.now()) {
  const sessions = new Map();
  for (const row of rows) {
    if (!sessions.has(row.sessionId)) sessions.set(row.sessionId, { id: row.sessionId, pages: [], engagement: [], events: [] });
    const session = sessions.get(row.sessionId);
    session.events.push(row);
    if (row.type === 'page') session.pages.push(row);
    if (row.type === 'engagement') session.engagement.push(row);
  }
  const list = [...sessions.values()].filter(s => s.pages.length).map(s => {
    s.pages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const first = s.pages[0];
    const lastTime = Math.max(...s.events.map(row => new Date(row.updatedAt || row.createdAt).getTime()));
    return { ...s, first, lastTime, visitor: first.visitorId || s.id,
      activeSeconds: s.engagement.length ? s.engagement.reduce((sum, row) => sum + number(row.activeSeconds), 0) : null,
      duration: Math.max(0, (lastTime - new Date(first.createdAt).getTime()) / 1000),
    };
  });
  const visitors = new Map();
  for (const session of list) {
    const previous = visitors.get(session.visitor) || { id: createHash('sha256').update(session.visitor).digest('hex').slice(0, 12), sessions: 0, pages: 0, country: session.first.country || 'Unknown', device: session.first.device || 'Unknown', lastSeen: 0 };
    previous.sessions++; previous.pages += session.pages.length; previous.lastSeen = Math.max(previous.lastSeen, session.lastTime);
    visitors.set(session.visitor, previous);
  }
  const measured = list.flatMap(s => s.engagement);
  const daily = Array.from({ length: days }, (_, index) => ({ date: localDay(now - (days - 1 - index) * 86400000), webVisits: 0, search: 0, direct: 0, other: 0, total: 0 }));
  for (const session of list) {
    const day = daily.find(day => day.date === localDay(session.first.createdAt));
    if (!day) continue;
    day.webVisits++; day.total++;
    if (session.first.channel === 'Organic search') day.search++;
    else if (!session.first.channel || session.first.channel === 'Direct') day.direct++;
    else day.other++;
  }
  const active = list.filter(s => s.lastTime >= now - 60000 && !s.events.some(row => row.type === 'exit' && new Date(row.updatedAt || row.createdAt).getTime() >= s.lastTime));
  const insight = field => {
    const supported = list.filter(s => s.engagement.some(row => Number.isFinite(row[field])));
    if(!supported.length)return null;
    const affected = supported.filter(s => s.engagement.some(row => number(row[field]) > 0));
    const paths = new Map();
    for(const session of affected) for(const row of session.engagement.filter(row => number(row[field]) > 0)) {
      const page = paths.get(row.path) || { path: row.path, occurrences: 0, sessions: new Set() };
      page.occurrences += number(row[field]); page.sessions.add(session.id); paths.set(row.path,page);
    }
    return { count: affected.length, measuredSessions: supported.length,
      occurrences: supported.reduce((sum,s) => sum+s.engagement.reduce((total,row) => total+number(row[field]),0),0),
      pages: [...paths.values()].map(page => ({path:page.path,occurrences:page.occurrences,sessions:page.sessions.size})).sort((a,b) => b.occurrences-a.occurrences),
    };
  };
  const sourceMedium = new Map();
  for (const session of list) {
    const label = `${session.first.source || 'Direct'} / ${session.first.medium || '(none)'}`;
    sourceMedium.set(label, (sourceMedium.get(label) || 0) + 1);
  }
  return {
    sessions: list.length, uniqueUsers: visitors.size, pageviews: list.reduce((sum, s) => sum + s.pages.length, 0),
    liveUsers: new Set(active.map(s => s.visitor)).size,
    pagesPerSession: list.length ? list.reduce((sum, s) => sum + s.pages.length, 0) / list.length : 0,
    scrollDepth: average(measured.map(row => number(row.maxScroll))), activeTime: average(list.filter(s => s.activeSeconds !== null).map(s => s.activeSeconds)), duration: average(list.map(s => s.duration)),
    newSessions: list.filter(s => s.first.isNewVisitor === true).length, returningSessions: list.filter(s => s.first.isNewVisitor === false).length,
    unidentifiedSessions: list.filter(s => typeof s.first.isNewVisitor !== 'boolean').length,
    users: [...visitors.values()].sort((a, b) => b.sessions - a.sessions || b.lastSeen - a.lastSeen),
    intent: { engaged: list.filter(s => (s.activeSeconds || 0) >= 30 || s.pages.length >= 2).length, singlePage: list.filter(s => s.pages.length === 1).length },
    insights: { rageClicks: insight('rageClicks'), quickBacks: insight('quickBacks'), deadClicks: insight('deadClicks'), excessiveScrolling: insight('excessiveScrolling') },
    daily, sourceMedium: [...sourceMedium].map(([label,count]) => ({label,count})).sort((a,b) => b.count-a.count), measuredPages: measured.length, legacyIdentity: list.some(s => !s.first.visitorId),
  };
}
module.exports = { overviewReport, filterOverviewRows, localDay };
