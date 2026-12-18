import React, { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { Megaphone, Settings } from 'lucide-react';

declare global {
  interface Window {
    adsbygoogle?: any[];
    __CLASS12_ADMOB_CONFIG__?: {
      publisherId: string;
      bannerSlotId: string;
      inFeedSlotId: string;
      admobAppId: string;
      adsEnabled: boolean;
    };
  }
}

export function isValidPublisherId(pubId: string | undefined): boolean {
  return Boolean(pubId && /^ca-pub-\d{6,24}$/.test(pubId.trim()));
}

export function formatAdsTxtLine(pubId: string | undefined): string {
  const clean = (pubId || '').trim();
  const pubToken = clean.startsWith('ca-pub-')
    ? clean.replace(/^ca-/, '')
    : clean.startsWith('pub-')
      ? clean
      : 'pub-XXXXXXXXXXXXXXXX';
  return `google.com, ${pubToken}, DIRECT, f08c47fec0942fa0`;
}

/**
 * Dynamically injects or removes the official Google AdSense <script> and verification <meta>
 * in document.head ONLY when the Master Admin has saved a valid ca-pub- Publisher ID.
 */
export const AdSenseScriptLoader: React.FC = () => {
  const { adSettings } = useApp();

  useEffect(() => {
    const pubId = adSettings.publisherId.trim();
    const valid = Boolean(adSettings.adsEnabled && isValidPublisherId(pubId));
    const scriptId = 'google-adsense-script';
    const metaId = 'google-adsense-meta';

    const existingScript = document.getElementById(scriptId) as HTMLScriptElement | null;
    const existingMeta = document.getElementById(metaId) as HTMLMetaElement | null;

    // Expose AdMob / AdSense config for Capacitor / Android WebView APK bridges
    window.__CLASS12_ADMOB_CONFIG__ = {
      publisherId: valid ? pubId : '',
      bannerSlotId: valid ? adSettings.bannerSlotId.trim() : '',
      inFeedSlotId: valid ? adSettings.inFeedSlotId.trim() : '',
      admobAppId: adSettings.admobAppId.trim(),
      adsEnabled: valid,
    };

    try {
      const bridge = (window as any).AndroidBridge;
      if (bridge && typeof bridge.configureAdMob === 'function') {
        bridge.configureAdMob(
          JSON.stringify({
            admobAppId: adSettings.admobAppId.trim(),
            publisherId: valid ? pubId : '',
            adsEnabled: valid,
          })
        );
      }
    } catch {
      // Ignore when running inside web browser without native APK wrapper
    }

    if (!valid) {
      if (existingScript) existingScript.remove();
      if (existingMeta) existingMeta.remove();
      return;
    }

    // Update or insert Google AdSense account meta tag
    if (existingMeta) {
      if (existingMeta.content !== pubId) {
        existingMeta.content = pubId;
      }
    } else {
      const meta = document.createElement('meta');
      meta.id = metaId;
      meta.name = 'google-adsense-account';
      meta.content = pubId;
      document.head.appendChild(meta);
    }

    // Inject official Google AdSense script only when missing or client changed
    const expectedSrc = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(pubId)}`;
    if (existingScript) {
      if (existingScript.getAttribute('data-adsense-client') === pubId) {
        return;
      }
      existingScript.remove();
    }

    const script = document.createElement('script');
    script.id = scriptId;
    script.async = true;
    script.src = expectedSrc;
    script.crossOrigin = 'anonymous';
    script.setAttribute('data-adsense-client', pubId);
    document.head.appendChild(script);
  }, [adSettings.publisherId, adSettings.bannerSlotId, adSettings.inFeedSlotId, adSettings.admobAppId, adSettings.adsEnabled]);

  return null;
};

interface AdUnitProps {
  variant: 'banner' | 'infeed';
  className?: string;
}

export const AdUnit: React.FC<AdUnitProps> = ({ variant, className = '' }) => {
  const { adSettings, currentUser, openAdminGate } = useApp();
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedKeyRef = useRef<string>('');

  const pubId = adSettings.publisherId.trim();
  const slotId =
    variant === 'banner'
      ? adSettings.bannerSlotId.trim()
      : adSettings.inFeedSlotId.trim();
  const hasValidPub = Boolean(adSettings.adsEnabled && isValidPublisherId(pubId));
  const isReadyToServe = hasValidPub && Boolean(slotId);
  const isAdmin = currentUser?.role === 'admin';

  useEffect(() => {
    if (!isReadyToServe || !insRef.current) return;
    const renderKey = `${pubId}:${slotId}:${variant}`;
    if (pushedKeyRef.current === renderKey) return;
    pushedKeyRef.current = renderKey;

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ignore AdSense push errors during adblock or initial script load
    }
  }, [isReadyToServe, pubId, slotId, variant]);

  // Regular students NEVER see empty/unconfigured ad boxes
  if (!isReadyToServe) {
    if (!isAdmin) return null;

    const unitLabel = variant === 'banner' ? 'Bottom Banner Ad' : 'In-Feed / Between-Content Ad';
    const missingText = !hasValidPub
      ? 'No AdSense Publisher ID configured yet.'
      : `Publisher ID saved (${pubId}), but ${variant === 'banner' ? 'Banner' : 'Interstitial / In-Feed'} Slot ID is empty.`;

    return (
      <div
        className={`rounded-2xl border border-dashed border-amber-500/40 bg-slate-900/70 p-3.5 flex items-center justify-between gap-3 text-left ${className}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
            <Megaphone className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-amber-300 truncate">
              {unitLabel} (Admin Preview Only)
            </p>
            <p className="text-[10px] text-slate-400 line-clamp-2">
              {missingText} Hidden from students until activated.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openAdminGate}
          className="px-2.5 py-1.5 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/30 text-amber-300 text-[10px] font-bold flex items-center gap-1 shrink-0"
        >
          <Settings className="w-3 h-3" /> Setup Ads
        </button>
      </div>
    );
  }

  return (
    <div
      key={`${pubId}-${slotId}-${variant}`}
      className={`rounded-2xl bg-slate-900/70 border border-slate-800/80 overflow-hidden p-2 text-center ${className}`}
    >
      <div className="flex items-center justify-between px-1 pb-1">
        <span className="text-[9px] uppercase tracking-wider font-semibold text-slate-500">
          Sponsored
        </span>
        {isAdmin && (
          <span className="text-[9px] font-mono text-emerald-400/80">
            Live AdSense • Slot {slotId}
          </span>
        )}
      </div>
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={pubId}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
};
