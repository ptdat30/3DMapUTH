import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '3DMapUTH — Hệ Thống Dẫn Đường Thông Minh UTH',
    short_name: '3DMapUTH',
    description:
      'Bản đồ 3D tương tác, dẫn đường 2D từng tầng, trợ lý AI thủ tục sinh viên & thời tiết thời gian thực tại Đại học Giao thông Vận tải TP.HCM (UTH).',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#090d16',
    theme_color: '#2563eb',
    lang: 'vi',
    categories: ['navigation', 'education', 'utilities'],
    icons: [
      {
        src: '/brand/uth-logo.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/brand/uth-logo.png',
        sizes: '1080x1080',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/brand/uth-logo.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
    shortcuts: [
      {
        name: 'Cơ sở 1 (Võ Oanh)',
        short_name: 'CS 1',
        url: '/?campus=cs1',
      },
      {
        name: 'Cơ sở 3 (Thủ Đức)',
        short_name: 'CS 3',
        url: '/?campus=cs3',
      },
    ],
  };
}
