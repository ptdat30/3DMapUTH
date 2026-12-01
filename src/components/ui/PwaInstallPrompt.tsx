'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, WifiOff, X } from 'lucide-react';
import { getIosGlassClass, useEnvironmentStore } from '@/store/useEnvironmentStore';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  prompt: () => Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_STORAGE_KEY = 'uth_pwa_install_dismissed_v1';

export function PwaInstallPrompt() {
  const timeOfDay = useEnvironmentStore((state) => state.resolvedTimeOfDay);
  const isNight = timeOfDay === 'night';
  const glassPill = getIosGlassClass(timeOfDay, 'pill');

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Register Offline Service Worker cleanly (skip localhost dev HMR cache interference)
    const isLocalhost =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if ('serviceWorker' in navigator && !isLocalhost) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore registration issues on restricted webviews
      });
    }

    try {
      if (window.localStorage.getItem(DISMISS_STORAGE_KEY) === '1') {
        queueMicrotask(() => setDismissed(true));
      }
    } catch {
      // Ignore storage errors
    }

    queueMicrotask(() => setIsOffline(!navigator.onLine));

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setDeferredPrompt(null);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <>
      {/* Offline Banner when user loses 4G inside basement / elevator */}
      <AnimatePresence>
        {isOffline && (
          <motion.div
            key="pwa-offline-pill"
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            className="fixed bottom-16 left-3 z-35 pointer-events-auto"
          >
            <div
              className={`${glassPill} inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold ${
                isNight ? 'text-amber-300' : 'text-amber-700'
              }`}
            >
              <WifiOff className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Offline • Bản đồ 2D & danh bạ phòng vẫn sẵn sàng</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Non-intrusive iPhone Liquid Glass Install Pill */}
      <AnimatePresence>
        {deferredPrompt && !dismissed && (
          <motion.div
            key="pwa-install-pill"
            initial={{ y: 20, opacity: 0, scale: 0.94 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 16, opacity: 0, scale: 0.94 }}
            className="fixed bottom-16 right-3 sm:bottom-5 sm:right-5 z-35 pointer-events-auto"
          >
            <div className={`${glassPill} inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-full`}>
              <button
                type="button"
                onClick={() => void handleInstall()}
                className={`inline-flex items-center gap-1.5 text-[11px] font-extrabold cursor-pointer ${
                  isNight ? 'text-sky-300 hover:text-white' : 'text-blue-700 hover:text-blue-800'
                }`}
              >
                <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Cài App 3DMapUTH</span>
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className={`p-1 rounded-full transition cursor-pointer ${
                  isNight ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-slate-700'
                }`}
                aria-label="Ẩn gợi ý cài ứng dụng"
              >
                <X className="w-3 h-3" strokeWidth={1.75} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
