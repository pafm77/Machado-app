import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-700.css';
import '@fontsource/playfair-display/latin-500.css';
import './ui/theme.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { FeedbackProvider } from './ui/feedback';

// Remove a cache do service worker da versão anterior.
if ('caches' in window) void caches.delete('machados-family-v1');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <FeedbackProvider>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </FeedbackProvider>
  </StrictMode>,
);
