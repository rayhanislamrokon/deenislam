function trafficAttribution(input) {
  let referrer = '';
  try { referrer = new URL(input.referrer).hostname.toLowerCase(); } catch {}
  const clean = value => String(value || '').replace(/[<>\r\n]/g, '').trim().slice(0, 120);
  const source = clean(input.source) || referrer || 'Direct';
  const medium = clean(input.medium).toLowerCase();
  const social = /(^|\.)(facebook|instagram|youtube|tiktok|twitter|linkedin|pinterest)\.com$|^t\.co$|^(social|facebook|instagram|youtube|tiktok|twitter|linkedin|pinterest)$/i;
  const search = /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|yahoo\.[a-z.]+|baidu\.com|yandex\.[a-z.]+)$|^(google|bing|duckduckgo|yahoo|baidu|yandex)$/i;
  let channel;
  if (/^(email|e-mail)$/.test(medium)) channel = 'Email';
  else if (/^(display|banner|cpm)$/.test(medium)) channel = 'Display';
  else if (/^(affiliate|affiliates)$/.test(medium)) channel = 'Affiliates';
  else if (/paid|^(cpc|ppc|cpv)$/.test(medium) || input.paidClick === true) channel = social.test(source) || /social/.test(medium) ? 'Paid social' : search.test(source) ? 'Paid search' : 'Paid other';
  else if (/social/.test(medium) || social.test(source) || /^(facebook|instagram|youtube|tiktok|twitter|linkedin|pinterest)$/i.test(source)) channel = 'Social';
  else if (medium === 'organic' || search.test(source)) channel = 'Organic search';
  else if (medium === 'referral' || referrer) channel = 'Referral';
  else if (!medium && /^(direct|\(direct\))$/i.test(source)) channel = 'Direct';
  else channel = 'Other campaigns';
  return { source, medium, referrer, channel, campaign: clean(input.campaign) };
}
module.exports = { trafficAttribution };
