"use client";
import "./MasalaAdmin.css";
import ImageUploadField from "../components/ImageUploadField";
import PublicationTargets, { type PublicationTarget } from "../components/PublicationTargets";
import { SectionDraftControls, useSectionDraft } from "../components/SectionDraftControls";
import { adminConfirm } from "../components/adminDialog";
import { useEffect, useState, type FormEvent } from 'react';
import StandaloneAdminNav from '../components/StandaloneAdminNav';
import MasalaPartEditor, { type MasalaPart } from './MasalaPartEditor';
import { commitRichTextUploads } from '../islamic-lifestyle/RichTextEditor';
import { HOME_LANGUAGES } from '../../../web/app/data/homeLanguages';
import { MASALA_DEFAULTS } from '../../../web/app/lib/masala-data';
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
type Topic = { id: string; title: string; parts: MasalaPart[] };
type Category = { id?: string; hidden?: boolean; categoryKey?: string; icon?: string; customIcon?: string; title: string; description: string; language: string; order: number; published: boolean; publicationTargets?: PublicationTarget[]; topics: Topic[]; _pendingRequestId?: string; _pendingRevision?: number };
type CategoryContent = { id: string; title: string; language: string; topics: Topic[]; _pendingRequestId?: string; _pendingRevision?: number };
const empty = (): Category => ({ title: '', description: '', language: 'bn', order: 0, published: false, topics: [{ id: 'new-topic', title: 'Parts', parts: [] }] });
const API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:6002').replace(/\/$/, '');
export default function MasalaWorkspace({ workspace }: { workspace: 'categories' | 'content' }) {
  const [items, setItems] = useState<Category[]>([]), [form, setForm] = useState<Category>(empty), [message, setMessage] = useState(''), [busy, setBusy] = useState(false), [filter, setFilter] = useState('');
  const sectionDraft = useSectionDraft(form, setForm, "masala");
  const [content, setContent] = useState<CategoryContent | null>(null);
  const [contentBusy, setContentBusy] = useState(false);
  const [contentMessage, setContentMessage] = useState('');
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState('');
  const contentDraft = useSectionDraft(content, setContent, `masala-content:${content?.id ?? ''}`);

  const [languageOpen, setLanguageOpen] = useState(false), [languageSearch, setLanguageSearch] = useState(''), [libraryLanguage, setLibraryLanguage] = useState('');
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('deenislam_admin_token') || ''}` });
  async function request(path: string, options: RequestInit = {}) {
    const r = await fetch(`${API}/api/admin/masala${path}`, { ...options, headers: headers() });
    if (!(r.headers.get('content-type') || '').includes('application/json')) throw Error('Masala API is unavailable. Restart the backend and try again.');
    const j = await r.json(); if (!r.ok) throw Error(j.message || 'Unable to complete request.'); return j;
  }
  async function load(openCategory?: string) {
    setCategoriesLoading(true);
    setCategoriesError('');
    try {
      const { data }: { data: Category[] } = await request('');
      setItems(data);
      if (openCategory && data.some(item => item.id === openCategory && !item.hidden)) {
        await selectContent(openCategory);
      }
    }
    catch (error) { setCategoriesError(error instanceof Error ? error.message : 'Unable to load categories.'); }
    finally { setCategoriesLoading(false); }
  }
  useEffect(() => {
    const categoryId = workspace === 'content' ? new URLSearchParams(window.location.search).get('category') : null;
    void load(categoryId ?? undefined);
  }, [workspace]);
  async function selectContent(id: string) {
    if (!id || contentBusy) return;
    setContentMessage('');
    setContentBusy(true);
    try {
      const { data } = await request(`/${id}/content`);
      setContent({ ...data, topics: data.topics?.length ? data.topics : empty().topics });
    } catch (error) {
      setContentMessage(error instanceof Error ? error.message : 'Unable to load category content.');
    } finally {
      setContentBusy(false);
    }
  }
  async function deleteCategory(item: Category) {
    if (!item.id || !await adminConfirm('Delete "' + item.title + '" and all its parts and content?')) return;
    setBusy(true);
    try {
      await request('/' + item.id, { method: 'DELETE' });
      if (form.id === item.id) setForm(empty());
      if (content?.id === item.id) setContent(null);
      setItems(previous => previous.filter(category => category.id !== item.id));
      setMessage('Category deleted successfully');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to delete category'); }
    finally { setBusy(false); }
  }
  function editTopics(edit: (topics: Topic[]) => void) {
    if (!content) return;
    const topics = structuredClone(content.topics);
    edit(topics);
    contentDraft.markChanged();
    setContent({ ...content, topics });
  }
  function saveCategoryRecord(category: Category) {
    const { id, title, description, language, order, published, publicationTargets, categoryKey, icon, customIcon, hidden, _pendingRequestId, _pendingRevision } = category;
    return request(id ? `/${id}` : '', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify({ saveScope: 'category', title, description, language, order, published, publicationTargets, categoryKey, icon, customIcon, hidden, _pendingRequestId, _pendingRevision }),
    });
  }
  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || uploadingIcon) return;
    setBusy(true);
    try {
      const result = await saveCategoryRecord(form);
      commitRichTextUploads();
      if (result.data?.status === 'pending') {
        if (result.data.draft) setForm(current => ({ ...current, ...result.data.draft }));
      } else {
        sectionDraft.clearSaved(form);
        if (result.data) setForm(result.data);
        await load();
      }
      setMessage(result.message);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to save category.');
    } finally { setBusy(false); }
  }
  async function importCategory(key: string) {
    const preset = MASALA_DEFAULTS.find(item => item.key === key);
    if (!preset || busy || uploadingIcon) return;
    setBusy(true);
    try {
      const category = { ...empty(), categoryKey: key, language: form.language,
        title: form.language === 'bn' ? preset.bn : preset.key, icon: preset.icon, published: true };
      const result = await saveCategoryRecord(category);
      if (result.data?.status !== 'pending' && result.data?.id) setForm(result.data);
      setMessage(result.data?.status === 'pending' ? result.message : `${category.title} imported. Open it in Masala Content to add parts.`);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to import the category.');
    } finally { setBusy(false); }
  }
  async function saveContent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!content || contentBusy) return;
    setContentBusy(true);
    try {
      const result = await request(`/${content.id}/content`, {
        method: 'PUT',
        body: JSON.stringify({ title: content.title, topics: content.topics, _pendingRequestId: content._pendingRequestId, _pendingRevision: content._pendingRevision }),
      });
      commitRichTextUploads();
      if (result.data?.status === 'pending') {
        if (result.data.draft) setContent({ ...content, ...result.data.draft, id: content.id });
      } else {
        contentDraft.clearSaved(content);
        setContent(result.data);
        await load();
      }
      setContentMessage(result.message);
    } catch (error) {
      setContentMessage(error instanceof Error ? error.message : 'Unable to save content.');
    } finally { setContentBusy(false); }
  }
  const pageTitle = workspace === 'categories' ? 'Masala Categories' : 'Masala Content';
  const savedCategories = items.filter(item => /^[a-f\d]{24}$/i.test(item.id ?? '') && !item.hidden);
  return <div className={workspace === 'content' ? 'masala-admin masala-admin-content' : 'masala-admin'}><StandaloneAdminNav active={pageTitle} /><main className="masala-workspace">
    <header><div><small>MASALA</small><h1>{pageTitle}</h1><p>{workspace === 'categories' ? 'Import a default category or create a new one.' : 'Select a saved category to edit its parts and pages.'}</p></div></header>
    {workspace === 'categories' ? <>
    {message && <p className='message' role='status'>{message}</p>}
    {form.id && /^[a-f\d]{24}$/i.test(form.id) && !form.hidden && (
      <p className='message'>
        <a href={`/masala/content?category=${encodeURIComponent(form.id)}`}>Open {form.title} in Masala Content</a>
      </p>
    )}
    {categoriesError && <p className='message' role='alert'>{categoriesError}</p>}
    <div className='layout'>
    <form className='panel form' onSubmit={saveCategory}>
      <div className='panelHead'><div><small>{form.id ? 'EDIT CATEGORY' : 'NEW CATEGORY'}</small><h2>{form.id ? form.title || 'Edit Mas’ala' : 'Add or import category'}</h2></div><button disabled={busy || uploadingIcon} type='submit'>{busy ? 'Saving...' : 'Save category'}</button></div>
      <div className='categoryLivePreview'><small>WEBSITE CARD PREVIEW</small><div><i>{form.customIcon?.trim() ? (/^https?:\/\//i.test(form.customIcon.trim()) ? <img src={form.customIcon.trim()} alt='' width={30} height={30} /> : <span>{form.customIcon}</span>) : <DeenIcon name={ICON_CHOICES.find(icon => icon.value === form.icon)?.preview || 'Quran'} size={28} />}</i><span><strong>{form.title || 'Your category name'}</strong><small>{LANGUAGES.find(item => item.code === form.language)?.label || form.language}</small></span><b>›</b></div><em className={form.published ? 'published' : ''}>{form.published ? 'Published' : 'Draft'}</em></div>
      <button type='button' disabled={busy || uploadingIcon} onClick={async () => {
        if ((form.id || form.title) && !await adminConfirm('Start a new category? Unsaved changes will be cleared.')) return;
        setForm({ ...empty(), language: form.language, categoryKey: 'custom' }); setMessage('Enter the category details, then save it.');
      }}>+ Add new category</button>
      <label>Website category<select required value={form.categoryKey || (MASALA_CATEGORIES.includes(form.title) ? form.title : 'custom')} onChange={e => {
        const key = e.target.value;
        if (key === 'custom') { setForm({ ...empty(), language: form.language, categoryKey: 'custom' }); return; }
        const existing = items.find(item => item.language === form.language && (item.categoryKey === key || item.title === key));
        if (existing) { setForm(structuredClone(existing)); setMessage('Editing existing category: ' + key); }
        else setForm({ ...empty(), language: form.language, categoryKey: key, title: key });
      }}><option value='custom'>New / custom category</option>{MASALA_CATEGORIES.map(name => <option key={name} value={name}>{name}</option>)}</select><small>Select a default category to import, or create a custom category.</small></label>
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
      <div className='publication-settings'><label>Language <small>{LANGUAGES.length} available</small><button type='button' className='languagePicker' onClick={() => { setLanguageSearch(''); setLanguageOpen(true); }}><i>{form.language.toUpperCase()}</i><span><b>{LANGUAGES.find(l => l.code === form.language)?.label || form.language}</b><small>Select content language</small></span><strong>›</strong></button></label><label>Display order<input type='number' value={form.order} onChange={e => (sectionDraft.markChanged(), setForm({ ...form, order: Number(e.target.value) }))} /></label><PublicationTargets value={(form as typeof form & { publicationTargets?: PublicationTarget[] }).publicationTargets} published={form.published !== false} onChange={publicationTargets => { sectionDraft.markChanged(); setForm(current => ({ ...current, publicationTargets, published: publicationTargets.length > 0 })); }} /></div>
      <footer><button type='button' disabled={busy || uploadingIcon} onClick={async () => { if (await adminConfirm('Clear this editor and start a new category?')) { setForm(empty()); setMessage(''); } }}>New category</button><SectionDraftControls draft={sectionDraft}/><button disabled={busy || uploadingIcon} type='submit'>{busy ? 'Saving…' : 'Save category'}</button>{form.id && <button disabled={busy || uploadingIcon} type='button' className='delete-category' onClick={async () => { if (!await adminConfirm('Delete this category, topics and parts?')) return; setBusy(true); try { await request(`/${form.id}`, { method: 'DELETE' }); setForm(empty()); await load(); } catch(e) { setMessage(e instanceof Error ? e.message : 'Delete failed'); } finally { setBusy(false); } }}>Delete category</button>}</footer>
    </form>
    <section className='panel library'><div className='existingIconManager'><div className='categoryManagerHead'><div><small className='sectionEyebrow'>WEBSITE CATEGORIES</small><h2>Manage category cards</h2></div><button type='button' className='addCard' disabled={busy || uploadingIcon} onClick={()=>{setForm({...empty(),language:form.language,categoryKey:'custom'});window.scrollTo({top:0,behavior:'smooth'});}}>+ Add category</button></div><p>Edit the category cards shown on the website.</p><div className='managedCardGrid'>{MASALA_CATEGORIES.map((key,index)=>{
const existing=items.find(item=>item.language===form.language&&(item.categoryKey===key||item.title===key));
const card=existing||{...empty(),language:form.language,categoryKey:key,title:key,published:true};
return <article className='managedIconCard' key={key}><div className='managedCardTop'><i>{card.customIcon ? (/^https?:\/\//i.test(card.customIcon)?<img src={card.customIcon} alt='' width={28} height={28}/>:<span>{card.customIcon}</span>):<DeenIcon name={ICON_CHOICES.find(icon=>icon.value===card.icon)?.preview||ICON_CHOICES[index]?.preview||'Quran'} size={25}/>}</i><span className={card.hidden?'cardStatus removed':'cardStatus'}>{card.hidden?'Hidden':existing?(card.published?'Published':'Draft'):'Default'}</span></div><h3>{card.title}</h3><small>{form.language.toUpperCase()}</small><div className='managedCardActions'><button type='button' disabled={busy||uploadingIcon} onClick={()=>{if (!existing) { void importCategory(key); return; } setForm({...structuredClone(card),hidden:false});setMessage('Editing '+card.title);window.scrollTo({top:0,behavior:'smooth'});}}>{existing ? 'Edit card & icon' : 'Import category'}</button><button type='button' className='removeCard' disabled={busy||uploadingIcon||card.hidden} onClick={async()=>{if(!await adminConfirm('Hide '+card.title+' from the website? Existing content will be kept.'))return;setBusy(true);try{const result = await saveCategoryRecord({...card,hidden:true,published:true});await load();setMessage(result.data?.status === 'pending' ? result.message : 'Category hidden from website. Edit and save to restore.');}catch(e){setMessage(e instanceof Error?e.message:'Unable to remove card')}finally{setBusy(false)}}}>Hide</button></div></article>})}</div></div><small>SAVED CATEGORIES</small><h2>Categories ({items.length})</h2><select aria-label='Filter library by language' value={libraryLanguage} onChange={e => setLibraryLanguage(e.target.value)}><option value=''>All languages</option>{LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}</select><input aria-label='Search categories' placeholder='Search categories…' value={filter} onChange={e => setFilter(e.target.value)} />{items.filter(item => !item.hidden && (!libraryLanguage || item.language === libraryLanguage) && item.title.toLowerCase().includes(filter.toLowerCase())).map(item => <div className='categoryEntry' key={item.id}><button className={form.id === item.id ? 'categoryCard selected' : 'categoryCard'} key={item.id} onClick={() => { setForm(structuredClone(item)); setMessage('Editing: ' + item.title); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><strong>{item.title}</strong><small>{LANGUAGES.find(l => l.code === item.language)?.label || item.language} · · {item.published ? 'Published' : 'Draft'}</small><span className='editLabel'>Edit category</span></button><button type='button' className='categoryDelete' disabled={busy || uploadingIcon} onClick={() => void deleteCategory(item)}>Delete</button></div>)}{!items.length && <p>No categories yet. Create your first category.</p>}</section>
    </div>
    </> : <form className='panel form masala-content-form' onSubmit={saveContent} aria-busy={contentBusy}>
      <div className='masala-content-controls'>
        <label htmlFor='masala-content-category'>Select category
          <select id='masala-content-category' value={content?.id ?? ''} disabled={contentBusy || categoriesLoading || !savedCategories.length} onChange={event => void selectContent(event.target.value)}>
            <option value='' disabled>{categoriesLoading ? 'Loading categories…' : 'Choose a saved category'}</option>
            {savedCategories.map(item => <option key={item.id} value={item.id}>{item.title} ({LANGUAGES.find(language => language.code === item.language)?.label || item.language})</option>)}
          </select>
        </label>
        <button type='submit' disabled={!content || contentBusy}>{content && contentBusy ? 'Please wait…' : 'Save content'}</button>
      </div>
      {categoriesError ? <div role='alert'><p>{categoriesError}</p><button type='button' onClick={() => void load()}>Try again</button></div>
        : !categoriesLoading && !savedCategories.length && <p>No saved categories yet. <a href='/masala/categories'>Import or create a category</a>.</p>}
      {contentMessage && <p className='message' role='status'>{contentMessage}</p>}
      {content ? <fieldset disabled={contentBusy} className='masala-content-editor'>
      {content.topics.map((topic, ti) => <section className='topicPanel' key={topic.id}>
        {content.topics.length > 1 && <h3>{topic.title}</h3>}
        <MasalaPartEditor key={content.id + ':' + topic.id}
          parts={topic.parts}
          api={API}
          token={typeof window === 'undefined' ? '' : sessionStorage.getItem('deenislam_admin_token') || ''}
          recordId={`${content.id}:${topic.id}`}
          onMessage={setContentMessage}
          onChange={parts => editTopics(topics => { topics[ti].parts = parts; })}
        />
      </section>)}

        <footer><SectionDraftControls draft={contentDraft} /></footer>
      </fieldset> : contentBusy ? <p role='status'>Loading parts…</p> : (
        <div className='masala-qa-editor masala-qa-unselected'>
          <section className='masala-qa-parts' aria-label='Parts'>
            <div className='masala-qa-toolbar'><h3>Parts</h3><button type='button' disabled>+ Add part</button></div>
            <p>Select a category to load its parts.</p>
          </section>
          <section className='masala-qa-fields' aria-label='Question and answer'>
            <h2>Question and answer</h2>
            <p>Choose a category, then add a part. Each part appears as a question on the website and can contain several answer pages.</p>
            {!categoriesLoading && !savedCategories.length && !categoriesError && <a href='/masala/categories'>Import a Masala category</a>}
          </section>
        </div>
      )}
    </form>}
    </main>
    {workspace === 'categories' && languageOpen && <div className='languageBackdrop' onClick={() => setLanguageOpen(false)}><div className='languageDialog' role='dialog' aria-modal='true' aria-labelledby='masala-language-title' onClick={e => e.stopPropagation()} onKeyDown={e => { if(e.key === 'Escape') setLanguageOpen(false); }}>
      <button className='languageClose' type='button' aria-label='Close language selector' onClick={() => setLanguageOpen(false)}>×</button>
      <small className='languageEyebrow'>MAS’ALA CONTENT</small><h2 id='masala-language-title'>Select Language</h2><p className='languageCount'>{LANGUAGES.length} languages available</p>
      <label className='languageSearchBox'><span>⌕</span><input autoFocus aria-label='Search languages' placeholder='Search language or code...' value={languageSearch} onChange={e => setLanguageSearch(e.target.value)} /></label>
      <div className='languageOptions'>{LANGUAGES.filter(l => `${l.label} ${l.code}`.toLowerCase().includes(languageSearch.toLowerCase())).map(l => {
        const uploaded = items.filter(item => item.language === l.code).length;
        return <button type='button' key={l.code} aria-pressed={form.language === l.code} className={form.language === l.code ? 'selected' : ''} onClick={() => { (sectionDraft.markChanged(), setForm({ ...form, language: l.code })); setLanguageOpen(false); }}><i>{l.code.toUpperCase()}</i><span><b>{l.label}</b><small>{uploaded ? `${uploaded} uploaded ${uploaded === 1 ? 'category' : 'categories'}` : 'Not uploaded yet'}</small></span><em>{form.language === l.code ? '✓' : ''}</em><strong>›</strong></button>;
      })}{!LANGUAGES.some(l => `${l.label} ${l.code}`.toLowerCase().includes(languageSearch.toLowerCase())) && <p className='languageEmpty'>No matching languages</p>}</div>
    </div></div>}</div>;
}



