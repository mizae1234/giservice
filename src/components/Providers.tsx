'use client';

import React, { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider } from 'next-auth/react';
import { Toaster } from 'react-hot-toast';
import { useUiStore } from '@/store/uiStore';

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  const theme = useUiStore((state) => state.theme);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Avoid hydration mismatch by waiting for mount
  if (!mounted) {
    return (
      <SessionProvider>
        <QueryClientProvider client={queryClient}>
          <div className="invisible">{children}</div>
          <Toaster position="top-right" />
        </QueryClientProvider>
      </SessionProvider>
    );
  }

  return (
    <SessionProvider>
      <QueryClientProvider client={queryClient}>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: theme === 'dark' ? '#374151' : '#ffffff',
              color: theme === 'dark' ? '#f3f4f6' : '#1f2937',
              borderRadius: '0.5rem',
              border: theme === 'dark' ? '1px solid #4b5563' : '1px solid #e5e7eb',
            },
          }}
        />
      </QueryClientProvider>
    </SessionProvider>
  );
}
