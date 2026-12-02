import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';

export type AndroidHapticKind = 'light' | 'medium' | 'heavy' | 'success' | 'warning';

interface WakeLockSentinelLike {
  released?: boolean;
  release: () => Promise<void>;
}

let activeWakeLock: WakeLockSentinelLike | null = null;

export function isNativeAndroidApp(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export function isAndroidUserAgent(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /android/i.test(navigator.userAgent || '');
}

/**
 * Configures native Android system bars (immersive fullscreen during 3D gameplay,
 * dark themed status bar in menus). Graceful no-op in desktop browsers.
 */
export async function configureAndroidSystemBars(immersiveGameplay: boolean): Promise<void> {
  if (!isNativeAndroidApp()) return;
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#10141b' });
    if (immersiveGameplay) {
      await StatusBar.setOverlaysWebView({ overlay: true });
      await StatusBar.hide();
    } else {
      await StatusBar.setOverlaysWebView({ overlay: false });
      await StatusBar.show();
    }
  } catch {
    // Ignore unsupported Android API levels
  }
}

/**
 * Fires crisp tactile haptic feedback on native Android (Capacitor Haptics)
 * or Android Chrome PWA (Vibration API). Safe no-op on desktop.
 */
export function triggerAndroidHaptic(kind: AndroidHapticKind): void {
  if (isNativeAndroidApp()) {
    try {
      if (kind === 'success') {
        void Haptics.notification({ type: NotificationType.Success });
      } else if (kind === 'warning') {
        void Haptics.notification({ type: NotificationType.Warning });
      } else if (kind === 'heavy') {
        void Haptics.impact({ style: ImpactStyle.Heavy });
      } else if (kind === 'medium') {
        void Haptics.impact({ style: ImpactStyle.Medium });
      } else {
        void Haptics.impact({ style: ImpactStyle.Light });
      }
      return;
    } catch {
      // Fallback to Vibration API below
    }
  }

  if (
    isAndroidUserAgent() &&
    typeof navigator !== 'undefined' &&
    typeof navigator.vibrate === 'function'
  ) {
    try {
      const pattern =
        kind === 'heavy'
          ? 28
          : kind === 'warning'
            ? [20, 35, 24]
            : kind === 'success'
              ? [12, 25, 16]
              : kind === 'medium'
                ? 14
                : 8;
      navigator.vibrate(pattern);
    } catch {
      // Ignore vibration permission blocks
    }
  }
}

/**
 * Keeps the Android screen awake while actively playing in the 3D voxel world.
 */
export async function requestAndroidWakeLock(): Promise<void> {
  if (typeof navigator === 'undefined') return;
  const wakeLockApi = (
    navigator as unknown as {
      wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
    }
  ).wakeLock;
  if (!wakeLockApi) return;
  try {
    if (activeWakeLock && !activeWakeLock.released) return;
    activeWakeLock = await wakeLockApi.request('screen');
  } catch {
    // Wake lock can fail if tab is hidden or unsupported
  }
}

export async function releaseAndroidWakeLock(): Promise<void> {
  if (!activeWakeLock) return;
  try {
    await activeWakeLock.release();
  } catch {
    // Ignore release errors
  } finally {
    activeWakeLock = null;
  }
}

/**
 * Registers an Android hardware/gesture Back Button handler.
 * Callback returns true if the back press was handled (e.g., closed an in-game modal).
 * Returns an unsubscribe cleanup function.
 */
export function registerAndroidBackHandler(onBack: () => boolean): () => void {
  let removed = false;
  let capHandle: { remove: () => Promise<void> } | null = null;

  if (isNativeAndroidApp()) {
    void CapApp.addListener('backButton', () => {
      if (removed) return;
      const handled = onBack();
      if (!handled) {
        void CapApp.minimizeApp();
      }
    })
      .then((handle) => {
        if (removed) {
          void handle.remove();
        } else {
          capHandle = handle;
        }
      })
      .catch(() => {
        // Ignore listener setup errors
      });
  }

  return () => {
    removed = true;
    if (capHandle) {
      void capHandle.remove();
      capHandle = null;
    }
  };
}
