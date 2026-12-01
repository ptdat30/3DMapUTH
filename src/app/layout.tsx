import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { ClientPatch } from '@/components/common/ClientPatch';

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://3-d-map-uth.vercel.app'),
  title: 'UTH 3D Map - Hệ Thống Dẫn Đường Thông Minh',
  description:
    'Hệ thống bản đồ số 3D, Camera AR và dẫn đường 2D trong nhà tại Trường Đại học Giao thông Vận tải TP.HCM (UTH) qua mã QR.',
  applicationName: '3DMapUTH',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: '3DMapUTH',
  },
  openGraph: {
    title: 'UTH 3D Map - Hệ Thống Dẫn Đường Thông Minh',
    description:
      'Bản đồ 3D, Camera AR La bàn và định vị phòng học 2D tại Đại học Giao thông Vận tải TP.HCM (UTH).',
    type: 'website',
    locale: 'vi_VN',
    images: [
      {
        url: '/images/og-uth-cover.jpg',
        width: 1200,
        height: 675,
        alt: 'UTH 3D Map - Trường Đại học Giao thông Vận tải TP.HCM',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'UTH 3D Map - Hệ Thống Dẫn Đường Thông Minh',
    description:
      'Bản đồ 3D, Camera AR La bàn và định vị phòng học 2D tại Đại học Giao thông Vận tải TP.HCM (UTH).',
    images: ['/images/og-uth-cover.jpg'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#0f172a',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" suppressHydrationWarning className="h-full bg-slate-950 text-slate-100">
      <body
        suppressHydrationWarning
        className={`${inter.className} h-full overflow-hidden select-none antialiased`}
      >
        <ClientPatch />
        {children}
      </body>
    </html>
  );
}
