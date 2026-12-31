import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        aria-label="A+1 uygulamasını yükle"
        className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#C8AE7E]/40 bg-[#C8AE7E]/12 px-2.5 text-xs font-bold text-[#C8AE7E] transition-colors hover:bg-[#C8AE7E]/20 whitespace-nowrap shrink-0 cursor-pointer sm:px-3"
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span className="hidden sm:inline">Yükle</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="A+1 uygulamasını ana ekrana ekle"
          className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#C8AE7E]/40 bg-[#C8AE7E]/12 px-2.5 text-xs font-bold text-[#C8AE7E] transition-colors hover:bg-[#C8AE7E]/20 whitespace-nowrap shrink-0 cursor-pointer sm:px-3"
        >
          <Download className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">Yükle</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl border border-white/[0.12] bg-[#141210] p-6 text-[#F3EFE6] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/apple-touch-icon.png"
                    alt="A+1"
                    className="h-11 w-11 rounded-xl border border-white/[0.1]"
                  />
                  <div>
                    <h2
                      id="ios-install-title"
                      className="text-base font-bold text-[#F3EFE6]"
                    >
                      A+1&apos;i Ana Ekrana Ekle
                    </h2>
                    <p className="text-xs text-[#B2A898]">
                      iPhone ve iPad için kurulum
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Kapat"
                  className="rounded-lg p-1.5 text-[#B2A898] transition-colors hover:bg-white/[0.08] hover:text-[#F3EFE6] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ol className="mt-5 space-y-3 text-sm text-[#D6CFC2]">
                <li className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#C8AE7E]/15 font-mono text-xs font-bold text-[#C8AE7E]">
                    1
                  </span>
                  <span className="flex items-center gap-1.5">
                    Safari&apos;de <strong className="text-[#F3EFE6]">Paylaş</strong>
                    <Share className="inline h-3.5 w-3.5 text-[#C8AE7E]" />
                    simgesine dokun.
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#C8AE7E]/15 font-mono text-xs font-bold text-[#C8AE7E]">
                    2
                  </span>
                  <span>
                    <strong className="text-[#F3EFE6]">
                      Ana Ekrana Ekle
                    </strong>{' '}
                    seçeneğini seç ve onayla.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 min-h-[42px] w-full rounded-xl bg-[#C8AE7E] text-sm font-bold text-[#0B0A09] transition-colors hover:bg-[#D8C299] cursor-pointer"
              >
                Anladım
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
