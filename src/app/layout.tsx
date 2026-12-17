import type { Metadata, Viewport } from 'next';
import { Doto, Instrument_Sans } from 'next/font/google';
import { Boot } from '@/components/Boot';
import { ServiceWorker } from '@/components/ServiceWorker';
import '@/styles/global.css';

const display = Doto({ subsets: ['latin'], weight: ['400', '700', '900'], variable: '--font-display', display: 'swap' });
const body = Instrument_Sans({ subsets: ['latin'], variable: '--font-body', display: 'swap' });

export const metadata: Metadata = {
  title: 'Metro Meet',
  description: 'Play a quick game with someone on your metro ride.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.svg', apple: '/icon.svg' },
  appleWebApp: { capable: true, title: 'Metro Meet', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: '#E6E9EC',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        {children}
        <Boot />
        <ServiceWorker />
      </body>
    </html>
  );
}
