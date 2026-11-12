const { MongoClient } = require('mongodb');
require('dotenv').config();

async function run() {
  const client = new MongoClient(process.env.MONGODB_URI);
  try {
    await client.connect();
    const collection = client.db(process.env.MONGODB_DB || 'deenislam').collection('masala');
    for (const language of ['bn', 'en']) {
      const bn = language === 'bn';
      const pages = [
        { number: 1, text: bn ? 'অজু সম্পর্কে কুরআনের নির্দেশ\n\nসূরা আল-মায়িদা ৫:৬-এ নামাজের জন্য পবিত্রতা অর্জনের সময় মুখমণ্ডল, কনুইসহ হাত ও টাখনুসহ পা ধোয়া এবং মাথা মাসেহ করার নির্দেশ রয়েছে।' : 'The Quranic instruction for wudu\n\nAl-Ma’idah 5:6 describes washing the face, arms through the elbows and feet through the ankles, and wiping the head when purification for prayer is required.' },
        { number: 2, text: bn ? 'দলিল পড়ুন ও বুঝুন\n\nসূরা আল-মায়িদা ৫:৬-এর অনুবাদ ও তাফসির পড়ুন। এটি মাসআলা লাইব্রেরির একটি শিক্ষামূলক ডেমো; ব্যক্তিগত অবস্থার বিস্তারিত বিধান জানতে যোগ্য আলেমের কাছে জিজ্ঞেস করুন।\n\nদলিল: https://quran.com/5/6' : 'Read the reference\n\nRead the translation and tafsir of Al-Ma’idah 5:6. This is an educational library demo; ask a qualified scholar about rulings specific to your circumstances.\n\nReference: https://quran.com/5/6' },
      ].map(page => ({ ...page, markdown: page.text }));
      const doc = { demoKey: `purification-demo-${language}`, title: bn ? 'পবিত্রতা' : 'Purification', description: bn ? 'ডেমো সংগ্রহ • অজু ও পবিত্রতার প্রাথমিক আলোচনা' : 'Demo collection • An introduction to wudu and purification', language, published: true, order: 0, topics: [{ id: `demo-wudu-${language}`, title: bn ? 'অজুর প্রাথমিক নির্দেশনা' : 'Introduction to wudu', parts: [{ id: `demo-wudu-part-${language}`, title: bn ? 'অজুর নির্দেশ ও দলিল' : 'Wudu: guidance and reference', content: pages.map(p => p.text).join('\n\n'), reference: 'Al-Ma’idah 5:6 · https://quran.com/5/6', pages }] }], createdAt: new Date(), updatedAt: new Date() };
      await collection.updateOne({ demoKey: doc.demoKey }, { $setOnInsert: doc }, { upsert: true });
    }
    console.log('Masala demo ready: Bengali and English categories, topics, parts and pages.');
  } finally { await client.close(); }
}
run().catch(error => { console.error(error.message); process.exitCode = 1; });
