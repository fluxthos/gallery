import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'design-system/styles.css';
import { SettingsProvider } from './settings/SettingsContext';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SettingsProvider>
      <App />
    </SettingsProvider>
  </StrictMode>,
);
