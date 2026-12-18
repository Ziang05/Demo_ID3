import React from 'react';
import { createRoot } from 'react-dom/client';
import { App, AppErrorBoundary } from './app/app.tsx';
import './styles/index.css';
import './styles/visualization.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing root element');
createRoot(root).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </React.StrictMode>,
);
