"use client";
import "./SiteFooter.css";

import React, { useState } from "react";
import {
  BookOpen,
  Boxes,
  CircleHelp,
  FileText,
  GraduationCap,
  Home,
  Landmark,
  LibraryBig,
  Mail,
  MapPin,
  Phone,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  UsersRound,
} from "lucide-react";

interface SiteFooterProps {
  navigate: (feature: string) => void;
  act: (text: string) => void;
}
const quick = [
  [Home, "Home", "Home"],
  [BookOpen, "Quran", "Quran"],
  [Landmark, "Prayer Times", "Prayer Times"],
  [LibraryBig, "Hadith", "Hadith"],
  [Sparkles, "Islamic AI", "Islamic AI"],
  [Boxes, "Books", "Islamic Books"],
] as const;
const company = [
  [Users, "About Us"],
  [Settings, "Features"],
  [FileText, "Blogs"],
  [GraduationCap, "Scholars"],
  [Users, "Community"],
  [UsersRound, "Deen Islam Team"],
] as const;
const support = [
  [CircleHelp, "Help Center"],
  [Mail, "Contact"],
  [ShieldCheck, "Privacy Policy"],
  [FileText, "Terms & Conditions"],
] as const;

const stores = {
  google: {
    name: "Google Play",
    href: "https://play.google.com/store/apps/details?id=com.digitalnexgen.deenislam",
    icon: <><path fill='#34a853' d='M3 2v20l11-10z' /><path fill='#4285f4' d='m3 2 14 7-3 3z' /><path fill='#ea4335' d='m3 22 14-7-3-3z' /><path fill='#fbbc04' d='m17 9 5 3-5 3-3-3z' /></>,
  },
  microsoft: {
    name: "Microsoft Store",
    href: "https://apps.microsoft.com/detail/9ndq1tl405rw?hl=en-GB&gl=BD",
    icon: <><path fill='#f25022' d='M2 2h9v9H2z' /><path fill='#7fba00' d='M13 2h9v9h-9z' /><path fill='#00a4ef' d='M2 13h9v9H2z' /><path fill='#ffb900' d='M13 13h9v9h-9z' /></>,
  },
  apple: {
    name: "Apple App Store",
    href: null,
    icon: <><rect x='1' y='1' width='22' height='22' rx='5' fill='#0878e8' /><path d='m8 6 7 12M15 6 8 18M5 14h14' fill='none' stroke='#fff' strokeWidth='1.8' strokeLinecap='round' /></>,
  },
};

export function SiteFooter({ navigate, act }: SiteFooterProps) {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const subscribe = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim()))
      return act("Please enter a valid email address");
    setSubmitting(true);
    try {
      const api = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "");
      const response = await fetch(api + "/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), source: "web" }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "Unable to subscribe.");
      act(body.message || "Thank you for subscribing to the Deen Islam newsletter!");
      setEmail("");
    } catch (error) {
      act(error instanceof Error ? error.message : "Unable to subscribe right now.");
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <footer id='deen-site-footer' className='site-footer footer-live footer-responsive' role='contentinfo'>
      <img
        className='site-footer-original'
        src='/images/deen-islam-footer-background.png?v=blank-clear'
        alt=''
        draggable={false}
      />
      <div className='footer-live-content'>
        <section className='footer-about'>
          <button className='footer-brand' onClick={() => navigate("Home")}>
            <img src='/images/sidebar-logo-reference.png' alt='' />
            <strong>Deen Islam</strong>
          </button>
          <p>
            <strong>Deen Islam</strong> is a complete Islamic lifestyle app designed to help Muslims
            stay connected with Islam in their everyday lives. The app brings essential Islamic
            knowledge, worship tools, and daily guidance together in one simple, clean, modern, and
            user-friendly platform.
          </p>
          <p>
            Users can read and listen to the <strong>Holy Quran</strong>, explore <strong>Hadith, Tafsir, Fiqh, Aqidah, Seerah, Islamic history, and Islamic books</strong>, check accurate daily prayer times, find the <strong>Qibla direction</strong>, use a digital <strong>Tasbih</strong>, and follow daily Islamic tasks and activities to build better habits.
          </p>
          <p>
            Deen Islam also provides <strong>Daily Ayah, Hadith of the Day</strong>, prayer reminders,
            Hijri date information, Ramadan Sehri and Iftar times, Islamic events, and useful reminders for daily life.
          </p>
          <p>
            With easy navigation and a beautiful modern design, Deen Islam makes Islamic learning and daily practice easier. It aims to become a trusted digital companion for Muslims who want to increase their knowledge, improve their worship, build good Islamic habits, and stay connected with their faith anytime and anywhere.
          </p>
          <nav className='footer-socials' aria-label='Follow Deen Islam'>
            <a href='https://www.facebook.com/DeenIslamMuslimGuide' target='_blank' rel='noreferrer' aria-label='Facebook'>
              <svg viewBox='0 0 24 24' fill='currentColor' aria-hidden='true'><path d='M14 22v-9h3l.5-4H14V7c0-1.2.4-2 2-2h2V1.5A24 24 0 0 0 15 1c-3 0-5 1.8-5 5v3H7v4h3v9h4Z' /></svg>
            </a>
            <a href='https://www.instagram.com/deenislammuslimguide/' target='_blank' rel='noreferrer' aria-label='Instagram'>
              <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' aria-hidden='true'><rect x='3' y='3' width='18' height='18' rx='5' /><circle cx='12' cy='12' r='4' /><circle cx='17.5' cy='6.5' r='1' fill='currentColor' stroke='none' /></svg>
            </a>
            <a href='https://www.youtube.com/channel/UCbeLmOHAin8IKQE8bVF7nag' target='_blank' rel='noreferrer' aria-label='YouTube'>
              <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' aria-hidden='true'><rect x='2' y='5' width='20' height='14' rx='4' /><path d='m10 9 6 3-6 3Z' fill='currentColor' stroke='none' /></svg>
            </a>
            <a href='https://x.com/DeenIslampath' target='_blank' rel='noreferrer' aria-label='X'>
              <svg viewBox='0 0 24 24' fill='currentColor' aria-hidden='true'><path d='M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.6 5.5 22H2.3l8.2-9.4L.8 2h6.5l4.5 6.8L18.9 2ZM17.8 20h1.7L6.3 4H4.5l13.3 16Z' /></svg>
            </a>
            <a href='https://www.linkedin.com/company/deen-islam-muslim-guide-and-path' target='_blank' rel='noreferrer' aria-label='LinkedIn'>
              <svg viewBox='0 0 24 24' fill='currentColor' aria-hidden='true'><path d='M5 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm-2 2h4v11H3zm7 0h4v1.5a4 4 0 0 1 7 2.7V21h-4v-6a1.5 1.5 0 0 0-3 0v6h-4z' /></svg>
            </a>
            <a href='https://www.threads.com/@deenislammuslimguide' target='_blank' rel='noreferrer' aria-label='Threads'>
              <svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><path d='M20 8c-1.1-4-3.8-6-8-6-5.9 0-9 3.7-9 10s3.1 10 9 10c4.8 0 8-2.7 8-6.1 0-3.1-2.6-5-6.6-5-3.1 0-5.1 1.2-5.1 3.3 0 1.6 1.3 2.7 3.1 2.7 2.8 0 4.2-2.3 4.2-5.5 0-3-1.4-4.9-3.9-4.9-1.6 0-2.7.7-3.5 1.7' /></svg>
            </a>
          </nav>
        </section>
        <FooterColumn title='Quick Links' store='google'>
          {quick.map(([Icon, label, target]) => (
            <button key={label} onClick={() => navigate(target)}>
              <i>
                <Icon />
              </i>
              {label}
            </button>
          ))}
        </FooterColumn>
        <FooterColumn title='Company' store='microsoft'>
          {company.map(([Icon, label]) => (
            <button
              key={label}
              onClick={() => navigate(label)}
            >
              <i>
                <Icon />
              </i>
              {label}
            </button>
          ))}
        </FooterColumn>
        <FooterColumn title='Support' store='apple'>
          {support.map(([Icon, label]) => (
            <button key={label} onClick={() => navigate(label)}>
              <i>
                <Icon />
              </i>
              {label}
            </button>
          ))}
        </FooterColumn>
        <div className='footer-mobile-stores' role='group' aria-label='App stores'>
          <StoreBadge store='google' />
          <StoreBadge store='microsoft' />
          <StoreBadge store='apple' />
        </div>
        <section className='footer-contact'>
          <h2>Contact Us</h2>
          <a href='mailto:info@deenislam.com'>
            <Mail />
            <span>info@deenislam.com</span>
          </a>
          <a href='tel:+8801403502779'>
            <Phone />
            <span>+880 1403502779</span>
          </a>
          <a
            href='https://www.google.com/maps/search/?api=1&query=Dhaka%2C%20Bangladesh'
            target='_blank'
            rel='noreferrer'
          >
            <MapPin />
            <span>Dhaka, Bangladesh</span>
          </a>
          <div className='footer-newsletter'>
            <h2>Newsletter</h2>
            <p>
              Get the latest Islamic content, updates and resources straight to
              your inbox.
            </p>
            <form onSubmit={subscribe}>
              <input
                type='email'
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder='Enter your email address'
                aria-label='Newsletter email address'
              />
              <button type='submit' disabled={submitting}>
                {submitting ? "Subscribing..." : "Subscribe →"}
              </button>
            </form>
          </div>
          <div className='footer-support-hours'>
            <span>⚡ <strong>24/7 Global Support:</strong> info@deenislam.com</span>
            <span>📖 <strong>Authentic &amp; Verified:</strong> Al-Quran &amp; Sahih Hadith</span>
          </div>
        </section>
      </div>
      <small className='footer-copyright'>
        © {new Date().getFullYear()} Deen Islam. All rights reserved.
      </small>
    </footer>
  );
}

function FooterColumn({
  title,
  children,
  store,
}: {
  title: string;
  children: React.ReactNode;
  store: keyof typeof stores;
}) {
  return (
    <section className='footer-column'>
      <h2>{title}</h2>
      <nav>{children}</nav>
      <div className='footer-store'>
        <StoreBadge store={store} />
      </div>
    </section>
  );
}

function StoreBadge({ store }: { store: keyof typeof stores }) {
  const { name, href, icon } = stores[store];
  const badge = <><svg viewBox='0 0 24 24' aria-hidden='true'>{icon}</svg><span>{name}</span></>;
  return href ? (
    <a className='footer-store-badge' href={href} target='_blank' rel='noreferrer'>{badge}</a>
  ) : (
    <span className='footer-store-badge'>{badge}</span>
  );
}
