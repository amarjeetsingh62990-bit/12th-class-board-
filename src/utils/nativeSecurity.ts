/**
 * Native OS-Level Screen Capture / Recording Protection Hook
 * ---------------------------------------------------------
 * Browsers cannot enforce OS-level hardware screenshot/screen-recording blocking directly.
 * When packaging "Class 12 Board Excellence" as an Android APK via Capacitor, Cordova,
 * or a custom Android WebView wrapper, enable FLAG_SECURE on the host Activity window:
 *
 *   // Android (MainActivity.kt / Java):
 *   // window.setFlags(
 *   //   WindowManager.LayoutParams.FLAG_SECURE,
 *   //   WindowManager.LayoutParams.FLAG_SECURE
 *   // )
 *
 *   // Expose JS bridge (optional) or install @capacitor-community/privacy-screen:
 *   // webView.addJavascriptInterface(SecurityBridge(this), "AndroidBridge")
 *   // window.setSecureFlag = (enabled) => AndroidBridge.setSecureFlag(enabled)
 */

declare global {
  interface Window {
    setSecureFlag?: (enabled: boolean) => void;
    AndroidBridge?: {
      setSecureFlag?: (enabled: boolean) => void;
    };
    Capacitor?: {
      Plugins?: {
        PrivacyScreen?: {
          enable?: () => Promise<void>;
          disable?: () => Promise<void>;
        };
      };
    };
  }
}

export function enableNativeScreenSecurity(): void {
  if (typeof window === 'undefined') return;

  try {
    // 1. Custom Android WebView / APK JS Bridge
    if (typeof window.setSecureFlag === 'function') {
      window.setSecureFlag(true);
    }
    if (typeof window.AndroidBridge?.setSecureFlag === 'function') {
      window.AndroidBridge.setSecureFlag(true);
    }

    // 2. Capacitor PrivacyScreen Plugin (FLAG_SECURE on Android, screen shield on iOS)
    const privacyPlugin = window.Capacitor?.Plugins?.PrivacyScreen;
    if (typeof privacyPlugin?.enable === 'function') {
      void privacyPlugin.enable().catch(() => {});
    }
  } catch {
    // Safe no-op in standard web browser environments
  }
}
