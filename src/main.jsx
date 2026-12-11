import '@fontsource-variable/cormorant-garamond';
import '@fontsource-variable/jost';
// Hindi text. Each font only downloads when Devanagari letters are on screen.
import '@fontsource-variable/noto-sans-devanagari';
import '@fontsource-variable/noto-serif-devanagari';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from '@/app/App';
import { i18nReady } from '@/i18n';
import '@/styles/index.css';

// Wait for the chosen language's common words, so the first screen never
// flashes in the wrong language.
await i18nReady;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
