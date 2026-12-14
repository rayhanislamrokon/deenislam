"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, LockKeyhole, MessageCircleQuestion, RefreshCw, Send } from "lucide-react";
import "./islamic-questions.css";

type Question = { id: string; question: string; answer: string };
const api = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "") + "/api/islamic-questions";
const token = () => localStorage.getItem("deen_islam_auth_token_v2") || "";

async function request(path: string, init?: RequestInit) {
  const response = await fetch(api + path, { cache: "no-store", ...init });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(body.message || "Unable to load Islamic Questions."), { status: response.status });
  return body;
}

export function IslamicQuestions({ language }: { language: string }) {
  const bn = /^bn(?:[-_]|$)/i.test(language);
  const [signedIn, setSignedIn] = useState(false);
  const [question, setQuestion] = useState("");
  const [tab, setTab] = useState<"mine" | "public">("public");
  const [items, setItems] = useState<Question[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => { if (token()) setTab("mine"); }, []);
  useEffect(() => {
    const controller = new AbortController();
    setItems([]);
    setNext(null);
    setLoading(true);
    setError("");
    request("/" + tab, {
      signal: controller.signal,
      headers: tab === "mine" ? { Authorization: "Bearer " + token() } : {},
    }).then(body => {
      if (!controller.signal.aborted) {
        if (tab === "mine") setSignedIn(true);
        setItems(body.data);
        setNext(body.next);
      }
    }).catch(error => {
      if (controller.signal.aborted) return;
      if (tab === "mine" && error.status === 401) {
        setSignedIn(false);
        setTab("public");
      } else setError(error.message);
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [tab, refresh]);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setError("");
    setStatus("");
    try {
      await request("", {
        method: "POST",
        headers: { Authorization: "Bearer " + token(), "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      setQuestion("");
      setTab("mine");
      setRefresh(value => value + 1);
      setStatus(bn ? "প্রশ্ন জমা হয়েছে। উত্তর এখানে দেখতে পাবেন।" : "Question submitted. Your reply will appear here.");
    } catch (error) {
      if (error instanceof Error && "status" in error && error.status === 401) {
        setSignedIn(false);
        setTab("public");
      }
      setError(error instanceof Error ? error.message : "Unable to submit your question.");
    } finally { setSending(false); }
  }

  async function more() {
    if (!next || loading) return;
    setLoading(true);
    try {
      const body = await request("/" + tab + "?before=" + encodeURIComponent(next), {
        headers: tab === "mine" ? { Authorization: "Bearer " + token() } : {},
      });
      setItems(current => [...current, ...body.data]);
      setNext(body.next);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to load more questions.");
    } finally { setLoading(false); }
  }

  return <div className="islamic-questions">
    <header><div><h1>{bn ? "ইসলামিক প্রশ্নোত্তর" : "Islamic Questions"}</h1>
      <p>{bn ? "ব্যক্তিগতভাবে প্রশ্ন করুন এবং আপনার অ্যাকাউন্টে উত্তর পড়ুন।" : "Ask privately and read your reply in your account."}</p></div>
    </header>
    <div className="islamic-questions-layout">
    <div className="islamic-questions-compose">
    {signedIn ? <form onSubmit={send}>
      <label className="islamic-questions-form-title" htmlFor="islamic-question"><MessageCircleQuestion size={23} aria-hidden="true" />{bn ? "আপনার প্রশ্ন" : "Your question"}</label>
      <textarea id="islamic-question" placeholder={bn ? "আপনার প্রশ্নটি লিখুন…" : "Write your question…"} required minLength={10} maxLength={4000} value={question} onChange={event => setQuestion(event.target.value)} />
      <p className="islamic-questions-count">{question.length.toLocaleString(bn ? "bn" : "en")} / {(4000).toLocaleString(bn ? "bn" : "en")}</p>
      <p className="islamic-questions-privacy"><LockKeyhole size={16} aria-hidden="true" />{bn ? "প্রশ্ন ব্যক্তিগত। প্রকাশিত কপি থেকে আপনার পরিচয় মুছে দেওয়া হবে।" : "Your question is private. Any published copy will omit identifying details."}</p>
      <button type="submit" disabled={sending || question.trim().length < 10}><Send size={16} aria-hidden="true" />{sending ? (bn ? "জমা হচ্ছে…" : "Submitting…") : (bn ? "প্রশ্ন জমা দিন" : "Submit question")}</button>
    </form> : <div className="islamic-questions-signin">
      <span className="islamic-questions-lock"><LockKeyhole size={22} aria-hidden="true" /></span>
      <h2>{bn ? "ব্যক্তিগতভাবে প্রশ্ন করুন" : "Ask a private question"}</h2>
      <p>{bn ? "প্রশ্ন জমা দিতে ও উত্তর পড়তে আপনার অ্যাকাউন্টে সাইন ইন করুন।" : "Sign in to submit a question and read your reply."}</p>
      <a href="/profile">{bn ? "সাইন ইন করুন" : "Sign in"} <ArrowRight size={16} aria-hidden="true" /></a>
    </div>}
    {status && <p className="islamic-questions-feedback" role="status">{status}</p>}
    {error && <p className="islamic-questions-feedback" role="alert">{error}</p>}
    </div>
    <section className="islamic-questions-list" aria-label={bn ? "প্রশ্ন তালিকা" : "Questions list"}>
      <div className="islamic-questions-tabs">
        {signedIn && <button type="button" disabled={loading && items.length > 0} aria-pressed={tab === "mine"} onClick={() => setTab("mine")}>{bn ? "আমার প্রশ্ন" : "My questions"}</button>}
        {signedIn ? <button type="button" disabled={loading && items.length > 0} aria-pressed={tab === "public"} onClick={() => setTab("public")}>{bn ? "প্রকাশিত প্রশ্নোত্তর" : "Published Q&A"}</button>
          : <h2 className="islamic-questions-list-title"><MessageCircleQuestion size={20} aria-hidden="true" />{bn ? "প্রকাশিত প্রশ্নোত্তর" : "Published Q&A"}</h2>}
        <button className="islamic-questions-refresh" type="button" disabled={loading} onClick={() => setRefresh(value => value + 1)} aria-label={bn ? "রিফ্রেশ" : "Refresh"}><RefreshCw size={16} aria-hidden="true" /></button>
      </div>
      {loading && <p role="status">{bn ? "লোড হচ্ছে…" : "Loading questions…"}</p>}
      {!loading && !error && items.length === 0 && <div className="islamic-questions-empty"><MessageCircleQuestion size={30} aria-hidden="true" /><p>{bn ? "এখনো কোনো প্রশ্ন নেই।" : tab === "mine" ? "You haven’t asked a question yet." : "No published questions yet."}</p></div>}
      {items.map(item => <article key={item.id}>
        <div className="islamic-questions-entry">
          <span>{bn ? "প্রশ্ন" : "Question"}</span>
          <h2>{item.question}</h2>
        </div>
        {item.answer ? <div className="islamic-questions-answer islamic-questions-entry">
          <span>{bn ? "উত্তর" : "Answer"}</span>
          <p>{item.answer}</p>
        </div> : <p className="islamic-questions-pending">{bn ? "উত্তরের অপেক্ষায়" : "Awaiting reply"}</p>}
      </article>)}
      {next && <button type="button" disabled={loading} onClick={() => void more()}>{bn ? "আরও দেখুন" : "Load more"}</button>}
    </section>
    </div>
  </div>;
}
