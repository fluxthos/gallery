import { StrictMode } from 'react';
import './thumbnail/yagaProbes'; // DEBUG:2026-08-25-relaunch-and-thumbnails
import { createRoot } from 'react-dom/client';
import 'design-system/styles.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
