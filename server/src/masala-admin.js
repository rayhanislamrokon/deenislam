const { publicationFields, visibleOnPlatform } = require("./publication-targets");
const express = require('express');
const jwt = require('jsonwebtoken');
const { ObjectId } = require('mongodb');
const { createBookCoverUpload, cleanupReplacedImages } = require('./s3-books');

function createMasalaRouter(getCollection, adminKey, secret) {
  const router = express.Router();
  const auth = (req, res, next) => {
    if (adminKey && req.get('x-admin-key') === adminKey) return next();
    try {
      const user = jwt.verify((req.get('authorization') || '').replace(/^Bearer\s+/i, ''), secret);
      if (!['admin', 'super_admin'].includes(user.role) && !user.permissions?.some(p => ['*', 'masala.manage'].includes(p))) throw Error();
      next();
    } catch { res.status(401).json({ message: 'Masala management access is required.' }); }
  };
  router.get(['/api/masala', '/api/admin/masala'], (req, res, next) => req.path.includes('/admin/') ? auth(req, res, next) : next(), async (req, res) => {
    try {
      const admin = req.path.includes('/admin/');
      const docs = await getCollection().find(admin ? {} : { published: true, ...visibleOnPlatform(req) }).sort({ order: 1, title: 1 }).toArray();
      res.set('Cache-Control', 'no-store').json({ data: docs.map(doc => ({ ...doc, id: String(doc._id) })) });
    } catch { res.status(500).json({ message: 'Unable to load Masala.' }); }
  });
  const save = async (req, res, contentOnly = false) => {
    try {
      const body = req.body;
      const categoryOnly = !contentOnly && body.saveScope === 'category';
      if ((!contentOnly && !body.title?.trim()) || (!categoryOnly && !Array.isArray(body.topics))) {
        return res.status(400).json({ message: contentOnly ? 'Topics are required.' : 'Category title and topics are required.' });
      }
      const ids = new Set();
      const text = value => String(value || '').trim();
      const topics = categoryOnly ? undefined : body.topics.map(topic => {
        if (!text(topic.title) || !Array.isArray(topic.parts)) throw Error('Each topic needs a title and parts.');
        return { id: text(topic.id) || new ObjectId().toString(), title: text(topic.title), parts: topic.parts.map(part => {
          const pages = Array.isArray(part.pages) ? part.pages.map((page, index) => ({ number: index + 1, markdown: text(page.markdown || page.text), text: text(page.markdown || page.text) })) : [];
          const content = pages.length ? pages.map(page => page.markdown).join('\n\n') : text(part.content);
          const hasAnswer = value => Boolean(value.replace(/<[^>]*>|&nbsp;|&#160;/gi, '').trim()) ||
            /<img\b[^>]*\bsrc\s*=\s*["'](?:https?:\/\/|\/api\/media\/)[^"']+["']/i.test(value);
          const title = text(part.title);
          if (!title) throw Error('Enter a question for each part.');
          if (pages.length ? !pages.some(page => hasAnswer(page.markdown)) : !hasAnswer(content)) {
            throw Error(`Add an answer to “${title}”.`);
          }
          const id = text(part.id) || new ObjectId().toString();
          if (ids.has(id)) throw Error('Part IDs must be unique.');
          ids.add(id);
          return { id, title, description: text(part.description).slice(0, 500), content, reference: text(part.reference), pages };
        }) };
      });
      const now = new Date();
      const doc = contentOnly ? { topics, updatedAt: now } : {
        title: text(body.title), description: text(body.description), language: text(body.language) || 'bn',
        published: body.published === true, ...publicationFields(body), order: Number(body.order) || 0, updatedAt: now,
        ...(categoryOnly ? {} : { topics }),
      };
      if (!contentOnly) {
      const categoryKeys = ['Prayer', 'Fasting', 'Zakat', 'Hajj & Umrah', 'Marriage & Family', 'Halal & Haram'];
      if (body.categoryKey && body.categoryKey !== 'custom' && !categoryKeys.includes(body.categoryKey)) throw Error('Select a valid website category.');
      doc.categoryKey = text(body.categoryKey) || (categoryKeys.includes(doc.title) ? doc.title : '');
      const icons = ['BookOpen','Landmark','MoonStar','HandHeart','Building2','HeartHandshake','Scale'];
      if (body.icon && !icons.includes(body.icon)) throw Error('Select a valid icon.');
      doc.icon = text(body.icon);
      doc.hidden = body.hidden === true;
      const customIcon = text(body.customIcon);
      if (customIcon.length > 2000 || (customIcon && !/^https:\/\/[^\s]+$/i.test(customIcon) && !/^http:\/\/[^\s]+\/api\/media\//i.test(customIcon) && (!/\p{Extended_Pictographic}/u.test(customIcon) || customIcon.length > 32 || /[<>]/.test(customIcon)))) throw Error('Paste an emoji or a valid HTTPS image URL for the custom icon.');
      doc.customIcon = customIcon;
      }
      // Category appearance can be published before its first part is added.
      let id = req.params.id;
      let cleanup = '', data;
      if (req.params.id) {
        if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'Invalid category ID.' });
        const previous = await getCollection().findOneAndUpdate(
          { _id: new ObjectId(req.params.id) }, { $set: doc }, { returnDocument: 'before' },
        );
        if (!previous) return res.status(404).json({ message: 'Category not found.' });
        data = { ...previous, ...doc };
        cleanup = await cleanupReplacedImages(previous, data);
      } else {
        data = { topics: [], ...doc, createdAt: now };
        const result = await getCollection().insertOne(data);
        id = String(result.insertedId);
      }
      if (contentOnly) data = { title: data.title, language: data.language, topics: data.topics, updatedAt: data.updatedAt };
      res.json({ message: (contentOnly ? 'Masala content saved.' : 'Masala category saved.') + cleanup, data: { ...data, id } });
    } catch (error) { res.status(400).json({ message: error.message || 'Unable to save Masala.' }); }
  };
  router.post('/api/admin/masala', auth, (req, res) => save(req, res));
  router.post('/api/admin/masala/icon-upload', auth, async (req, res) => {
    try { res.json({ data: await createBookCoverUpload({ fileName: String(req.body.fileName || '').slice(0,180), contentType: String(req.body.contentType || '').slice(0,80) }) }); }
    catch (error) { res.status(400).json({ message: error.message || 'Unable to prepare icon upload.' }); }
  });
  router.put('/api/admin/masala/:id', auth, (req, res) => save(req, res));
  router.get('/api/admin/masala/:id/content', auth, async (req, res) => {
    try {
      if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'Invalid category ID.' });
      const category = await getCollection().findOne({ _id: new ObjectId(req.params.id) });
      if (!category) return res.status(404).json({ message: 'Category not found.' });
      res.set('Cache-Control', 'no-store').json({ data: { id: req.params.id, title: category.title, language: category.language, topics: category.topics || [] } });
    } catch { res.status(500).json({ message: 'Unable to load category content.' }); }
  });
  router.put('/api/admin/masala/:id/content', auth, (req, res) => save(req, res, true));
  router.delete('/api/admin/masala/:id', auth, async (req, res) => {
    try {
      if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ message: 'Invalid ID.' });
      const result = await getCollection().deleteOne({ _id: new ObjectId(req.params.id) });
      res.status(result.deletedCount ? 200 : 404).json({ message: result.deletedCount ? 'Category deleted.' : 'Category not found.' });
    } catch { res.status(500).json({ message: 'Unable to delete category.' }); }
  });
  return router;
}
module.exports = { createMasalaRouter };
