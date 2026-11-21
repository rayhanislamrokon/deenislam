import React, { Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import Home from '../../web/app/page';
import NotificationArticle from '../../web/app/notification/[id]/page';
import '@fontsource-variable/geist';
import '@fontsource-variable/lora';
import '@fontsource/noto-sans-bengali/400.css';
import '@fontsource/noto-sans-bengali/700.css';
import '@fontsource/noto-naskh-arabic/400.css';
import '@fontsource/noto-naskh-arabic/700.css';
import '../../web/app/globals.css';
import '../../shared/rich-content.css';
import '../../web/app/components/masala-reader.css';
import './desktop.css';

class DesktopErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error) { console.error('[desktop] Renderer failed:', error); }
  render() {
    if (this.state.failed) return <main className="desktop-error" role="alert">
      <img src="/deen-islam-app-icon.png" alt="Deen Islam" />
      <h1>Deen Islam could not display this page</h1>
      <p>Please reopen the home page and try again.</p>
      <a href="/">Open Home</a>
    </main>;
    return this.props.children;
  }
}

// This is a bundled React application. It does not load the website's HTML,
// server layout, advertising scripts, analytics tags or Next.js runtime.
// Chromium on Windows does not always implement Web Share. Keep the shared
// page's Share actions useful without exposing a privileged renderer bridge.
if (!navigator.share) {
  Object.defineProperty(navigator, 'share', { value: async (data: ShareData) => {
    const publicUrl = data.url?.replace(/^deen:\/\/app(?=\/|$)/, 'https://deenislam.app');
    const text = [data.title, data.text, publicUrl].filter(Boolean).join('\n');
    if (!text) throw new TypeError('There is no text or link to share.');
    await navigator.clipboard.writeText(text);
    const status = document.createElement('div');
    status.className = 'desktop-share-status';
    status.setAttribute('role', 'status');
    status.textContent = 'Copied — paste into the app you want to share with.';
    document.body.append(status);
    window.setTimeout(() => status.remove(), 3500);
  } });
}
// All content routes use the shared web workspace. Notification articles are
// separate web pages and need their own entry in the bundled application.
const notice = window.location.pathname.match(/^\/notification\/([^/]+)\/?$/);
const params = notice ? Promise.resolve({ id: decodeURIComponent(notice[1]) }) : null;
const initialFeatureSlug = window.location.pathname.split('/').filter(Boolean)[0];
createRoot(document.getElementById('root')!).render(
  <DesktopErrorBoundary>{params
    ? <NotificationArticle params={params} />
    : <Home initialFeatureSlug={initialFeatureSlug} />}</DesktopErrorBoundary>,
);
