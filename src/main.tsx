import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AtheliaLanding } from './athelia';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Add contactEmail="hello@yourdomain.com" to show the contact links. */}
    <AtheliaLanding />
  </StrictMode>
);
