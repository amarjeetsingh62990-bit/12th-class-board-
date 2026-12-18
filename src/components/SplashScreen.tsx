import React, { useEffect, useState } from 'react';
import { AppLogo, APP_NAME } from './AppLogo';

const SPLASH_SESSION_KEY = 'c12be_splash_shown';

export const SplashScreen: React.FC = () => {
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SPLASH_SESSION_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    try {
      sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    const fadeTimer = setTimeout(() => setFading(true), 650);
    const hideTimer = setTimeout(() => setVisible(false), 1000);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#060f24] text-white transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="relative flex flex-col items-center text-center px-6 space-y-5">
        <div className="p-2 rounded-full bg-gradient-to-tr from-amber-500/30 to-indigo-500/20 shadow-2xl shadow-amber-500/20 animate-pulse">
          <AppLogo className="w-36 h-36 sm:w-44 sm:h-44 shadow-2xl border-2 border-amber-400/40" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-amber-100">
            {APP_NAME}
          </h1>
          <p className="text-xs sm:text-sm text-amber-300/80 font-semibold tracking-wider uppercase">
            Complete Study & Exam Preparation Platform
          </p>
        </div>

        <div className="w-32 h-1 bg-slate-800 rounded-full overflow-hidden mt-4">
          <div className="h-full bg-gradient-to-r from-amber-400 to-yellow-200 animate-pulse w-full" />
        </div>
      </div>
    </div>
  );
};
