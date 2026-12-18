import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { X, ZoomIn, ZoomOut, Bookmark, ChevronLeft, ChevronRight, Sun, Moon, Eye, HardDriveDownload, CheckCircle2 } from 'lucide-react';
import { InlineWatermark, StudyPrivacyWrapper } from '../PrivacyShield';

type ReadingTheme = 'normal' | 'dark' | 'sepia';

export const BookReaderModal: React.FC = () => {
  const { 
    selectedReaderItem, setSelectedReaderItem, 
    toggleBookmark, isBookmarked, saveForOffline, isSavedOffline 
  } = useApp();

  const [zoom, setZoom] = useState<number>(() => {
    try {
      const saved = Number(sessionStorage.getItem('c12be_v2_reader_zoom'));
      return Number.isFinite(saved) && saved >= 75 && saved <= 160 ? saved : 100;
    } catch {
      return 100;
    }
  });
  const [fontSize, setFontSize] = useState<number>(() => {
    try {
      const saved = Number(sessionStorage.getItem('c12be_v2_reader_font'));
      return Number.isFinite(saved) && saved >= 12 && saved <= 24 ? saved : 15;
    } catch {
      return 15;
    }
  });
  const [theme, setTheme] = useState<ReadingTheme>(() => {
    try {
      const saved = sessionStorage.getItem('c12be_v2_reader_theme');
      if (saved === 'normal' || saved === 'dark' || saved === 'sepia') return saved;
    } catch {
      // ignore
    }
    return 'normal';
  });
  const [currentPage, setCurrentPage] = useState(1);
  const contentScrollRef = useRef<HTMLDivElement | null>(null);

  // Restore saved page and scroll position for this specific document
  useEffect(() => {
    if (!selectedReaderItem) return;
    try {
      const savedPage = Number(sessionStorage.getItem(`c12be_v2_reader_page_${selectedReaderItem.id}`));
      setCurrentPage(Number.isFinite(savedPage) && savedPage >= 1 ? savedPage : 1);

      const savedScroll = Number(sessionStorage.getItem(`c12be_v2_reader_scroll_${selectedReaderItem.id}`));
      if (Number.isFinite(savedScroll) && savedScroll > 0) {
        setTimeout(() => {
          if (contentScrollRef.current) contentScrollRef.current.scrollTop = savedScroll;
        }, 50);
      }
    } catch {
      setCurrentPage(1);
    }
  }, [selectedReaderItem?.id]);

  useEffect(() => {
    if (!selectedReaderItem) return;
    try {
      sessionStorage.setItem(`c12be_v2_reader_page_${selectedReaderItem.id}`, String(currentPage));
    } catch {
      // ignore
    }
  }, [currentPage, selectedReaderItem?.id]);

  useEffect(() => {
    try {
      sessionStorage.setItem('c12be_v2_reader_zoom', String(zoom));
      sessionStorage.setItem('c12be_v2_reader_font', String(fontSize));
      sessionStorage.setItem('c12be_v2_reader_theme', theme);
    } catch {
      // ignore
    }
  }, [zoom, fontSize, theme]);

  if (!selectedReaderItem) return null;

  const totalPages = selectedReaderItem.pages || 20;
  const bookmarked = isBookmarked(selectedReaderItem.id);
  const savedOffline = isSavedOffline(selectedReaderItem.id);

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 15, 160));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 15, 75));
  const handleFontUp = () => setFontSize(prev => Math.min(prev + 2, 24));
  const handleFontDown = () => setFontSize(prev => Math.max(prev - 2, 12));

  const themeStyles: Record<ReadingTheme, { paper: string; text: string; box: string; sub: string }> = {
    normal: {
      paper: 'bg-white text-slate-900',
      text: 'text-slate-800',
      box: 'bg-slate-100 border-indigo-600 text-slate-800',
      sub: 'text-slate-500 border-slate-200'
    },
    dark: {
      paper: 'bg-slate-900 text-slate-100 border border-slate-700',
      text: 'text-slate-200',
      box: 'bg-slate-800 border-indigo-400 text-indigo-200',
      sub: 'text-slate-400 border-slate-800'
    },
    sepia: {
      paper: 'bg-[#f6ecd9] text-[#433422] border border-[#e2d1b0]',
      text: 'text-[#4f3e29]',
      box: 'bg-[#eadbc0] border-[#8c6239] text-[#433422]',
      sub: 'text-[#7c6548] border-[#e2d1b0]'
    }
  };

  const activeStyle = themeStyles[theme];
  const sectionIdx = (currentPage - 1) % Math.max(1, selectedReaderItem.contentSections?.length || 1);
  const activeSection = selectedReaderItem.contentSections?.[sectionIdx];

  return (
    <StudyPrivacyWrapper blurOnFocusLoss showWatermark className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-slate-100 animate-fade-in">
      <div className="flex flex-col h-full">
        {/* Top Reader Navbar */}
        <div className="bg-slate-900 border-b border-slate-800 px-3 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <button 
              onClick={() => { setSelectedReaderItem(null); setCurrentPage(1); }}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="truncate">
              <h3 className="font-bold text-xs sm:text-sm truncate">{selectedReaderItem.title}</h3>
              <p className="text-[11px] text-slate-400 truncate">{selectedReaderItem.authorOrSubject}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {selectedReaderItem.type !== 'pyq' && (
              <button 
                onClick={() => toggleBookmark({
                  id: selectedReaderItem.id,
                  type: selectedReaderItem.type === 'book' ? 'book' : 'note',
                  title: selectedReaderItem.title,
                  subtitle: selectedReaderItem.authorOrSubject
                })}
                className={`p-2 rounded-xl transition-all ${bookmarked ? 'bg-amber-600 text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'}`}
                title="Bookmark In-App"
              >
                <Bookmark className="w-4 h-4" />
              </button>
            )}
            <button 
              onClick={() => saveForOffline({
                id: selectedReaderItem.id,
                type: selectedReaderItem.type,
                title: selectedReaderItem.title,
                subject: selectedReaderItem.category
              })}
              className={`p-2 rounded-xl transition-all ${savedOffline ? 'bg-emerald-600 text-white' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'}`}
              title={savedOffline ? 'Saved In-App' : 'Save In-App'}
            >
              {savedOffline ? <CheckCircle2 className="w-4 h-4" /> : <HardDriveDownload className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Eye Comfort & Font Size Bar */}
        <div className="bg-slate-900/90 border-b border-slate-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-slate-400 font-semibold flex items-center gap-1 mr-1">
              <Eye className="w-3.5 h-3.5" /> Eye Comfort:
            </span>
            <button
              onClick={() => setTheme('normal')}
              className={`px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 transition-all ${theme === 'normal' ? 'bg-white text-slate-900 shadow' : 'bg-slate-800 text-slate-300'}`}
            >
              <Sun className="w-3 h-3" /> Normal
            </button>
            <button
              onClick={() => setTheme('dark')}
              className={`px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 transition-all ${theme === 'dark' ? 'bg-indigo-600 text-white shadow' : 'bg-slate-800 text-slate-300'}`}
            >
              <Moon className="w-3 h-3" /> Dark
            </button>
            <button
              onClick={() => setTheme('sepia')}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${theme === 'sepia' ? 'bg-[#e6cf9e] text-[#433422] shadow' : 'bg-slate-800 text-slate-300'}`}
            >
              Sepia
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Font Controls */}
            <div className="flex items-center bg-slate-800 rounded-lg overflow-hidden border border-slate-700">
              <button onClick={handleFontDown} className="px-2 py-1 hover:bg-slate-700 font-bold">A-</button>
              <span className="px-1.5 text-[11px] font-mono text-slate-300">{fontSize}px</span>
              <button onClick={handleFontUp} className="px-2 py-1 hover:bg-slate-700 font-bold">A+</button>
            </div>

            {/* Zoom Controls */}
            <div className="flex items-center bg-slate-800 rounded-lg overflow-hidden border border-slate-700">
              <button onClick={handleZoomOut} className="p-1.5 hover:bg-slate-700 text-slate-300"><ZoomOut className="w-3.5 h-3.5" /></button>
              <span className="text-[11px] px-1.5 font-mono">{zoom}%</span>
              <button onClick={handleZoomIn} className="p-1.5 hover:bg-slate-700 text-slate-300"><ZoomIn className="w-3.5 h-3.5" /></button>
            </div>
          </div>
        </div>

        {/* Reader Content Area */}
        <div
          ref={contentScrollRef}
          onScroll={(e) => {
            try {
              sessionStorage.setItem(
                `c12be_v2_reader_scroll_${selectedReaderItem.id}`,
                String(e.currentTarget.scrollTop)
              );
            } catch {
              // ignore
            }
          }}
          className="flex-1 overflow-auto p-4 flex justify-center items-start bg-slate-950"
        >
          <div 
            className={`relative rounded-2xl shadow-2xl p-6 sm:p-8 transition-all max-w-2xl w-full min-h-[550px] flex flex-col justify-between overflow-hidden ${activeStyle.paper}`}
            style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
          >
            <InlineWatermark />

            <div className="relative z-20">
              <div className={`flex items-center justify-between border-b pb-3 mb-5 text-xs font-semibold ${activeStyle.sub}`}>
                <span>{selectedReaderItem.category}</span>
                <span>Page {currentPage} of {totalPages}</span>
              </div>

              <div className={`space-y-4 leading-relaxed ${activeStyle.text}`} style={{ fontSize: `${fontSize}px` }}>
                <h2 className="text-xl sm:text-2xl font-bold mb-2">
                  {activeSection ? activeSection.heading : `Section ${currentPage}: Key Study Concepts`}
                </h2>

                <p className="whitespace-pre-line">
                  {activeSection ? activeSection.body : (
                    'This section covers essential theoretical derivations, important laws, and numerical problem-solving strategies required for academic mastery. Pay close attention to highlighted definitions and step-by-step problem breakdowns.'
                  )}
                </p>

                <div className={`p-4 rounded-xl border-l-4 font-mono text-xs sm:text-sm my-4 ${activeStyle.box}`}>
                  {activeSection?.highlight || `Key Formula / Summary Point #${currentPage}: Review SI units, boundary conditions, and solved board examples before attempting practice quizzes.`}
                </div>

                {!activeSection && (
                  <p>
                    Students are advised to practice numerical examples at the end of this chapter and save important sections using the Bookmark button above for quick revision.
                  </p>
                )}
              </div>
            </div>

            <div className={`relative z-20 pt-6 mt-8 border-t text-center text-xs opacity-70 ${activeStyle.sub}`}>
              Class 12 Board Excellence Protected Reader • {theme.toUpperCase()} Mode • Font {fontSize}px
            </div>
          </div>
        </div>

        {/* Bottom Page Navigation */}
        <div className="bg-slate-900 border-t border-slate-800 px-4 py-3 flex items-center justify-between max-w-xl mx-auto w-full">
          <button 
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            className="flex items-center gap-1 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-semibold"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>

          <span className="text-xs font-bold text-slate-300">
            Page {currentPage} / {totalPages}
          </span>

          <button 
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            className="flex items-center gap-1 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </StudyPrivacyWrapper>
  );
};
