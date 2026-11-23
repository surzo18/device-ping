import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { PingForm } from './features/pings/PingForm';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PingForm />
  </StrictMode>,
);
