import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PingForm } from './PingForm';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PingForm />
  </StrictMode>,
);
