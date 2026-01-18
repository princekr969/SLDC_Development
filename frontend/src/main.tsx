import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import Router from './Router.tsx';
import { AuthProvider } from './context/authContext.tsx';
import { ThemeProvider } from '@/context/themeContext.tsx';
import { ZoneMapProvider } from '@/context/zoneMapContext.tsx';
import { Toaster } from '@/components/ui/toaster.tsx';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <ZoneMapProvider>
        <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
          <Router />
          <Toaster />
        </ThemeProvider>
      </ZoneMapProvider>
    </AuthProvider>
  </React.StrictMode>
);
