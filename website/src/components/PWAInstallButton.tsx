import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, Share } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PWAInstallButton({ className = '' }: { className?: string }) {
  const { language, showToast } = useLanguage();
  const isBn = language === 'bn';

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    const checkStandalone = () =>
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    setIsInstalled(checkStandalone());

    const ua = window.navigator.userAgent || '';
    const iosDevice = /iphone|ipad|ipod/i.test(ua) && !('MSStream' in window);
    setIsIos(iosDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsInstalled(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (isInstalled) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-[#E6F4F3] dark:bg-teal-950/70 px-3.5 py-1.5 text-xs font-semibold text-[#0D6E66] dark:text-teal-300 whitespace-nowrap ${className}`}
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{isBn ? 'অ্যাপ ইনস্টল করা আছে' : 'App Installed'}</span>
      </span>
    );
  }

  if (!deferredPrompt) {
    if (!isIos) return null;
    return (
      <button
        type="button"
        onClick={() =>
          showToast(
            isBn
              ? 'আইফোন/আইপ্যাডে ইনস্টল করতে Safari-এর Share বাটন চেপে "Add to Home Screen" বেছে নিন।'
              : 'On iPhone/iPad, tap Share in Safari and choose "Add to Home Screen".'
          )
        }
        className={`inline-flex items-center gap-1.5 rounded-full border border-[#331103]/20 dark:border-slate-600 bg-white dark:bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-[#331103] dark:text-slate-100 hover:border-[#FF5D1E] hover:text-[#FF5D1E] transition-colors cursor-pointer whitespace-nowrap ${className}`}
      >
        <Share className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{isBn ? 'হোম স্ক্রিনে যোগ করুন' : 'Add to Home Screen'}</span>
      </button>
    );
  }

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
      showToast(
        isBn
          ? 'Zippy অ্যাপ ইনস্টল হচ্ছে! এখন অফলাইনেও গল্প পড়া যাবে।'
          : 'Installing Zippy app! You can now read saved stories offline.'
      );
    }
  };

  return (
    <button
      type="button"
      onClick={handleInstall}
      className={`inline-flex items-center gap-1.5 rounded-full bg-[#331103] dark:bg-[#FF5D1E] px-4 py-2 text-xs sm:text-sm font-semibold text-white dark:text-[#331103] shadow-xs hover:bg-[#1D0901] dark:hover:bg-[#FF733D] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${className}`}
    >
      <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{isBn ? 'অফলাইন অ্যাপ ইনস্টল করুন' : 'Install Offline App'}</span>
    </button>
  );
}
