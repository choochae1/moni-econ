import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { applySafeArea } from './platform.ts';

applySafeArea();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
