import React, { Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import Home from '../../web/app/page';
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
createRoot(document.getElementById('root')!).render(
  <DesktopErrorBoundary><Home /></DesktopErrorBoundary>,
);
