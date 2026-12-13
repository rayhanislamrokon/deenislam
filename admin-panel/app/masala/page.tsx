"use client";
import ImageUploadField from "../components/ImageUploadField";
import PublicationTargets, { type PublicationTarget } from "../components/PublicationTargets";
import { SectionDraftControls, useSectionDraft } from "../components/SectionDraftControls";
import { adminConfirm } from "../components/adminDialog";
import { useEffect, useState, type FormEvent } from 'react';
import StandaloneAdminNav from '../components/StandaloneAdminNav';
import BookPageBuilder from '../books/BookPageBuilder';
import { commitRichTextUploads } from '../islamic-lifestyle/RichTextEditor';
import { HOME_LANGUAGES } from '../../../web/app/data/homeLanguages';
import { DeenIcon } from '../../../web/app/components/DeenIcon';
import { uploadManagedImage } from '../lib/imageUpload';
const ICON_CHOICES = [
  { value: 'BookOpen', label: 'Book', preview: 'Quran' },
  { value: 'Landmark', label: 'Prayer', preview: 'Islamic History' },
  { value: 'MoonStar', label: 'Fasting', preview: 'Ramadan' },
  { value: 'HandHeart', label: 'Charity', preview: 'Masala' },
  { value: 'Building2', label: 'Mosque', preview: 'Nearby Mosques' },
  { value: 'HeartHandshake', label: 'Family', preview: 'Community' },
  { value: 'Scale', label: 'Rulings', preview: 'Knowledge' },
];
const LANGUAGES = HOME_LANGUAGES.filter(item => !['iw', 'jw'].includes(item.code));
const MASALA_CATEGORIES = ['Prayer', 'Fasting', 'Zakat', 'Hajj & Umrah', 'Marriage & Family', 'Halal & Haram'];
type Part = { id: string; title: string; description?: string; content: string; reference: string; pages?: { number: number; markdown?: string; text?: string }[] };
type Topic = { id: string; title: string; parts: Part[] };
type Category = { id?: string; hidden?: boolean; categoryKey?: string; icon?: string; customIcon?: string; title: string; description: string; language: string; order: number; published: boolean; topics: Topic[] };
const empty = (): Category => ({ title: '', description: '', language: 'bn', order: 0, published: false, topics: [{ id: 'new-topic', title: 'Parts', parts: [] }] });
const defaultCategory = (key: string, language: string): Category => ({ ...empty(), language, title: key, categoryKey: key, published: true });
const API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:6002').replace(/\/$/, '');
export default function MasalaAdmin({ inline = false }: { inline?: boolean }) {
  const [embedded, setEmbedded] = useState(inline);
  useEffect(() => {
    if (inline) return;
    if (window.self === window.top) {
      window.location.replace('/?view=masala');
      return;
    }
    setEmbedded(true);
  }, [inline]);
  const [items, setItems] = useState<Category[]>([]), [form, setForm] = useState<Category>(empty), [message, setMessage] = useState(''), [busy, setBusy] = useState(false), [filter, setFilter] = useState('');
 const sectionDraft = useSectionDraft(form, setForm, "masala");

  const [languageOpen, setLanguageOpen] = useState(false), [languageSearch, setLanguageSearch] = useState(''), [libraryLanguage, setLibraryLanguage] = useState('');
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [categorySettingsOpen, setCategorySettingsOpen] = useState(false);
  const [contentLanguage, setContentLanguage] = useState('');
  const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('deenislam_admin_token') || ''}` });
  async function request(path: string, options: RequestInit = {}) {
    const r = await fetch(`${API}/api/admin/masala${path}`, { ...options, headers: headers() });
    if (!(r.headers.get('content-type') || '').includes('application/json')) throw Error('Masala API is unavailable. Restart the backend and try again.');
    const j = await r.json(); if (!r.ok) throw Error(j.message || 'Unable to complete request.'); return j;
  }
  async function load() { try { setItems((await request('')).data); } catch(e) { setMessage(e instanceof Error ? e.message : 'Unable to load'); } }
  useEffect(() => { void load(); }, []);
  async function deleteCategory(item: Category) {
    if (!item.id || !await adminConfirm('Delete "' + item.title + '" and all its parts and content?')) return;
    setBusy(true);
    try {
      await request('/' + item.id, { method: 'DELETE' });
      if (form.id === item.id) setForm(empty());
      setItems(previous => previous.filter(category => category.id !== item.id));
      setMessage('Category deleted successfully');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to delete category'); }
    finally { setBusy(false); }
  }
  const editTopics = (fn: (topics: Topic[]) => void) => { const topics = structuredClone(form.topics); fn(topics); (sectionDraft.markChanged(), setForm({ ...form, topics })); };
  const defaultLanguage = contentLanguage || form.language;
  const contentCategories = [
    ...items.filter(item => item.id && !item.hidden && (!contentLanguage || item.language === contentLanguage)),
    ...MASALA_CATEGORIES.filter(key => !items.some(item => item.language === defaultLanguage && (item.categoryKey === key || item.title === key)))
      .map(key => defaultCategory(key, defaultLanguage)),
  ];
  const categoryValue = (item: Category) => item.id || `default:${item.language}:${item.categoryKey}`;
  const selectedContentCategory = contentCategories.find(item => categoryValue(item) === categoryValue(form));

  async function selectContentCategory(id: string) {
    const selected = contentCategories.find(item => categoryValue(item) === id);
    if ((id && !selected) || id === (selectedContentCategory ? categoryValue(selectedContentCategory) : '')) return;
    const saved = items.find(item => item.id === form.id);
    const hasChanges = saved
      ? JSON.stringify(saved) !== JSON.stringify(form)
      : Boolean(form.title || form.description || form.topics.some(topic => topic.parts.length));
    if (hasChanges && !await adminConfirm('Switch categories and leave the current unsaved changes?')) return;
    const next = selected ? structuredClone(selected) : empty();
    if (!next.topics?.length) next.topics = empty().topics;
    setForm(next);
    setCategorySettingsOpen(false);
    setMessage('');
  }

  async function save(event: FormEvent<HTMLFormElement>, categoryOnly = false) {
    event.preventDefault();
    if (busy || uploadingIcon) return;
    if (!form.title.trim()) {
      setCategorySettingsOpen(true);
      setMessage('Enter the category title before saving.');
      return;
    }
    setBusy(true);
    try {
      const result = await request(form.id ? `/${form.id}` : '', {
        method: form.id ? 'PUT' : 'POST',
        body: JSON.stringify(categoryOnly
          ? { ...form, saveScope: 'category' }
          : { ...form, topics: form.topics.map(topic => ({ ...topic, title: topic.title || 'Parts' })) }),
      });
      commitRichTextUploads();
      if (result.data?.status === 'pending') {
        if (result.data.draft) setForm(current => ({ ...current, ...result.data.draft }));
        setMessage(result.message);
        return;
      }
      if (result.data) setForm(categoryOnly ? { ...result.data, topics: form.topics } : result.data);
      if (categoryOnly) {
        if (contentLanguage && contentLanguage !== form.language) setContentLanguage(form.language);
        setCategorySettingsOpen(false);
      }
      setMessage(categoryOnly ? 'Category saved.' : 'Masala content saved.');
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  }
  return <div className={inline ? "masala-admin inline" : "masala-admin"}>{!embedded && <StandaloneAdminNav active="Masala" />}<main style={embedded ? { marginLeft: 0, padding: 20 } : undefined}>
    {!inline && <header><div><a href='/'>‹ Back to Dashboard</a><small>ISLAMIC MAS’ALA LIBRARY</small><h1>Mas’ala Content</h1><p>Add and manage categories, parts and content.</p></div><b>{items.length}<span>CATEGORIES</span></b></header>}
    {message && <p role='status'>{message}</p>}
    <div className='layout'><aside className='panel library'><div className='existingIconManager'><div className='categoryManagerHead'><div><small className='sectionEyebrow'>WEBSITE CATEGORIES</small><h2>Manage category cards</h2></div><button type='button' className='addCard' disabled={busy || uploadingIcon} onClick={()=>{setForm({...empty(),language:form.language,categoryKey:'custom'});setCategorySettingsOpen(true);window.scrollTo({top:0,behavior:'smooth'});}}>+ Add category</button></div><p>Icon, name, parts and pages ? all in one place.</p>{categorySettingsOpen && (
          <form className='masala-category-settings' onSubmit={event => void save(event, true)}>
            <h3>{form.id ? 'Edit category' : 'Add category'}</h3>
      <div className='categoryLivePreview'><small>WEBSITE CARD PREVIEW</small><div><i>{form.customIcon?.trim() ? (/^https?:\/\//i.test(form.customIcon.trim()) ? <img src={form.customIcon.trim()} alt='' width={30} height={30} /> : <span>{form.customIcon}</span>) : <DeenIcon name={ICON_CHOICES.find(icon => icon.value === form.icon)?.preview || 'Quran'} size={28} />}</i><span><strong>{form.title || 'Your category name'}</strong><small>{form.topics.reduce((total, topic) => total + topic.parts.length, 0)} parts · {LANGUAGES.find(item => item.code === form.language)?.label || form.language}</small></span><b>›</b></div><em className={form.published ? 'published' : ''}>{form.published ? 'Published' : 'Draft'}</em></div>
      <label>Website category<select required value={form.categoryKey || (MASALA_CATEGORIES.includes(form.title) ? form.title : 'custom')} onChange={e => {
        const key = e.target.value;
        if (key === 'custom') { setForm({ ...empty(), language: form.language, categoryKey: 'custom' }); return; }
        const existing = items.find(item => item.language === form.language && (item.categoryKey === key || item.title === key));
        if (existing) { setForm(structuredClone(existing)); setMessage('Editing existing category: ' + key); }
        else setForm({ ...empty(), language: form.language, categoryKey: key, title: key });
      }}><option value='custom'>New / custom category</option>{MASALA_CATEGORIES.map(name => <option key={name} value={name}>{name}</option>)}</select><small>Select an existing card or create a new category, then add parts and pages.</small></label>
      <label>Category title<input required value={form.title} onChange={e => (sectionDraft.markChanged(), setForm({ ...form, title: e.target.value }))} placeholder='Category name in the selected language' /></label>
      <label>Description<textarea value={form.description} onChange={e => (sectionDraft.markChanged(), setForm({ ...form, description: e.target.value }))} /></label>
      <div id='masala-icon-editor' className='iconUploadArea'>
        <strong>Upload your icon</strong>
        <ImageUploadField
          imageUrl={/^https?:\/\//i.test(form.customIcon || '') ? form.customIcon : undefined}
          key={form.categoryKey}
          disabled={busy}
          uploading={uploadingIcon}
          help="Uploaded as WebP to Backblaze B2. Maximum 10 MB."
          onImageChange={(url) => {
            sectionDraft.markChanged();
            setForm((current) => ({ ...current, customIcon: url }));
          }}
          onSelect={async (file) => {
            setUploadingIcon(true);
            try {
              const uploaded = await uploadManagedImage(API, sessionStorage.getItem('deenislam_admin_token') || '', file, '/api/admin/masala/icon-upload');
              sectionDraft.markChanged();
              setForm(previous => ({ ...previous, customIcon: uploaded.publicUrl }));
              setMessage('Icon uploaded. Save the category to apply it on the website.');
            } catch (error) {
              setMessage(error instanceof Error ? error.message : 'Icon upload failed.');
            } finally {
              setUploadingIcon(false);
            }
          }}
        />
      </div>
      <label>Custom icon — paste emoji or image URL<input value={form.customIcon || ''} maxLength={2000} placeholder='🕌 or https://example.com/icon.png' onChange={e => (sectionDraft.markChanged(), setForm({ ...form, customIcon: e.target.value }))} /><small>Paste an emoji or an HTTPS image link. Your custom icon overrides the default icon.</small></label>
      {form.customIcon?.trim() && <div className='customIconPreview'><strong>Icon preview</strong>{/^https?:\/\//i.test(form.customIcon.trim()) ? <img src={form.customIcon.trim()} alt='Custom category icon' width={48} height={48} style={{ objectFit: 'contain' }} /> : <span style={{ fontSize: 36 }}>{form.customIcon}</span>}<button type='button' onClick={() => (sectionDraft.markChanged(), setForm({ ...form, customIcon: '' }))}>Remove custom icon</button></div>}
      <fieldset className='categoryIconPicker'><legend>Category icon — Select an icon</legend><p>This icon will appear on the website category card.</p><div className='categoryIconOptions'>{ICON_CHOICES.map(icon => <button type='button' key={icon.value} aria-label={`Select ${icon.label} icon`} aria-pressed={form.icon === icon.value} className={form.icon === icon.value ? 'chosen' : ''} onClick={() => (sectionDraft.markChanged(), setForm({ ...form, icon: icon.value }))}><DeenIcon name={icon.preview} size={25} /><span>{icon.label}</span>{form.icon === icon.value && <b>✓</b>}</button>)}</div><button type='button' className='resetCategoryIcon' onClick={() => (sectionDraft.markChanged(), setForm({ ...form, icon: '' }))}>Use default icon</button></fieldset>
      <div className='row'><label>Language <small>{LANGUAGES.length} available</small><button type='button' className='languagePicker' onClick={() => { setLanguageSearch(''); setLanguageOpen(true); }}><i>{form.language.toUpperCase()}</i><span><b>{LANGUAGES.find(l => l.code === form.language)?.label || form.language}</b><small>Select content language</small></span><strong>›</strong></button></label><label>Display order<input type='number' value={form.order} onChange={e => (sectionDraft.markChanged(), setForm({ ...form, order: Number(e.target.value) }))} /></label><PublicationTargets value={(form as typeof form & { publicationTargets?: PublicationTarget[] }).publicationTargets} published={form.published !== false} onChange={publicationTargets => { sectionDraft.markChanged(); setForm(current => ({ ...current, publicationTargets, published: publicationTargets.length > 0 })); }} /></div>
            <div className='row'>
              <button type='submit' disabled={busy || uploadingIcon}>{busy ? 'Saving...' : 'Save category'}</button>
              <button type='button' disabled={busy || uploadingIcon} onClick={() => setCategorySettingsOpen(false)}>Close</button>
            </div>
          </form>
        )}<div className='managedCardGrid'>{MASALA_CATEGORIES.map((key,index)=>{
const existing=items.find(item=>item.language===form.language&&(item.categoryKey===key||item.title===key));
const card=existing||defaultCategory(key,form.language);
return <article className='managedIconCard' key={key}><div className='managedCardTop'><i>{card.customIcon ? (/^https?:\/\//i.test(card.customIcon)?<img src={card.customIcon} alt='' width={28} height={28}/>:<span>{card.customIcon}</span>):<DeenIcon name={ICON_CHOICES.find(icon=>icon.value===card.icon)?.preview||ICON_CHOICES[index]?.preview||'Quran'} size={25}/>}</i><span className={card.hidden?'cardStatus removed':'cardStatus'}>{card.hidden?'Hidden':existing?(card.published?'Published':'Draft'):'Default'}</span></div><h3>{card.title}</h3><small>{card.topics.reduce((n,t)=>n+t.parts.length,0)} parts ? {form.language.toUpperCase()}</small><div className='managedCardActions'><button type='button' disabled={busy||uploadingIcon} onClick={()=>{setForm({...structuredClone(card),hidden:false});setCategorySettingsOpen(true);setMessage('Editing '+card.title);window.scrollTo({top:0,behavior:'smooth'});}}>Edit card & icon</button><button type='button' className='removeCard' disabled={busy||uploadingIcon||card.hidden} onClick={async()=>{if(!await adminConfirm('Hide '+card.title+' from the website? Existing content will be kept.'))return;setBusy(true);try{await request(card.id?'/'+card.id:'',{method:card.id?'PUT':'POST',body:JSON.stringify({...card,hidden:true,published:true})});await load();setMessage('Category hidden from website. Edit and save to restore.');}catch(e){setMessage(e instanceof Error?e.message:'Unable to remove card')}finally{setBusy(false)}}}>Delete</button></div></article>})}</div></div><small>CONTENT LIBRARY</small><h2>Categories ({items.length})</h2><select aria-label='Filter library by language' value={libraryLanguage} onChange={e => setLibraryLanguage(e.target.value)}><option value=''>All languages</option>{LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}</select><input aria-label='Search categories' placeholder='Search categories…' value={filter} onChange={e => setFilter(e.target.value)} />{items.filter(item => !item.hidden && (!libraryLanguage || item.language === libraryLanguage) && item.title.toLowerCase().includes(filter.toLowerCase())).map(item => <div className='categoryEntry' key={item.id}><button className={form.id === item.id ? 'categoryCard selected' : 'categoryCard'} key={item.id} onClick={() => { setForm(structuredClone(item)); setCategorySettingsOpen(true); setMessage('Editing: ' + item.title); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><strong>{item.title}</strong><small>{LANGUAGES.find(l => l.code === item.language)?.label || item.language} · {item.topics.reduce((count, topic) => count + topic.parts.length, 0)} parts · {item.published ? 'Published' : 'Draft'}</small><span className='editLabel'>Edit category & content</span></button><button type='button' className='categoryDelete' disabled={busy || uploadingIcon} onClick={() => void deleteCategory(item)}>Delete</button></div>)}{!items.length && <p>No categories yet. Create your first category.</p>}</aside>
    <form className='panel form' onSubmit={event => void save(event)}>
      <div className='masala-content-selectors'>
        <label>
          Select language
          <select value={contentLanguage} disabled={busy || uploadingIcon} onChange={event => setContentLanguage(event.target.value)}>
            <option value=''>All languages</option>
            {LANGUAGES.map(language => <option key={language.code} value={language.code}>{language.label}</option>)}
          </select>
        </label>
        <label>
          Select category
          <select value={selectedContentCategory ? categoryValue(selectedContentCategory) : ''} disabled={busy || uploadingIcon} onChange={event => void selectContentCategory(event.target.value)}>
            <option value=''>{contentCategories.length ? 'Select a category' : 'No categories available'}</option>
            {contentCategories.map(item => <option key={categoryValue(item)} value={categoryValue(item)}>{item.title} ({LANGUAGES.find(language => language.code === item.language)?.label || item.language}){!item.id ? ' — Default' : ''}</option>)}
          </select>
        </label>
      </div>
      <div className='panelHead'><div><small>{form.id ? 'EDIT CATEGORY' : 'NEW CATEGORY'}</small><h2>{form.id ? form.title || 'Edit Mas’ala' : 'Add Mas’ala content'}</h2></div><button disabled={busy || uploadingIcon} type='submit'>{busy ? 'Saving...' : 'Save Mas’ala'}</button></div>
      {form.topics.map((topic, ti) => <section className='topicPanel' key={`${form.id || 'new'}:${topic.id}`}><div className='row'><h3>Parts & Content</h3></div>
<BookPageBuilder
          kind='structured-book'
          pages={topic.parts.map((part, index) => ({ number: index + 1, title: part.title, description: part.description, reference: part.reference, markdown: part.content, text: part.content, pages: part.pages }))}
          content=''
          api={API}
          token={typeof window === 'undefined' ? '' : sessionStorage.getItem('deenislam_admin_token') || ''}
          language={form.language}
          recordId={form.id || topic.id}
          onMessage={setMessage}
          onChange={(pages) => editTopics(topics => { topics[ti].parts = pages.map((page, index) => ({ id: topic.parts[index]?.id || crypto.randomUUID(), title: page.title || `Part ${index + 1}`, description: page.description || '', reference: page.reference || '', pages: page.pages, content: page.pages?.map(p => p.markdown || p.text || '').join('\n\n') || page.markdown || page.text || '' })); })}
        />
      </section>)}
      <footer><button type='button' disabled={busy || uploadingIcon} onClick={async () => { if (await adminConfirm('Clear this editor and start a new category?')) { setForm(empty()); setCategorySettingsOpen(true); setMessage(''); } }}>New category</button><SectionDraftControls draft={sectionDraft}/><button disabled={busy || uploadingIcon} type='submit'>{busy ? 'Saving…' : 'Save category'}</button>{form.id && <button disabled={busy || uploadingIcon} type='button' onClick={async () => { if (!await adminConfirm('Delete this category, topics and parts?')) return; setBusy(true); try { await request(`/${form.id}`, { method: 'DELETE' }); setForm(empty()); await load(); } catch(e) { setMessage(e instanceof Error ? e.message : 'Delete failed'); } finally { setBusy(false); } }}>Delete category</button>}</footer>
    </form></div>
    </main>
    {languageOpen && <div className='languageBackdrop' onClick={() => setLanguageOpen(false)}><div className='languageDialog' role='dialog' aria-modal='true' aria-labelledby='masala-language-title' onClick={e => e.stopPropagation()} onKeyDown={e => { if(e.key === 'Escape') setLanguageOpen(false); }}>
      <button className='languageClose' type='button' aria-label='Close language selector' onClick={() => setLanguageOpen(false)}>×</button>
      <small className='languageEyebrow'>MAS’ALA CONTENT</small><h2 id='masala-language-title'>Select Language</h2><p className='languageCount'>{LANGUAGES.length} languages available</p>
      <label className='languageSearchBox'><span>⌕</span><input autoFocus aria-label='Search languages' placeholder='Search language or code...' value={languageSearch} onChange={e => setLanguageSearch(e.target.value)} /></label>
      <div className='languageOptions'>{LANGUAGES.filter(l => `${l.label} ${l.code}`.toLowerCase().includes(languageSearch.toLowerCase())).map(l => {
        const uploaded = items.filter(item => item.language === l.code).length;
        return <button type='button' key={l.code} aria-pressed={form.language === l.code} className={form.language === l.code ? 'selected' : ''} onClick={() => { (sectionDraft.markChanged(), setForm({ ...form, language: l.code })); setLanguageOpen(false); }}><i>{l.code.toUpperCase()}</i><span><b>{l.label}</b><small>{uploaded ? `${uploaded} uploaded ${uploaded === 1 ? 'category' : 'categories'}` : 'Not uploaded yet'}</small></span><em>{form.language === l.code ? '✓' : ''}</em><strong>›</strong></button>;
      })}{!LANGUAGES.some(l => `${l.label} ${l.code}`.toLowerCase().includes(languageSearch.toLowerCase())) && <p className='languageEmpty'>No matching languages</p>}</div>
    </div></div>}<style jsx>{`
        .masala-admin .masala-category-settings {
          display: grid;
          gap: 12px;
          margin-block: 16px;
          padding: 14px;
          border: 1px solid #d7e6db;
          border-radius: 12px;
          background: #f7fbf8;
        }
        .masala-admin .masala-category-settings fieldset { min-inline-size: 0; }
        .masala-admin .masala-category-settings .row > fieldset { flex-basis: 100%; }
        .masala-admin .masala-category-settings button { height: auto; min-height: 38px; }
        .masala-admin .masala-content-selectors {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
          gap: 12px;
          align-items: start;
          margin-bottom: 18px;
        }
        .masala-admin .masala-content-selectors > label { margin: 0; min-width: 0; }
        .masala-admin * {
          box-sizing: border-box;
        }
        .masala-admin main {
          min-height: 100vh;
          padding: 28px;
          background: #f3f8f4;
          color: #173d2e;
          font-family: Arial;
        }
        .masala-admin header,
        .masala-admin .message,
        .masala-admin .layout {
          max-width: 1500px;
          margin-left: auto;
          margin-right: auto;
        }
        .masala-admin header {
          display: flex;
          justify-content: space-between;
          padding: 27px 32px;
          border-radius: 22px;
          background: linear-gradient(135deg, #064b32, #088154);
          color: #fff;
        }
        .masala-admin header a {
          color: #def1e4;
          text-decoration: none;
        }
        .masala-admin header small,
        .masala-admin .panelHead small,
        .masala-admin .libraryHead small {
          display: block;
          margin-top: 7px;
          color: #d9bd65;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.1px;
        }
        .masala-admin header h1 {
          margin: 5px 0;
        }
        .masala-admin header p {
          margin: 0;
          color: #dfeee5;
        }
        .masala-admin header > b {
          font-size: 30px;
          text-align: center;
        }
        .masala-admin header > b span {
          display: block;
          font-size: 9px;
        }
        .masala-admin .message {
          margin-top: 13px;
          padding: 13px;
          border-radius: 10px;
          background: #def2e5;
        }
        .masala-admin .layout {
          display: grid;
          grid-template-columns: 1.1fr 0.9fr;
          gap: 17px;
          margin-top: 17px;
        }
        .masala-admin .panel {
          padding: 22px;
          border: 1px solid #d7e6db;
          border-radius: 17px;
          background: #fff;
        }
        .masala-admin .panelHead,
        .masala-admin .libraryHead {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .masala-admin .panelHead h2,
        .masala-admin .libraryHead h2 {
          margin: 4px 0;
        }
        .masala-admin .form>.panelHead button,
        .masala-admin .library button {
          padding: 10px 14px;
          border: 0;
          border-radius: 9px;
          background: #087a4d;
          color: #fff;
          font-weight: 800;
        }
        .masala-admin .fields {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 13px;
          margin-top: 18px;
        }
        .masala-admin .wide {
          grid-column: 1/-1;
        }
        .masala-admin label {
          font-size: 11px;
          font-weight: 800;
        }
        .masala-admin input,
        .masala-admin select,
        .masala-admin textarea {
          width: 100%;
          margin-top: 6px;
          padding: 11px;
          border: 1px solid #cbded1;
          border-radius: 9px;
          background: #fff;
        }
        .masala-admin textarea {
          min-height: 90px;
          resize: vertical;
        }
        .masala-admin .cover {
          padding: 14px;
          border: 1px dashed #8fc5a2;
          border-radius: 13px;
          background: #f1f9f3;
        }
        .masala-admin .coverPreview {
          display: flex;
          align-items: center;
          gap: 11px;
          margin-top: 10px;
        }
        .masala-admin .coverStatus {
          display: block;
          margin-top: 8px;
          color: #9b3c30;
          font-weight: 700;
        }
        .masala-admin .coverStatus.success {
          color: #087a4d;
        }
        .masala-admin .coverPreview img {
          width: 112px;
          height: 142px;
          flex: none;
          object-fit: cover;
          border: 3px solid rgba(255, 255, 255, 0.85);
          border-radius: 15px;
          background: #fff;
        }
        .masala-admin .sahabaDetailPreview {
          padding: 16px;
          border-radius: 18px;
          background: linear-gradient(135deg, #075b3b, #0b8758);
          color: #fff;
        }
        .masala-admin .sahabaDetailPreview span {
          color: #f1ca65;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1px;
          text-transform: uppercase;
        }
        .masala-admin .sahabaDetailPreview h3 {
          margin: 5px 0;
          color: #fff;
          font-family: Georgia, serif;
          font-size: 20px;
        }
        .masala-admin .sahabaDetailPreview p {
          max-width: 330px;
          margin: 0 0 8px;
          color: #dff2e9;
          font-size: 11px;
          line-height: 1.5;
        }
        .masala-admin .coverPreview b {
          display: block;
        }
        .masala-admin .coverPreview small {
          display: block;
          max-width: 280px;
          margin-top: 5px;
          color: #d9ebe3;
          font-weight: 500;
          line-height: 1.45;
        }
        .masala-admin .coverPreview button {
          margin-top: 7px;
          padding: 7px;
          border: 0;
          border-radius: 7px;
          background: #fff0ed;
          color: #ad4335;
        }
        .masala-admin .previewParts {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: 9px;
        }
        .masala-admin .previewParts span,
        .masala-admin .previewParts b {
          padding: 6px 9px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.13);
          color: #fff;
          font-size: 9px;
        }
        .masala-admin .editor {
          display: grid;
          gap: 7px;
        }
        .masala-admin .editor :global(.richEditorBody) {
          min-height: 360px;
        }
        .masala-admin .check {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .masala-admin .check input {
          width: auto;
          margin: 0;
        }
        .masala-admin .clear {
          margin-top: 15px;
          padding: 10px 14px;
          border: 0;
          border-radius: 9px;
          background: #edf4ef;
          color: #275342;
        }
        .masala-admin .libraryHead {
          padding-bottom: 14px;
          border-bottom: 1px solid #e1ebe4;
        }
        .masala-admin .libraryHead > div:last-child {
          display: grid;
          grid-template-columns: 1fr 150px;
          gap: 8px;
        }
        .masala-admin .libraryHead input,
        .masala-admin .libraryHead select {
          margin: 0;
        }
        .masala-admin .library article {
          display: flex;
          gap: 11px;
          padding: 14px 0;
          border-bottom: 1px solid #e5ede7;
        }
        .masala-admin .thumb {
          width: 62px;
          height: 82px;
          display: grid;
          place-items: center;
          flex: none;
          overflow: hidden;
          border-radius: 9px;
          background: #e6f3ea;
          color: #087a4d;
          font-weight: 900;
        }
        .masala-admin .thumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .masala-admin .library article > div:nth-child(2) {
          min-width: 0;
          flex: 1;
        }
        .masala-admin .library article b,
        .masala-admin .library article strong,
        .masala-admin .library article small {
          display: block;
        }
        .masala-admin .library article strong {
          margin-top: 4px;
          color: #9b7926;
          font-size: 10px;
        }
        .masala-admin .library article p {
          margin: 6px 0;
          color: #65766d;
          font-size: 11px;
          line-height: 1.45;
        }
        .masala-admin .library article small {
          color: #849188;
        }
        .masala-admin .library nav {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .masala-admin .library .delete {
          background: #fff0ed;
          color: #ad4335;
        }
        .masala-admin .empty {
          padding: 40px;
          text-align: center;
          color: #758179;
        }
        .masala-admin .languagePicker {
          width: 100%;
          min-height: 54px;
          margin-top: 6px;
          padding: 8px 12px;
          display: flex;
          align-items: center;
          gap: 10px;
          border: 1px solid #cbded1;
          border-radius: 10px;
          background: #fff;
          color: #173d2e;
          text-align: left;
        }
        .masala-admin .languagePicker > i {
          width: 38px;
          height: 38px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: #eaf4ed;
          color: #087a4d;
          font-size: 10px;
          font-style: normal;
          font-weight: 900;
        }
        .masala-admin .languagePicker > span {
          display: block;
          flex: 1;
        }
        .masala-admin .languagePicker > span b,
        .masala-admin .languagePicker > span small {
          display: block;
        }
        .masala-admin .languagePicker > span small {
          margin-top: 3px;
          color: #7b8981;
          font-weight: 500;
        }
        .masala-admin .languagePicker > strong {
          color: #087a4d;
          font-size: 24px;
        }
        .masala-admin .languageModal {
          position: fixed;
          inset: 0;
          z-index: 100;
          display: grid;
          place-items: center;
          padding: 20px;
          background: #123c2fb3;
          backdrop-filter: blur(5px);
        }
        .masala-admin .languageModal > section {
          width: min(560px, 100%);
          max-height: 88vh;
          display: flex;
          flex-direction: column;
          padding: 22px;
          border-radius: 24px;
          background: #f9fcfa;
          box-shadow: 0 24px 70px #102d2340;
        }
        .masala-admin .languageModalHead {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
        }
        .masala-admin .languageModalHead small {
          color: #a27f24;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.2px;
        }
        .masala-admin .languageModalHead h2 {
          margin: 5px 0 2px;
          font-family: Georgia, serif;
          font-size: 29px;
        }
        .masala-admin .languageModalHead p {
          margin: 0;
          color: #718078;
          font-size: 12px;
        }
        .masala-admin .languageModalHead > button {
          width: 40px;
          height: 40px;
          padding: 0;
          border: 0;
          border-radius: 50%;
          background: #e8f4eb;
          color: #087a4d;
          font-size: 18px;
          font-weight: 900;
        }
        .masala-admin .languageSearch {
          position: relative;
          margin-top: 16px;
        }
        .masala-admin .languageSearch span {
          position: absolute;
          left: 16px;
          top: 19px;
          color: #087a4d;
          font-size: 21px;
        }
        .masala-admin .languageSearch input {
          height: 50px;
          margin: 0;
          padding-left: 44px;
          font-size: 13px;
          font-weight: 700;
        }
        .masala-admin .languageList {
          display: grid;
          gap: 8px;
          margin-top: 14px;
          padding-right: 4px;
          overflow: auto;
        }
        .masala-admin .languageRow {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 11px 13px;
          border: 1px solid #d6e5da;
          border-radius: 15px;
          background: #fff;
          color: #173d2e;
          text-align: left;
        }
        .masala-admin .languageRow.selected {
          border-color: #61ad7d;
          background: #f0faf3;
        }
        .masala-admin .languageRow > i {
          width: 40px;
          height: 40px;
          display: grid;
          place-items: center;
          flex: none;
          border-radius: 50%;
          background: #edf3ef;
          color: #65776e;
          font-size: 9px;
          font-style: normal;
          font-weight: 900;
        }
        .masala-admin .languageRow > span {
          min-width: 0;
          flex: 1;
        }
        .masala-admin .languageRow > span b,
        .masala-admin .languageRow > span small {
          display: block;
        }
        .masala-admin .languageRow > span b {
          font-size: 14px;
        }
        .masala-admin .languageRow > span small {
          margin-top: 4px;
          color: #7d8b84;
          font-size: 10px;
        }
        .masala-admin .languageRow > em {
          width: 20px;
          height: 20px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: #0a955b;
          color: #fff;
          font-style: normal;
          font-weight: 900;
        }
        .masala-admin .languageRow > em.emptyMark {
          background: #e7f0ea;
        }
        .masala-admin .languageRow > strong {
          color: #079052;
          font-size: 22px;
        }
        @media (max-width: 1000px) {
          .masala-admin .layout {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 650px) {
          .masala-admin main {
            padding: 14px;
          }
          .masala-admin .fields {
            grid-template-columns: 1fr;
          }
          .masala-admin .wide {
            grid-column: auto;
          }
          .masala-admin .libraryHead {
            align-items: stretch;
            flex-direction: column;
          }
          .masala-admin .library article {
            flex-wrap: wrap;
          }
          .masala-admin .library nav {
            width: 100%;
            justify-content: flex-end;
          }
        }
      `}</style><style jsx>{`
.masala-admin.inline{min-height:0;background:transparent}.masala-admin>main{margin-left:255px}.masala-admin.inline>main{margin:0;padding:0;min-height:0}.masala-admin .layout{align-items:start;margin-top:0}.masala-admin .layout>.form{grid-column:1;grid-row:1;min-width:0}.masala-admin .layout>.library{grid-column:2;grid-row:1;position:static;inset:auto;width:auto;height:auto;min-height:0;max-height:none;display:block;overflow:visible}.masala-admin .library>button{display:block;width:100%;text-align:left;margin:12px 0;padding:16px}.masala-admin .library>button.selected{background:#def2e5;color:#075b3b}.masala-admin .library>button small{display:block;margin-top:7px}.masala-admin .library>p{padding:30px;text-align:center;color:#758179}.masala-admin .row{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.masala-admin .row>label{flex:1;min-width:140px}.masala-admin .row h3{margin-right:auto}.masala-admin .topicPanel{padding:18px;border:1px solid #d7e6db;border-radius:14px;background:#f7fbf8;margin:22px 0}.masala-admin .topicPanel>.row{margin-bottom:14px}.masala-admin .topicPanel>input{margin-bottom:18px}.masala-admin .row label:has(input[type=checkbox]){display:flex;align-items:center;gap:8px}.masala-admin .row input[type=checkbox]{width:16px;margin:0}.masala-admin .form>label{display:block;margin:16px 0}.masala-admin .editorHint{color:#758179;font-size:12px}.masala-admin .form>footer{display:flex;gap:10px;margin-top:20px}.masala-admin .form>.panelHead button,.masala-admin .form>footer button,.masala-admin .topicPanel>.row button{padding:10px 14px;border:0;border-radius:9px;background:#087a4d;color:white;font-weight:800}.masala-admin .languageBackdrop{position:fixed;inset:0;z-index:200;background:#062e2477;display:grid;place-items:center;padding:20px}.masala-admin .languageDialog{background:white;border-radius:20px;padding:24px;width:min(640px,100%);max-height:85vh;overflow:auto}.masala-admin .languageOptions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:16px}.masala-admin .languageOptions button{padding:12px;border:1px solid #cbded1;border-radius:9px;background:white;text-align:left}.masala-admin .languageOptions button.selected{background:#087a4d;color:white}.masala-admin .masala-category-settings .languagePicker{background:white;color:#173d2e;border:1px solid #cbded1;font-weight:normal}@media(max-width:1000px){.masala-admin .layout{grid-template-columns:1fr}.masala-admin .layout>.form,.masala-admin .layout>.library{grid-column:1;grid-row:auto}}@media(max-width:900px){.masala-admin>main{margin-left:0}}
`}</style><style jsx>{`
.masala-admin .languageBackdrop{position:fixed;inset:0;z-index:200;display:grid;place-items:center;padding:24px;background:rgba(5,47,35,.65);backdrop-filter:blur(6px)}
.masala-admin .languageDialog{position:relative;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;width:min(620px,100%);height:min(760px,90dvh);max-height:90dvh;padding:28px 26px 24px;border-radius:24px;background:#f8fcf9;color:#183f30;box-shadow:0 24px 80px #062e2440}
.masala-admin .languageEyebrow{display:block;color:#b18425;font-size:11px;font-weight:900;letter-spacing:1.5px;margin-bottom:8px}
.masala-admin .languageDialog h2{margin:0;color:#183f30;font:700 30px/1.2 Georgia,serif}.masala-admin .languageCount{margin:5px 0 18px;color:#75857c;font-size:13px;font-weight:700}
.masala-admin .languageClose{position:absolute;top:22px;right:22px;width:42px;height:42px;padding:0;border:0;border-radius:50%;background:#e7f4ec;color:#08784f;font-size:22px;cursor:pointer}
.masala-admin .languageSearchBox{display:flex;align-items:center;flex:none;gap:12px;height:54px;padding:0 15px;margin:0 0 16px;border:1px solid #cadfd2;border-radius:13px;background:white}.masala-admin .languageSearchBox>span{color:#078254;font-size:24px}.masala-admin .languageSearchBox input{width:100%;min-width:0;margin:0;padding:0;border:0;border-radius:0;background:transparent;color:#183f30;outline:none;box-shadow:none}.masala-admin .languageSearchBox:focus-within{outline:2px solid #abd3ba}
.masala-admin .languageOptions{display:flex;flex-direction:column;gap:10px;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#99aaa0 transparent;margin:0;padding:0 8px 0 0}
.masala-admin .languageOptions button{display:flex;align-items:center;flex:none;gap:14px;box-sizing:border-box;width:100%;min-height:68px;padding:10px 15px;border:1px solid #d2e4d8;border-radius:16px;text-align:left;background:white!important;color:#183f30!important;cursor:pointer}.masala-admin .languageOptions button:hover,.masala-admin .languageOptions button.selected{border-color:#078254;background:#eef8f1!important}
.masala-admin .languageOptions button>i{display:grid;place-items:center;flex:0 0 44px;height:44px;border-radius:50%;background:#edf4ef;color:#6b8074;font:800 9px Arial;font-style:normal}.masala-admin .languageOptions button>span{flex:1;min-width:0}.masala-admin .languageOptions button b{display:block;color:#183f30!important;font-size:15px;line-height:1.4}.masala-admin .languageOptions button small{display:block;margin-top:4px;color:#7c8a82!important;font-size:11px;font-weight:700}.masala-admin .languageOptions button>em{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#e6f1eb;color:#08784f;font-size:12px;font-style:normal}.masala-admin .languageOptions button>strong{color:#00925f!important;font-size:24px}.masala-admin .languageEmpty{padding:20px;color:#75857c;text-align:center}
@media(max-width:600px){.masala-admin .languageBackdrop{padding:14px}.masala-admin .languageDialog{padding:24px 18px 18px;border-radius:20px}.masala-admin .languageDialog h2{font-size:26px}.masala-admin .languageClose{top:18px;right:18px}}
`}</style><style jsx>{`
.masala-admin input:not([type=checkbox]),.masala-admin textarea{box-sizing:border-box;min-height:46px;line-height:1.7;padding:11px 13px;color:#173d2e}.masala-admin input::placeholder,.masala-admin textarea::placeholder{color:#85978c;opacity:1;font-weight:400}.masala-admin .languageSearchBox input{min-height:0;padding:0}
`}</style><style jsx>{`.masala-admin .editLabel{display:block;margin-top:12px;font-size:12px;font-weight:800;color:inherit}.masala-admin button:disabled{opacity:.5;cursor:wait}`}</style><style jsx>{`
.masala-admin .library .categoryCard{display:flex!important;flex-direction:column!important;align-items:flex-start!important;justify-content:center!important;gap:7px!important;width:100%!important;height:auto!important;min-height:114px!important;max-height:none!important;overflow:visible!important;white-space:normal!important;box-sizing:border-box!important;padding:18px!important;margin:12px 0!important;border:1px solid #d4e4d9!important;border-radius:12px!important;background:#fff!important;color:#173d2e!important;text-align:left!important;line-height:1.6!important}
.masala-admin .library .categoryCard.selected{background:#edf7f0!important;border-color:#087a4d!important}.masala-admin .library .categoryCard:hover{border-color:#087a4d!important;background:#f6faf7!important}.masala-admin .categoryCard>strong{display:block!important;position:static!important;font-size:16px!important;color:#173d2e!important;line-height:1.6!important;overflow-wrap:anywhere}.masala-admin .categoryCard>small{display:block!important;position:static!important;margin:0!important;color:#718278!important;font-size:11px!important;line-height:1.7!important}.masala-admin .categoryCard>.editLabel{display:block!important;position:static!important;margin:2px 0 0!important;color:#087a4d!important;font-size:12px!important;font-weight:800!important;line-height:1.6!important}
`}</style><style jsx>{`
.masala-admin .categoryEntry{position:relative;margin:12px 0}.masala-admin .library .categoryEntry .categoryCard{margin:0!important;padding-right:100px!important}.masala-admin .categoryDelete{position:absolute;right:14px;top:16px;width:auto!important;height:auto!important;padding:8px 12px!important;margin:0!important;border:1px solid #efcccc!important;border-radius:8px!important;background:#fff0ed!important;color:#ae3030!important;font-size:12px!important;font-weight:700!important}.masala-admin .categoryDelete:disabled{opacity:.5;cursor:wait}
`}</style><style jsx>{`
.masala-admin .layout,.masala-admin .layout>.form,.masala-admin .topicPanel{min-width:0;max-width:100%;box-sizing:border-box}.masala-admin .topicPanel{overflow:hidden}.masala-admin .layout>.form{overflow:hidden}.masala-admin .topicPanel>.row{justify-content:space-between}.masala-admin .topicPanel>.row h3{margin:0;font-weight:700}.masala-admin .topicPanel>.row button{padding:8px 12px}.masala-admin .categoryCard{overflow-wrap:anywhere}.masala-admin button:disabled{opacity:.5;cursor:default}
`}</style><style jsx global>{`
.masala-admin .builder,.masala-admin .builder .parts,.masala-admin .builder article,.masala-admin .builder .subPages,.masala-admin .builder .subPages>section,.masala-admin .builder .subPages>article,.masala-admin .editorShell,.masala-admin .tiptapShell,.masala-admin .richEditor{min-width:0!important;max-width:100%!important;box-sizing:border-box!important}
.masala-admin .builder .subPages>*{min-width:0!important;max-width:100%!important;box-sizing:border-box!important}
.masala-admin .tiptap,.masala-admin .ProseMirror{min-width:0!important;max-width:100%!important;white-space:pre-wrap!important;overflow-wrap:anywhere!important;word-break:break-word!important;box-sizing:border-box!important}
.masala-admin .tiptapShell.largeText .richEditorBody,.masala-admin .tiptapShell.largeText .richEditorBody p,.masala-admin .tiptap *,.masala-admin .ProseMirror *{max-width:100%!important;overflow-wrap:anywhere!important;word-break:break-word!important}
.masala-admin .tiptap img,.masala-admin .ProseMirror img{height:auto!important}.masala-admin .builder .partFields{min-width:0;grid-template-columns:repeat(2,minmax(0,1fr))}.masala-admin .builder .pageTabs{max-width:100%;overflow-x:auto}.masala-admin .builder .pageTabs button{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:220px}
@media(max-width:700px){.masala-admin .builder .partFields{grid-template-columns:minmax(0,1fr)}}
`}</style><style jsx>{`
.masala-admin .categoryIconPicker{min-width:0;margin:20px 0;padding:16px;border:1px solid #cbded1;border-radius:12px;background:#f7fbf8}.masala-admin .categoryIconPicker legend{padding:0 6px;font-size:13px;font-weight:800;color:#173d2e}.masala-admin .categoryIconPicker>p{margin:0 0 14px;color:#728579;font-size:12px}.masala-admin .categoryIconOptions{display:grid;grid-template-columns:repeat(auto-fit,minmax(80px,1fr));gap:9px}.masala-admin .categoryIconOptions button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;min-height:88px;padding:12px 8px!important;border:1px solid #cbded1!important;border-radius:10px;background:white!important;color:#076b43!important;cursor:pointer}.masala-admin .categoryIconOptions button.chosen{border:2px solid #087a4d!important;background:#e3f4e9!important}.masala-admin .categoryIconOptions span{font-size:11px}.masala-admin .categoryIconOptions b{position:absolute;right:6px;top:4px}.masala-admin .resetCategoryIcon{margin-top:12px;padding:8px 10px;border:0;background:transparent;color:#087a4d;font-size:12px;cursor:pointer}
`}</style><style jsx>{`
.masala-admin .coreCategoryActions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:14px 0 22px}.masala-admin .coreCategoryActions button{height:auto;min-height:40px;padding:10px 12px;border:1px solid #c9dfd1;border-radius:9px;background:#edf7f0;color:#076b43;text-align:left;cursor:pointer}.masala-admin .customIconPreview{display:flex;gap:16px;align-items:center;padding:14px;border:1px solid #d4e4d9;border-radius:12px;flex-wrap:wrap;margin-bottom:18px}
`}</style><style jsx>{`
.masala-admin .existingIconManager{padding-bottom:20px;margin-bottom:22px;border-bottom:1px solid #d5e4da}.masala-admin .existingIconManager>p{color:#738579;font-size:12px}.masala-admin .existingIconManager>button{display:flex!important;align-items:center;justify-content:space-between;gap:12px;width:100%!important;height:auto!important;max-height:none!important;min-height:48px!important;padding:12px!important;margin:8px 0!important;background:#f0f8f3!important;border:1px solid #c9dfd1!important;border-radius:10px;color:#173d2e!important;text-align:left}.masala-admin .existingIconManager b{font-size:12px;color:#087a4d;white-space:nowrap}
`}</style><style jsx>{`
.masala-admin .layout{gap:24px;align-items:start;grid-template-columns:minmax(0,1.35fr) minmax(310px,.85fr)}.masala-admin .layout>.panel{border-color:#dce9e0;border-radius:20px;box-shadow:0 5px 22px #143e2b05;padding:26px}.masala-admin .panelHead{padding-bottom:20px;margin-bottom:20px;border-bottom:1px solid #e3ece6;align-items:center}.masala-admin .panelHead h2{font-size:23px;line-height:1.4;font-weight:750}.masala-admin .panelHead small,.masala-admin .sectionEyebrow{color:#9a7b30;font-size:10px;font-weight:800;letter-spacing:1.5px}.masala-admin .editorHint{padding:12px 14px;background:#f0f7f3;border-radius:10px;color:#668071;margin-bottom:22px}.masala-admin .existingIconManager>h2{font-size:21px;margin:7px 0 8px;font-weight:750}.masala-admin .existingIconManager>button{min-height:74px!important;padding:14px!important;border-color:#e0eae3!important;background:white!important;transition:background .15s,border-color .15s}.masala-admin .existingIconManager>button:hover{border-color:#84bda0!important;background:#f4faf6!important}.masala-admin .existingIconManager>button>span{flex:1;font-weight:700;line-height:1.5}.masala-admin .existingIconManager>button>span>small{display:block;margin-top:4px;font-size:11px;font-weight:400;color:#7a8f82}.masala-admin .existingIconManager>button>b{font-size:24px!important}.masala-admin .categoryBadge{display:grid;place-items:center;flex:0 0 44px;height:44px;border-radius:13px;background:#e9f5ed;color:#08794f;font-style:normal}.masala-admin .iconUploadArea{padding:20px;border:1px dashed #a2cdb2;border-radius:14px;background:#f7fbf8}.masala-admin .iconUploadArea>strong{display:block;font-size:14px;color:#24543d}.masala-admin .iconUploadArea>small{display:block;margin:6px 0 12px;color:#748c7c;font-weight:400}.masala-admin .iconUploadArea input[type=file]{padding:10px;background:white;max-width:100%;font-size:12px}.masala-admin .customIconPreview{background:#f8fbf9;border-color:#d9e8de}.masala-admin .categoryIconPicker{margin-top:24px}.masala-admin .form>footer{padding-top:20px;border-top:1px solid #e1ebe4;flex-wrap:wrap}.masala-admin .form>footer>button:first-child{background:#edf4ef;color:#456551}.masala-admin .form>footer>button:last-child:not(:nth-child(2)){background:#fff0ed;color:#ad4136}.masala-admin label{color:#456151}.masala-admin input:not([type=checkbox]),.masala-admin textarea,.masala-admin select{border-color:#d3e2d8}.masala-admin input:focus,.masala-admin textarea:focus,.masala-admin select:focus{outline:2px solid #c4e4d0;outline-offset:1px}.masala-admin .topicPanel{border-color:#dce8e0;border-radius:16px;padding:18px;background:#f9fcfa}.masala-admin button:focus-visible{outline:3px solid #a4cdb4;outline-offset:2px}
@media(max-width:1200px){.masala-admin .layout{grid-template-columns:minmax(0,1fr)}}@media(max-width:600px){.masala-admin .layout>.panel{padding:18px;border-radius:16px}.masala-admin .panelHead{flex-wrap:wrap}.masala-admin .panelHead h2{font-size:20px}.masala-admin .iconUploadArea{padding:14px}}
`}</style><style jsx>{`
.masala-admin.inline{background:transparent}.masala-admin .layout{gap:26px}.masala-admin .layout>.panel{box-shadow:0 10px 38px rgba(19,68,44,.045);border-color:#dce8df;border-radius:22px}.masala-admin .panelHead{padding-bottom:22px;margin-bottom:22px}.masala-admin .panelHead h2{font-size:24px;font-weight:750;color:#193e2d;letter-spacing:-.5px}.masala-admin .panelHead>button{padding:12px 20px!important;background:linear-gradient(120deg,#075e40,#098252)!important;box-shadow:0 4px 10px #086d4a1c}.masala-admin .editorSteps{display:flex;align-items:center;flex-wrap:wrap;gap:16px;margin:0 0 22px;padding:12px 0;border-bottom:1px solid #edf2ee}.masala-admin .editorSteps>span{display:flex;align-items:center;gap:7px;font-size:11px;color:#72847a;font-weight:600}.masala-admin .editorSteps b{display:grid;place-items:center;width:24px;height:24px;border-radius:8px;background:#eaf5ee;color:#087a4d;font-size:9px}.masala-admin .categoryLivePreview{position:relative;padding:18px;margin:0 0 24px;border:1px solid #d9e8de;border-radius:16px;background:linear-gradient(120deg,#f3faf5,#fafdf9)}.masala-admin .categoryLivePreview>small{display:block;font-size:9px;font-weight:800;letter-spacing:1.4px;color:#7a9383;margin-bottom:13px}.masala-admin .categoryLivePreview>div{display:flex;align-items:center;gap:13px;padding:16px;background:white;border:1px solid #dce9e0;border-radius:13px}.masala-admin .categoryLivePreview i{display:grid;place-items:center;flex:0 0 50px;height:50px;border-radius:14px;background:#e8f5ed;color:#087a4d;font-style:normal;font-size:27px}.masala-admin .categoryLivePreview img{object-fit:contain}.masala-admin .categoryLivePreview>div>span{flex:1;min-width:0}.masala-admin .categoryLivePreview strong{display:block;color:#173d2e;font-size:15px;line-height:1.6;overflow-wrap:anywhere}.masala-admin .categoryLivePreview>div small{display:block;color:#819388;font-size:11px;margin-top:4px}.masala-admin .categoryLivePreview>div>b{font-size:25px;color:#087a4d}.masala-admin .categoryLivePreview>em{position:absolute;right:18px;top:14px;font-size:9px;font-weight:700;font-style:normal;border-radius:20px;padding:4px 9px;background:#f3ecd8;color:#94752b}.masala-admin .categoryLivePreview>em.published{background:#dcefe3;color:#087a4d}.masala-admin .form>label{margin-top:20px}.masala-admin .form>label>input,.masala-admin .form>label>textarea,.masala-admin .form>label>select{border-radius:11px;box-shadow:0 1px 2px #173d2e03}.masala-admin .iconUploadArea{display:block;text-align:center;background:#f6fbf8;border:1px dashed #8fbea2;border-radius:16px;padding:24px}.masala-admin .iconUploadArea>strong{font-size:15px}.masala-admin .iconUploadArea input[type=file]{margin:14px auto 0;background:white;padding:12px;max-width:100%;font-size:12px}.masala-admin .categoryIconOptions button{transition:transform .15s,box-shadow .15s}.masala-admin .categoryIconOptions button:hover{transform:translateY(-2px);box-shadow:0 5px 12px #0c6d4810}.masala-admin .existingIconManager>h2{font-size:22px;letter-spacing:-.35px}.masala-admin .existingIconManager>button{border-radius:13px!important}.masala-admin .existingIconManager>button:focus-visible{outline:3px solid #a5d3b5;outline-offset:2px}.masala-admin .library>h2{font-size:19px;font-weight:700}.masala-admin .categoryEntry{margin-top:14px}.masala-admin .topicPanel{margin-top:28px;padding:20px;border-radius:18px;background:#f7fbf8}.masala-admin .form>footer{padding-top:20px;margin-top:24px;gap:10px}.masala-admin .form>footer>button{border-radius:10px;padding:11px 17px}
@media(prefers-reduced-motion:reduce){.masala-admin .categoryIconOptions button{transition:none}.masala-admin .categoryIconOptions button:hover{transform:none}}@media(max-width:600px){.masala-admin .editorSteps{gap:10px}.masala-admin .editorSteps>span{font-size:10px}.masala-admin .categoryLivePreview{padding:14px}.masala-admin .categoryLivePreview>div{padding:12px}.masala-admin .topicPanel{padding:12px}.masala-admin .panelHead h2{font-size:21px}}
`}</style><style jsx>{`
.masala-admin .categoryManagerHead{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.masala-admin .categoryManagerHead h2{margin:6px 0;font-size:21px;font-weight:750}.masala-admin .addCard{border:0;background:#087a4d;color:white;border-radius:10px;padding:10px 14px;font-size:12px;cursor:pointer}.masala-admin .managedCardGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:18px}.masala-admin .managedIconCard{min-width:0;border:1px solid #dce8df;border-radius:15px;background:linear-gradient(140deg,#fff,#f7fbf8);padding:16px}.masala-admin .managedCardTop{display:flex;justify-content:space-between;align-items:center;gap:8px}.masala-admin .managedCardTop i{display:grid;place-items:center;width:46px;height:46px;border-radius:13px;background:#e6f3eb;color:#087a4d;font-style:normal;font-size:25px}.masala-admin .managedCardTop img{object-fit:contain}.masala-admin .cardStatus{font-size:9px;font-weight:700;color:#34805a;background:#eaf5ed;padding:4px 7px;border-radius:20px}.masala-admin .cardStatus.removed{color:#96704b;background:#f7efdf}.masala-admin .managedIconCard h3{font-size:14px;font-weight:750;margin:14px 0 6px;line-height:1.5;color:#214432;overflow-wrap:anywhere}.masala-admin .managedIconCard>small{font-size:10px;color:#809285}.masala-admin .managedCardActions{display:flex;gap:7px;flex-wrap:wrap;border-top:1px solid #e6ede8;margin-top:14px;padding-top:12px}.masala-admin .managedCardActions button{padding:8px 9px;border:1px solid #cfe2d5;border-radius:8px;background:white;color:#087a4d;font-size:10px;font-weight:700;cursor:pointer}.masala-admin .managedCardActions .removeCard{background:#fff3f0;color:#b14e44;border-color:#f1d8d2}.masala-admin .managedCardActions button:disabled{opacity:.45;cursor:default}@media(max-width:500px){.masala-admin .managedCardGrid{grid-template-columns:1fr}}
`}</style><style jsx global>{`
.masala-admin .existingIconManager .managedCardGrid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:12px!important;min-width:0}
.masala-admin .existingIconManager article.managedIconCard{display:flex!important;flex-direction:column!important;align-items:stretch!important;justify-content:flex-start!important;gap:0!important;min-width:0!important;width:100%!important;height:auto!important;max-height:none!important;padding:16px!important;box-sizing:border-box!important;border:1px solid #dce8df!important;border-radius:15px!important;overflow:hidden!important;background:#fafdfb!important}
.masala-admin .managedIconCard .managedCardTop{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;width:100%!important;min-width:0!important}
.masala-admin .managedIconCard .managedCardTop i{flex:0 0 44px!important;width:44px!important;height:44px!important;display:grid!important;place-items:center!important}
.masala-admin .managedIconCard h3{display:block!important;position:static!important;float:none!important;grid-area:auto!important;width:100%!important;min-width:0!important;max-width:none!important;margin:14px 0 5px!important;font-size:14px!important;font-weight:750!important;line-height:1.5!important;white-space:normal!important;word-break:normal!important;overflow-wrap:break-word!important;color:#214432!important}
.masala-admin .managedIconCard>small{display:block!important;width:100%!important;min-width:0!important;margin:0!important;font-size:11px!important;line-height:1.6!important;white-space:normal!important;color:#7b8d82!important}
.masala-admin .managedIconCard .managedCardActions{display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:flex-start!important;flex-wrap:wrap!important;gap:8px!important;width:100%!important;min-width:0!important;box-sizing:border-box!important;padding:12px 0 0!important;margin:14px 0 0!important;border-top:1px solid #e3ece6!important}
.masala-admin .managedIconCard .managedCardActions>button{position:static!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;flex:1 1 90px!important;width:auto!important;min-width:0!important;max-width:100%!important;height:auto!important;min-height:36px!important;max-height:none!important;margin:0!important;padding:9px 10px!important;box-sizing:border-box!important;white-space:normal!important;word-break:normal!important;overflow-wrap:normal!important;line-height:1.4!important;font-size:11px!important;border:1px solid #cfe2d5!important;border-radius:8px!important;background:#edf6f0!important;color:#087a4d!important}
.masala-admin .managedIconCard .managedCardActions>.removeCard{flex:0 1 auto!important;background:#fff2ef!important;color:#b14e44!important;border-color:#f1d8d2!important}
.masala-admin .managedIconCard .cardStatus{width:auto!important;white-space:nowrap!important;line-height:1.4!important}
@media(min-width:1201px) and (max-width:1450px){.masala-admin .existingIconManager .managedCardGrid{grid-template-columns:minmax(0,1fr)!important}}
@media(max-width:520px){.masala-admin .existingIconManager .managedCardGrid{grid-template-columns:minmax(0,1fr)!important}}
`}</style></div>;
}



