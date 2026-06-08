import type { Metadata } from 'next';
import './globals.css';
import Providers from '@/components/Providers';

export const metadata: Metadata = {
  title: 'Gold Integrate Service Kanban Portal - ระบบบริหารงานรถเข้าศูนย์บริการ',
  description: 'ระบบติดตามสถานะงานรถเข้าซ่อมและศูนย์บริการครบวงจร Gold Integrate',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" suppressHydrationWarning>
      <body className="antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
