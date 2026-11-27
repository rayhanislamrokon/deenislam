const targets = ["mobile", "web", "desktop"];
function publicationFields(input) {
  if (!Array.isArray(input?.publicationTargets)) return {};
  const selected = targets.filter(target => input.publicationTargets.includes(target));
  return { publicationTargets: selected, published: selected.length > 0 };
}
function publicationTarget(req) {
  return req.get("x-deen-client") === "desktop" ? "desktop" : req.query.client === "mobile" ? "mobile" : "web";
}
function visibleOnPlatform(req) {
  return { $or: [{ publicationTargets: { $exists: false } }, { publicationTargets: { $in: [publicationTarget(req)] } }] };
}
function isPublishedOnPlatform(item, req) {
  return item?.published !== false && (!Array.isArray(item?.publicationTargets) || item.publicationTargets.includes(publicationTarget(req)));
}
module.exports = { publicationFields, visibleOnPlatform, isPublishedOnPlatform };
