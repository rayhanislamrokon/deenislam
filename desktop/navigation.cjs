const HOME_URL = 'deen://app/';

function getStartUrl() { return HOME_URL; }

function isInternal(target, startUrl) {
  try {
    const url = new URL(target);
    const base = new URL(startUrl);
    // Custom schemes have a null WHATWG origin. Compare their components instead.
    return url.protocol === base.protocol && url.hostname === base.hostname &&
      url.port === base.port && !url.username && !url.password;
  }
  catch { return false; }
}

function isExternal(target) {
  try { return ['https:', 'mailto:', 'tel:'].includes(new URL(target).protocol); }
  catch { return false; }
}

module.exports = { HOME_URL, getStartUrl, isInternal, isExternal };
