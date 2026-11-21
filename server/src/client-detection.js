const Bowser = require('bowser');
function canonicalBrowser(value) {
  const name = String(value || 'Unknown').trim();
  return /^(?:microsoft\s+)?edge(?:\s+chromium)?$/i.test(name) ? 'Microsoft Edge' : name;
}

function detectClient(userAgent, hints = {}) {
  const ua = String(userAgent || '').slice(0, 2048);
  const parsed = Bowser.parse(ua);
  const brands = Array.isArray(hints.brands) ? hints.brands.slice(0, 12).map(b => String(b?.brand || '')) : [];
  let browser = parsed.browser?.name || 'Unknown';
  let os = parsed.os?.name || 'Unknown';
  let device = ({ mobile: 'Mobile', tablet: 'Tablet', desktop: 'Desktop', tv: 'TV' })[parsed.platform?.type] || 'Unknown';
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && Number(hints.maxTouchPoints) > 1);
  const specialBrowsers = [
    [/FBAN|FBAV/i, 'Facebook in-app'], [/Instagram/i, 'Instagram in-app'], [/MicroMessenger/i, 'WeChat'], [/TikTok|musical_ly|BytedanceWebview/i, 'TikTok in-app'],
    [/SamsungBrowser\//i, 'Samsung Internet'], [/UCBrowser\//i, 'UC Browser'], [/YaBrowser\//i, 'Yandex Browser'], [/Vivaldi\//i, 'Vivaldi'], [/DuckDuckGo\//i, 'DuckDuckGo'],
    [/Edg(?:A|iOS)?\//i, 'Microsoft Edge'], [/OPR\/|OPiOS\/|Opera Mini|Opera Mobi/i, 'Opera'], [/FxiOS\//i, 'Firefox'], [/CriOS\//i, 'Chrome'],
    [/; wv\)|\bwv\b/i, 'Android WebView'],
  ];
  const special = specialBrowsers.find(([pattern]) => pattern.test(ua));
  if (special) browser = special[1];
  // Brands distinguish browsers that intentionally share Chrome's UA string.
  if (!special) {
    const branded = ['Brave', 'Microsoft Edge', 'Opera', 'Vivaldi', 'DuckDuckGo', 'Samsung Internet', 'Google Chrome'].find(name => brands.includes(name));
    if (branded) browser = branded === 'Google Chrome' ? 'Chrome' : branded;
  }
  if (ios) os = 'iOS';
  else if (typeof hints.platform === 'string') {
    const platforms = { Windows: 'Windows', macOS: 'macOS', Android: 'Android', Linux: 'Linux', 'Chrome OS': 'Chrome OS' };
    os = platforms[hints.platform] || os;
  }
  if (os === 'Mac OS') os = 'macOS';
  if (/CrOS/.test(ua)) os = 'Chrome OS';
  if (/SMART-TV|SmartTV|HbbTV|NetCast|Viera|GoogleTV|AppleTV|Roku|AFT[A-Z0-9]|Tizen.+TV|Web0S|webOS.+TV/i.test(ua)) device = 'TV';
  else if (/PlayStation|Xbox|Nintendo/i.test(ua)) device = 'Console';
  else if (/Watch|Wear OS|Glass/i.test(ua)) device = 'Wearable';
  else if (/iPad|Tablet|PlayBook|Kindle|Silk\//i.test(ua) || (/Macintosh/.test(ua) && Number(hints.maxTouchPoints) > 1) || (/Android/.test(ua) && !/Mobile/i.test(ua))) device = 'Tablet';
  else if (ios || hints.mobile === true || /Mobi|iPhone|iPod|Windows Phone|BlackBerry|BB10|KaiOS/i.test(ua)) device = 'Mobile';
  else if (device === 'Unknown' && /Windows NT|Macintosh|X11|CrOS|Linux/i.test(ua)) device = 'Desktop';
  return { browser: canonicalBrowser(browser), os, device };
}
module.exports = { detectClient, canonicalBrowser };
