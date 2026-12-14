const MAX_CONTENT_LENGTH = 2_000_000;

function hasBookText(content) {
  return content.replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/gi, " ").trim().length >= 20;
}

function libraryBookContent(book) {
  const content = typeof book.content === "string" ? book.content.trim().slice(0, MAX_CONTENT_LENGTH) : "";
  if (hasBookText(content)) return content;
  if (!Array.isArray(book.pages)) return content;

  const blocks = [];
  let length = 0;
  for (const part of book.pages) {
    const pages = Array.isArray(part?.pages) && part.pages.length ? part.pages : [part];
    for (const page of pages) {
      const markdown = typeof page?.markdown === "string" ? page.markdown.trim() : "";
      const text = markdown.replace(/<[^>]*>/g, "").trim()
        ? markdown
        : typeof page?.text === "string" ? page.text.trim() : "";
      if (!text) continue;
      const block = text.slice(0, MAX_CONTENT_LENGTH - length);
      blocks.push(block);
      length += block.length + 2;
      if (length >= MAX_CONTENT_LENGTH) return blocks.join("\n\n").slice(0, MAX_CONTENT_LENGTH);
    }
  }
  return blocks.join("\n\n") || content;
}

module.exports = { hasBookText, libraryBookContent };
