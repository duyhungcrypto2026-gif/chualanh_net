import React, { useEffect, useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return isOnline;
}

export function PWAInstallButton({ variant = 'footer' }: { variant?: 'header' | 'footer' }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'header'
            ? 'inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-xl border border-[#1E4D3B] text-[#1E4D3B] text-xs font-semibold hover:bg-[#1E4D3B]/5 whitespace-nowrap shrink-0 transition-colors'
            : 'inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-[#1E4D3B] text-white text-xs sm:text-sm font-semibold hover:bg-[#163B2D] transition-colors whitespace-nowrap'
        }
      >
        <Download className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
        <span>Cài ứng dụng Chữa Lành</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'header'
              ? 'inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-xl border border-[#1E4D3B] text-[#1E4D3B] text-xs font-semibold hover:bg-[#1E4D3B]/5 whitespace-nowrap shrink-0 transition-colors'
              : 'inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl border border-[#1E4D3B] text-[#1E4D3B] text-xs sm:text-sm font-semibold hover:bg-[#1E4D3B]/5 transition-colors whitespace-nowrap'
          }
        >
          <Smartphone className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
          <span>Thêm vào màn hình chính (iOS)</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-pwa-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1D241F]/50 backdrop-blur-sm"
          >
            <div className="w-full max-w-sm bg-[#FCFDFB] border border-[#DCE2D7] rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <h3 id="ios-pwa-title" className="font-serif text-lg font-semibold text-[#1D241F]">
                  Cài Chữa Lành Tự Nhiên trên iPhone
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Đóng hướng dẫn"
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#536058] hover:bg-[#ECEFE9] transition-colors"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
              <ol className="text-sm text-[#536058] space-y-2 list-decimal list-inside leading-relaxed">
                <li>
                  Chạm biểu tượng <strong className="text-[#1D241F]">Chia sẻ (Share)</strong> ở thanh dưới của Safari.
                </li>
                <li>
                  Cuộn xuống và chọn <strong className="text-[#1D241F]">Thêm vào MH chính (Add to Home Screen)</strong>.
                </li>
                <li>
                  Bấm <strong className="text-[#1D241F]">Thêm</strong> để mở đọc nhanh như ứng dụng độc lập.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[42px] rounded-xl bg-[#1E4D3B] text-white text-sm font-semibold hover:bg-[#163B2D] transition-colors"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 md:bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-xl bg-[#8A5A2B] px-3.5 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
      <span>Đang ngoại tuyến — Hiển thị dữ liệu đã lưu trên máy.</span>
    </div>
  );
}
