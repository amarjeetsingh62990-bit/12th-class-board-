import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { ShieldAlert, EyeOff } from 'lucide-react';

interface DynamicWatermarkProps {
  compact?: boolean;
}

export const DynamicWatermark: React.FC<DynamicWatermarkProps> = ({ compact = false }) => {
  const { currentUser } = useApp();
  if (!currentUser) return null;

  const identityParts = [
    currentUser.name,
    currentUser.phone || '',
    currentUser.email,
  ].filter(Boolean);
  const label = identityParts.join(' • ');
  const tiles = compact ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5, 6, 7];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none fixed inset-0 z-[5] overflow-hidden opacity-[0.11]"
      style={{ userSelect: 'none', WebkitUserSelect: 'none' }}
    >
      <div className="w-full h-full grid grid-cols-2 gap-8 place-items-center -rotate-24 scale-125">
        {tiles.map((idx) => (
          <div
            key={idx}
            className="text-[11px] sm:text-xs font-extrabold tracking-wide text-slate-400 whitespace-nowrap text-center px-2"
          >
            <div>{label}</div>
            <div className="text-[9px] font-semibold tracking-widest uppercase opacity-80">
              Class 12 Board Excellence • Protected
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

interface InlineWatermarkProps {
  className?: string;
}

export const InlineWatermark: React.FC<InlineWatermarkProps> = ({ className = '' }) => {
  const { currentUser } = useApp();
  if (!currentUser) return null;

  const label = [currentUser.name, currentUser.phone || currentUser.email].filter(Boolean).join(' • ');

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 z-10 overflow-hidden opacity-[0.18] flex flex-col items-center justify-around ${className}`}
      style={{ userSelect: 'none', WebkitUserSelect: 'none' }}
    >
      {[0, 1, 2].map((row) => (
        <div
          key={row}
          className="-rotate-18 text-[10px] sm:text-xs font-black tracking-wider text-amber-200/90 drop-shadow whitespace-nowrap px-3"
        >
          {label}
        </div>
      ))}
    </div>
  );
};

interface StudyPrivacyWrapperProps {
  children: React.ReactNode;
  blurOnFocusLoss?: boolean;
  showWatermark?: boolean;
  className?: string;
}

export const StudyPrivacyWrapper: React.FC<StudyPrivacyWrapperProps> = ({
  children,
  blurOnFocusLoss = false,
  showWatermark = true,
  className = '',
}) => {
  const { showToast } = useApp();
  const [isObscured, setIsObscured] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      const key = e.key.toLowerCase();
      const hasModifier = e.ctrlKey || e.metaKey;

      // Block Print (Ctrl+P), Save (Ctrl+S), View Source (Ctrl+U), and Copy/Cut outside form fields
      if (
        (hasModifier && (key === 'p' || key === 's' || key === 'u')) ||
        (hasModifier && !isEditable && (key === 'c' || key === 'x' || key === 'a')) ||
        e.key === 'PrintScreen'
      ) {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'PrintScreen') {
          setIsObscured(true);
          setTimeout(() => setIsObscured(false), 1800);
        }
        showToast('Screenshots, printing, and copying are disabled to protect study content.', 'error');
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [showToast]);

  useEffect(() => {
    if (!blurOnFocusLoss) return;

    const handleVisibility = () => {
      setIsObscured(document.hidden);
    };
    const handleBlur = () => setIsObscured(true);
    const handleFocus = () => {
      if (!document.hidden) setIsObscured(false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
    };
  }, [blurOnFocusLoss]);

  return (
    <div
      className={`relative study-protected ${className}`}
      onContextMenu={(e) => {
        const target = e.target as HTMLElement | null;
        const isEditable =
          target &&
          (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
        if (!isEditable) e.preventDefault();
      }}
      onCopy={(e) => {
        const target = e.target as HTMLElement | null;
        const isEditable =
          target &&
          (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
        if (!isEditable) {
          e.preventDefault();
          showToast('Copying study material is disabled.', 'info');
        }
      }}
      onCut={(e) => {
        const target = e.target as HTMLElement | null;
        const isEditable =
          target &&
          (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
        if (!isEditable) e.preventDefault();
      }}
      onDragStart={(e) => e.preventDefault()}
    >
      {showWatermark && <DynamicWatermark />}

      <div className={isObscured ? 'blur-xl pointer-events-none select-none transition-all duration-150' : ''}>
        {children}
      </div>

      {isObscured && (
        <div className="fixed inset-0 z-[90] bg-slate-950/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center text-white">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center mb-4">
            <EyeOff className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-extrabold flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-400" /> Study Content Protected
          </h3>
          <p className="text-xs text-slate-300 max-w-xs mt-1.5 leading-relaxed">
            Screen content is hidden when the app loses focus or during capture attempts. Return to Class 12 Board Excellence to continue reading.
          </p>
        </div>
      )}
    </div>
  );
};
