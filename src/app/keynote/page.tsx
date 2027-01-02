'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { JetBrains_Mono, Montserrat } from 'next/font/google';

const montserrat = Montserrat({
  subsets: ['latin', 'vietnamese'],
  weight: ['700', '800', '900'],
  variable: '--font-keynote-display',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '700', '800'],
  variable: '--font-keynote-mono',
  display: 'swap',
});

const KeynoteExperience = dynamic(
  () =>
    import('@/components/keynote/KeynoteExperience').then(
      (m) => m.KeynoteExperience,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-screen w-screen bg-[#060b13] flex flex-col items-center justify-center gap-3 text-cyan-200">
        <div className="w-8 h-8 rounded-full border-2 border-[#00E5FF] border-t-transparent animate-spin" />
        <span className="text-xs font-mono tracking-widest uppercase">
          Initializing 3DMapUTH Cinematic Stage...
        </span>
      </div>
    ),
  },
);

export default function KeynotePage() {
  return (
    <main className={`${montserrat.variable} ${jetbrainsMono.variable}`}>
      <KeynoteExperience />
    </main>
  );
}
