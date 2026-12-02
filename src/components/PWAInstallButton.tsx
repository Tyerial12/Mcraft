import React, { useState } from 'react';
import { Check, Copy, Download, Package, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [guideTab, setGuideTab] = useState<'instant' | 'apk'>('instant');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  // Already running as an installed native Android APK or standalone PWA
  if (isInstalled) {
    return null;
  }

  const currentUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const apkBuildCmd = 'npm run android:apk';

  const handleCopyUrl = () => {
    if (!currentUrl || typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard.writeText(currentUrl).then(() => {
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    });
  };

  const handleCopyCmd = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard.writeText(apkBuildCmd).then(() => {
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 2000);
    });
  };

  // Direct one-tap native Android / Chromium install prompt
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label={isAndroid ? 'Install Android App' : 'Install App'}
        className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-0 border border-[#10b981]/60 bg-[#10b981]/18 text-[#6ee7b7] hover:bg-[#10b981]/28 hover:border-[#34d399] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          compact ? 'px-2.5 py-1.5 text-[11px] font-semibold' : 'px-3 py-1.5 text-xs font-semibold'
        }`}
      >
        <Download className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
        <span className="hidden sm:inline">{isAndroid ? 'Install Android App' : 'Install App'}</span>
        <span className="sm:hidden">Install</span>
      </button>
    );
  }

  const label = isIOS ? 'Install on iOS' : isAndroid ? 'Install Android App' : 'Android App / APK';

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        aria-label={label}
        className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-0 border border-[#10b981]/50 bg-[#10b981]/14 text-[#6ee7b7] hover:border-[#10b981] hover:bg-[#10b981]/24 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          compact ? 'px-2.5 py-1.5 text-[11px] font-semibold' : 'px-3 py-1.5 text-xs font-semibold'
        }`}
      >
        <Smartphone className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
        <span className="hidden sm:inline">{label}</span>
        <span className="sm:hidden">Android</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090c11]/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install FTB Ultimate Draconic Android App"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="mc-panel w-full max-w-lg p-5 sm:p-6 text-[#f3f5f8]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#323b49] pb-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="/pwa-192x192.png"
                  alt="FTB Ultimate Draconic Android icon"
                  className="w-10 h-10 border border-[#323b49] shrink-0"
                />
                <div>
                  <h3 className="font-display text-base font-bold text-[#f3f5f8]">
                    FTB Ultimate: Draconic — Android App
                  </h3>
                  <p className="text-[11px] text-[#8d9cb0]">
                    Fullscreen Android app with dual-thumb controls, haptics, wake lock &amp; offline cache
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close Android install guide"
                className="p-1 text-[#8d9cb0] hover:text-[#f3f5f8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!isIOS && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setGuideTab('instant')}
                  className={`flex items-center justify-center gap-1.5 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                    guideTab === 'instant'
                      ? 'border-[#10b981] bg-[#10b981]/20 text-[#6ee7b7]'
                      : 'border-[#323b49] bg-[#141923] text-[#94a3b8] hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Instant Install (Phone)
                </button>
                <button
                  type="button"
                  onClick={() => setGuideTab('apk')}
                  className={`flex items-center justify-center gap-1.5 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                    guideTab === 'apk'
                      ? 'border-[#f59e0b] bg-[#f59e0b]/20 text-[#fde68a]'
                      : 'border-[#323b49] bg-[#141923] text-[#94a3b8] hover:text-white'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  Native Android APK
                </button>
              </div>
            )}

            {isIOS ? (
              <div className="mt-4 space-y-2.5 text-xs text-[#cbd5e1] leading-relaxed">
                <p className="font-semibold text-[#f3f5f8]">iPhone / iPad (Safari):</p>
                <p>1. Open this app URL directly in Safari.</p>
                <p>
                  2. Tap the <strong className="text-[#f59e0b]">Share</strong> icon in the bottom toolbar.
                </p>
                <p>
                  3. Scroll down and tap <strong className="text-[#f59e0b]">Add to Home Screen</strong>.
                </p>
              </div>
            ) : guideTab === 'instant' ? (
              <div className="mt-4 space-y-3 text-xs text-[#cbd5e1] leading-relaxed">
                <div className="border border-[#323b49] bg-[#141923] p-3 space-y-1.5">
                  <div className="font-semibold text-[#6ee7b7]">
                    Android Chrome / Edge / Samsung Internet
                  </div>
                  <p>1. Open this app URL on your Android phone or tablet.</p>
                  <p>
                    2. Tap the browser <strong className="text-[#f59e0b]">⋮ Menu</strong> in the top-right corner.
                  </p>
                  <p>
                    3. Tap <strong className="text-[#f59e0b]">Install app</strong> (or{' '}
                    <strong className="text-[#f59e0b]">Add to Home screen</strong>) and confirm.
                  </p>
                </div>
                {currentUrl && (
                  <div className="flex items-center gap-2 border border-[#323b49] bg-[#0e131c] p-2">
                    <span className="font-mono text-[11px] text-[#94a3b8] truncate flex-1">
                      {currentUrl}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-[#1e293b] hover:bg-[#334155] text-white cursor-pointer shrink-0"
                    >
                      {copiedUrl ? <Check className="w-3.5 h-3.5 text-[#34d399]" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedUrl ? 'Copied' : 'Copy URL'}
                    </button>
                  </div>
                )}
                <p className="text-[11px] text-[#8d9cb0]">
                  Launches full-screen from your Android app drawer with an adaptive launcher icon, dual-thumb touch controls, hardware back-button support, haptic feedback, and offline cached assets.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-xs text-[#cbd5e1] leading-relaxed">
                <div className="border border-[#323b49] bg-[#141923] p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#fde68a]">Capacitor Native Android Project Ready</span>
                    <span className="font-mono text-[10px] text-[#6ee7b7]">com.ftbultimate.draconic</span>
                  </div>
                  <p>
                    A complete Gradle project is pre-configured in <code className="font-mono text-[#7dd3fc]">/android</code> with WebGL hardware acceleration, immersive fullscreen, adaptive icons, haptics, and Android Back button support.
                  </p>
                  <p className="pt-1">
                    Export the project and run in Android Studio or build a debug APK directly:
                  </p>
                </div>
                <div className="flex items-center gap-2 border border-[#323b49] bg-[#0e131c] p-2">
                  <code className="font-mono text-[11px] text-[#fde68a] truncate flex-1">
                    {apkBuildCmd}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyCmd}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-[#1e293b] hover:bg-[#334155] text-white cursor-pointer shrink-0"
                  >
                    {copiedCmd ? <Check className="w-3.5 h-3.5 text-[#34d399]" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedCmd ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-[11px] text-[#8d9cb0]">
                  Or run <code className="font-mono text-[#cbd5e1]">npm run android:sync &amp;&amp; npm run android:open</code> to open directly in Android Studio and build a signed Play Store AAB/APK.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full bg-[#f59e0b] py-2.5 text-xs font-bold text-[#10141b] hover:bg-[#fbbf24] transition-colors cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 border border-[#f59e0b]/60 bg-[#171c24] px-3 py-1.5 text-xs font-medium text-[#fde68a] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#f59e0b] shrink-0" />
      <span>Offline Mode — Local cached world assets active.</span>
    </div>
  );
};
