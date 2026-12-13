"use client";

import { useState } from "react";
import "./MasalaPartEditor.css";
import { adminConfirm } from "../components/adminDialog";
import RichTextEditor from "../islamic-lifestyle/RichTextEditor";

export type MasalaAnswerPage = { number: number; markdown?: string; text?: string };
export type MasalaPart = { id: string; title: string; description?: string; content: string; reference: string; pages?: MasalaAnswerPage[] };

function answerPages(part: MasalaPart): MasalaAnswerPage[] {
  return part.pages?.length ? part.pages : [{ number: 1, markdown: part.content }];
}

export default function MasalaPartEditor({ parts, api, token, recordId, onChange, onMessage }: {
  parts: MasalaPart[];
  api: string;
  token: string;
  recordId: string;
  onChange: (parts: MasalaPart[]) => void;
  onMessage: (message: string) => void;
}) {
  const [activeId, setActiveId] = useState(parts[0]?.id);
  const [pageIndex, setPageIndex] = useState(0);
  const firstPart: MasalaPart = { id: `${recordId}:first-part`, title: '', content: '', reference: '' };
  const active = parts.find(part => part.id === activeId) ?? parts[0] ?? firstPart;
  const hasSavedPart = parts.length > 0;
  const pages = answerPages(active);
  const currentPage = Math.min(pageIndex, Math.max(pages.length - 1, 0));

  function update(patch: Partial<MasalaPart>) {
    if (!hasSavedPart) {
      onChange([{ ...active, ...patch }]);
      setActiveId(active.id);
      return;
    }
    onChange(parts.map(part => part.id === active.id ? { ...part, ...patch } : part));
  }

  function savePages(next: MasalaAnswerPage[]) {
    const numbered = next.map((page, index) => ({ ...page, number: index + 1 }));
    update({ pages: numbered, content: numbered.map(page => page.markdown || page.text || '').join('\n\n') });
  }

  function addPart() {
    const id = crypto.randomUUID();
    onChange([...parts, { id, title: '', description: '', content: '', reference: '', pages: [{ number: 1, markdown: '' }] }]);
    setActiveId(id);
    setPageIndex(0);
  }

  function movePart(direction: number) {
    const previousIndex = parts.findIndex(part => part.id === active?.id);
    const target = previousIndex + direction;
    if (previousIndex < 0 || target < 0 || target >= parts.length) return;
    const next = [...parts];
    [next[previousIndex], next[target]] = [next[target], next[previousIndex]];
    onChange(next);
  }

  return (
    <div className='masala-qa-editor'>
      <section className='masala-qa-parts' aria-label='Parts'>
        <div className='masala-qa-toolbar'><h3>Parts</h3><button type='button' onClick={addPart}>+ Add part</button></div>
        <label>
          Select part
          <select value={active.id} disabled={!hasSavedPart} onChange={event => { setActiveId(event.target.value); setPageIndex(0); }}>
            {!hasSavedPart && <option value={firstPart.id}>Part 1 — New question</option>}
            {parts.map((part, index) => <option key={part.id} value={part.id}>Part {index + 1} — {part.title || 'Untitled question'}</option>)}
          </select>
        </label>
      </section>
      <section className='masala-qa-fields' aria-label='Question and answer'>
        <div className='masala-qa-toolbar'>
          <h3>Part {hasSavedPart ? parts.indexOf(active) + 1 : 1}</h3>
          <div>
            <button type='button' disabled={!hasSavedPart || parts[0] === active} onClick={() => movePart(-1)}>Move up</button>
            <button type='button' disabled={!hasSavedPart || parts.at(-1) === active} onClick={() => movePart(1)}>Move down</button>
            <button type='button' disabled={!hasSavedPart} onClick={async () => {
              if (!await adminConfirm('Remove this part and all its answer pages?')) return;
              onChange(parts.filter(part => part.id !== active.id));
              setPageIndex(0);
            }}>Remove part</button>
          </div>
        </div>
        <label>Question<input required value={active.title} onChange={event => update({ title: event.target.value })} /></label>
        <label>Part description (optional)<textarea rows={3} maxLength={500} value={active.description || ''} onChange={event => update({ description: event.target.value })} /></label>
        <div className='masala-qa-toolbar'><h3>Answer editor</h3><button type='button' onClick={() => { savePages([...pages, { number: pages.length + 1, markdown: '' }]); setPageIndex(pages.length); }}>+ Add answer page</button></div>
        <nav className='masala-answer-pages' aria-label='Answer pages'>
          {pages.map((page, index) => <button type='button' key={page.number} aria-pressed={currentPage === index} onClick={() => setPageIndex(index)}>Page {index + 1}</button>)}
        </nav>
        <RichTextEditor
          key={`${active.id}:${currentPage}`}
          value={pages[currentPage]?.markdown || pages[currentPage]?.text || ''}
          onChange={html => savePages(pages.map((page, index) => index === currentPage ? { ...page, markdown: html, text: html } : page))}
          api={api}
          token={token}
          recordId={`${recordId}:${active.id}:page:${currentPage + 1}`}
          onMessage={onMessage}
          showPreviewTabs
        />
        {pages.length > 1 && <button type='button' onClick={async () => {
          if (!await adminConfirm(`Remove answer page ${currentPage + 1}?`)) return;
          savePages(pages.filter((_, index) => index !== currentPage));
          setPageIndex(Math.max(0, currentPage - 1));
        }}>Remove answer page</button>}
        <label>Reference (optional)<input value={active.reference} onChange={event => update({ reference: event.target.value })} /></label>
      </section>
    </div>
  );
}
