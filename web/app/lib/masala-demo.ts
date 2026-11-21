import { masalaParts, type MasalaCategory } from './masala-data';

export function withMasalaDemo(categories: MasalaCategory[], enabled: boolean) {
  if (!enabled) return categories;
  return categories.map(category => {
    if (masalaParts(category).length) return category;
    const bn = category.language === 'bn';
    return { ...category, topics: [{
      id: 'demo-topic', title: bn ? 'ডেমো প্রিভিউ' : 'Demo preview', parts: [{
        id: 'demo-part', title: bn ? `${category.title} — ডেমো পার্ট ১` : `${category.title} — Demo part 1`,
        pages: [
          { number: 1, markdown: bn
            ? `<h2>${category.title}: পাঠের প্রিভিউ</h2><p><strong>ডেমো কনটেন্ট — এটি ধর্মীয় প্রশ্নের উত্তর বা ফতোয়া নয়।</strong></p><p>এই নমুনাটি দিয়ে পার্টের শিরোনাম, পাঠের বিন্যাস এবং পৃষ্ঠা পরিবর্তনের ডিজাইন দেখতে পারবেন।</p><h3>এই পার্টে যা থাকবে</h3><ul><li>বিষয়ের পরিচিতি ও প্রশ্ন</li><li>সম্পাদিত উত্তর ও ব্যাখ্যা</li><li>যাচাইকৃত সূত্র ও প্রয়োজনীয় নোট</li></ul><p>নিচের “পরের পৃষ্ঠা” বোতাম দিয়ে দ্বিতীয় পৃষ্ঠা দেখুন।</p>`
            : `<h2>${category.title}: a reading preview</h2><p><strong>Demo content — not a religious answer or ruling.</strong></p><p>Use this sample to explore the part heading, reading layout and page navigation.</p><h3>Inside a published part</h3><ul><li>An introduction and a clear question</li><li>An edited answer with explanations</li><li>Verified references and useful notes</li></ul><p>Select “Next page” below to preview the second page.</p>` },
          { number: 2, markdown: bn
            ? '<h2>দ্বিতীয় পৃষ্ঠার প্রিভিউ</h2><p>দীর্ঘ কনটেন্ট এভাবে একাধিক পৃষ্ঠায় পড়া যাবে। আগের পৃষ্ঠায় ফিরে যেতে নিচের বোতাম ব্যবহার করুন।</p><blockquote>এটি শুধু ডিজাইন দেখার নমুনা। আসল প্রকাশিত কনটেন্ট এলে সেটিই এখানে দেখানো হবে।</blockquote>'
            : '<h2>A little more room to read</h2><p>Longer parts can be read across multiple pages. Use the controls below to return to the first page.</p><blockquote>This is a layout sample. Real published content takes its place automatically.</blockquote>' },
        ],
      }],
    }] };
  });
}
