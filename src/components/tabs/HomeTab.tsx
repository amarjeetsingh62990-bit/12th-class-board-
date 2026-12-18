import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { 
  FileText, Lock, Award, BookOpen, HelpCircle, 
  Video, BookMarked, BellRing, Headphones, ChevronRight, Sparkles,
  CalendarClock, Flame, Timer, Radio, ScrollText, Trophy, MessagesSquare, Layers, BookmarkCheck, Edit3, Plus 
} from 'lucide-react';
import { AdUnit } from '../AdSenseUnit';

export const HomeTab: React.FC = () => {
  const { 
    banners, setActiveView, setActiveTab, currentUser, 
    examCountdown, updateStudentCountdown, setStudyTimerOpen, logCompletedChapter, t 
  } = useApp();

  const [currentBannerIdx, setCurrentBannerIdx] = useState(0);
  const [editCountdownOpen, setEditCountdownOpen] = useState(false);
  const [cdTitle, setCdTitle] = useState(examCountdown.title);
  const [cdDate, setCdDate] = useState(examCountdown.targetDate);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentBannerIdx(prev => (prev + 1) % banners.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [banners.length]);

  const activeBanners = banners.filter(b => b.active);
  const currentBanner = activeBanners[currentBannerIdx % Math.max(1, activeBanners.length)];

  const handleFeatureClick = (viewName: string) => {
    if (viewName === 'ai-bot') {
      setActiveTab('ai-bot');
      return;
    }
    setActiveView(viewName);
  };

  // Calculate days left only if targetDate is set
  const hasCountdown = Boolean(examCountdown.title?.trim() && examCountdown.targetDate?.trim());
  const targetMs = hasCountdown ? new Date(examCountdown.targetDate).getTime() : 0;
  const nowMs = Date.now();
  const daysLeft = hasCountdown && Number.isFinite(targetMs)
    ? Math.max(0, Math.ceil((targetMs - nowMs) / (1000 * 60 * 60 * 24)))
    : null;

  const chaptersPct = currentUser 
    ? Math.min(100, Math.round((currentUser.chaptersCompleted / Math.max(1, currentUser.totalChaptersGoal)) * 100))
    : 0;

  const handleSaveCountdown = (e: React.FormEvent) => {
    e.preventDefault();
    updateStudentCountdown({
      ...examCountdown,
      title: cdTitle || examCountdown.title || 'Board Exam Target',
      targetDate: cdDate || examCountdown.targetDate
    });
    setEditCountdownOpen(false);
  };

  return (
    <div className="pb-24 pt-3 px-4 max-w-xl mx-auto space-y-4 animate-fade-in text-slate-100">

      {/* EXAM COUNTDOWN BANNER */}
      <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-violet-950 border border-indigo-500/30 rounded-2xl p-4 shadow-lg flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex flex-col items-center justify-center shrink-0">
            <span className="text-lg font-black leading-none">{daysLeft !== null ? daysLeft : '--'}</span>
            <span className="text-[9px] font-bold uppercase tracking-wider mt-0.5">{t('days')}</span>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <CalendarClock className="w-3.5 h-3.5 text-indigo-400" />
              <h4 className="font-bold text-xs sm:text-sm text-white line-clamp-1">
                {hasCountdown ? examCountdown.title : 'No exam countdown set yet'}
              </h4>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
              {hasCountdown ? examCountdown.subtitle : 'Tap edit to set your Class 12 Board exam target date'}
            </p>
          </div>
        </div>
        <button 
          onClick={() => { setCdTitle(examCountdown.title); setCdDate(examCountdown.targetDate); setEditCountdownOpen(true); }}
          className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 shrink-0"
          title="Customize Exam Target"
        >
          <Edit3 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* DAILY STUDY STREAK & GOAL TRACKER + FOCUS TIMER */}
      {currentUser && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-400">
                <Flame className="w-4 h-4 fill-orange-400" />
                <span className="text-xs font-black">{currentUser.studyStreak} {t('days')}</span>
              </div>
              <div>
                <p className="text-xs font-bold text-white">{t('studyStreak')}</p>
                <p className="text-[10px] text-slate-400">
                  {t('dailyQuiz')}: {currentUser.quizzesCompletedToday}/{currentUser.dailyQuizTarget} • {t('chaptersDone')}: {currentUser.chaptersCompleted}/{currentUser.totalChaptersGoal}
                </p>
              </div>
            </div>

            <button
              onClick={() => setStudyTimerOpen(true)}
              className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow flex items-center gap-1.5 transition-all shrink-0"
            >
              <Timer className="w-3.5 h-3.5" /> {t('studyTimer')}
            </button>
          </div>

          {/* Chapters Progress Bar */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                style={{ width: `${chaptersPct}%` }}
              />
            </div>
            <span className="text-[11px] font-bold text-emerald-400">{chaptersPct}%</span>
            <button
              onClick={logCompletedChapter}
              className="px-2 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 text-[10px] font-bold flex items-center gap-0.5 border border-emerald-500/30"
              title="Mark 1 Chapter Completed"
            >
              <Plus className="w-3 h-3" /> Ch
            </button>
          </div>
        </div>
      )}

      {/* BANNER CAROUSEL */}
      {currentBanner ? (
        <div className="relative w-full h-40 rounded-2xl overflow-hidden shadow-xl border border-slate-800 group cursor-pointer bg-slate-900"
             onClick={() => {
               if (currentBanner.linkUrl) handleFeatureClick(currentBanner.linkUrl);
             }}
        >
          {currentBanner.imageUrl && (
            <img 
              src={currentBanner.imageUrl} 
              alt={currentBanner.title}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" 
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent flex flex-col justify-end p-4">
            <span className="inline-block w-fit text-[10px] uppercase font-bold tracking-wider bg-indigo-600 text-white px-2 py-0.5 rounded-md mb-1">
              Featured
            </span>
            <h3 className="text-sm font-bold text-white leading-snug">{currentBanner.title}</h3>
          </div>
          
          <div className="absolute bottom-3 right-3 flex gap-1.5">
            {activeBanners.map((_, idx) => (
              <span 
                key={idx} 
                className={`w-1.5 h-1.5 rounded-full transition-all ${idx === currentBannerIdx % activeBanners.length ? 'bg-indigo-400 w-4' : 'bg-white/50'}`}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="w-full rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-4 text-center text-xs text-slate-400">
          No banners uploaded yet. Announcements posted by Master Admin will appear here.
        </div>
      )}

      {/* QUICK WALLET BANNER */}
      {currentUser && (
        <div className="bg-gradient-to-r from-indigo-900/50 to-violet-900/50 border border-indigo-700/40 rounded-2xl p-3.5 flex items-center justify-between shadow-lg">
          <div>
            <p className="text-[11px] text-indigo-200 font-medium">{t('walletBalance')}</p>
            <h4 className="text-xl font-black text-white mt-0.5">₹{currentUser.walletBalance}</h4>
          </div>
          <button 
            onClick={() => setActiveTab('account')}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow transition-all flex items-center gap-1"
          >
            {t('addMoney')} <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* IN-FEED / BETWEEN-CONTENT AD UNIT */}
      <AdUnit variant="infeed" />

      {/* GRID OF INTERACTIVE FEATURE BUTTONS */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-sm flex items-center gap-1.5 text-slate-200">
            <Sparkles className="w-4 h-4 text-indigo-400" /> {t('exploreModules')}
          </h3>
          <span className="text-xs text-slate-400">{t('allFeaturesActive')}</span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {/* 1. Free Notes */}
          <button 
            onClick={() => handleFeatureClick('notes-free')}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/80 transition-all group shadow-sm text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
              <FileText className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-200">{t('freeNotes')}</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Chapter PDFs</span>
          </button>

          {/* 2. Paid Notes */}
          <button 
            onClick={() => handleFeatureClick('notes-paid')}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/80 transition-all group shadow-sm text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
              <Lock className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-200">{t('paidNotes')}</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Premium Sheets</span>
          </button>

          {/* 3. Live Classes & Timetable */}
          <button 
            onClick={() => handleFeatureClick('live-classes')}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-rose-500/50 hover:bg-slate-800/80 transition-all group shadow-sm text-center relative"
          >
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
              <Radio className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-200">{t('liveClasses')}</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Timetable</span>
          </button>

          {/* 4. Class Tests / Quizzes */}
          <button 
            onClick={() => handleFeatureClick('quizzes')}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/80 transition-all group shadow-sm text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
              <Award className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-200">{t('mockTests')}</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Analytics MCQs</span>
          </button>

          {/* 5. Model Papers & PYQ */}
          <button 
            onClick={() => handleFeatureClick('pyq')}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/80 transition-all group shadow-sm text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
              <ScrollText className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-200">{t('pyqPapers')}</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Exam Practice</span>
          </button>

          {/* 6. Flashcards & Formula Sheet */}
          <button 
            onClick={() => handleFeatureClick('flashcards')}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/80 transition-all group shadow-sm text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-fuchsia-500/15 text-fuchsia-400 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
              <Layers className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-200">{t('flashcards')}</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Formulas & Flip</span>
          </button>

          {/* 7. Courses */}
          <button 
            onClick={() => handleFeatureClick('courses')}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/80 transition-all group shadow-sm text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
              <BookOpen className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-200">{t('courses')}</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Structured</span>
          </button>

          {/* 8. Question Bank */}
          <button 
            onClick={() => handleFeatureClick('qbank')}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/80 transition-all group shadow-sm text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-violet-500/15 text-violet-400 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
              <HelpCircle className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-200">{t('qBank')}</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Important Qs</span>
          </button>

          {/* 9. Doubt Corner */}
          <button 
            onClick={() => handleFeatureClick('doubts')}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/80 transition-all group shadow-sm text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
              <MessagesSquare className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-200">{t('doubtCorner')}</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Community Q&A</span>
          </button>

          {/* 10. Leaderboard */}
          <button 
            onClick={() => handleFeatureClick('leaderboard')}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-yellow-500/50 hover:bg-slate-800/80 transition-all group shadow-sm text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-yellow-500/15 text-yellow-400 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
              <Trophy className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-200">{t('leaderboard')}</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Top Rankers</span>
          </button>

          {/* 11. Video Lectures */}
          <button 
            onClick={() => handleFeatureClick('videos')}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/80 transition-all group shadow-sm text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-pink-500/15 text-pink-400 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
              <Video className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-200">{t('videoLectures')}</span>
            <span className="text-[10px] text-slate-400 mt-0.5">HD Playable</span>
          </button>

          {/* 12. Saved & Offline */}
          <button 
            onClick={() => handleFeatureClick('downloads')}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-emerald-500/50 hover:bg-slate-800/80 transition-all group shadow-sm text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
              <BookmarkCheck className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-200">{t('savedOffline')}</span>
            <span className="text-[10px] text-slate-400 mt-0.5">My Library</span>
          </button>

          {/* 13. Guides & Syllabus */}
          <button 
            onClick={() => setActiveTab('books')}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/80 transition-all group shadow-sm text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
              <BookMarked className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-200">Guides</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Syllabus PDFs</span>
          </button>

          {/* 14. Daily Updates */}
          <button 
            onClick={() => handleFeatureClick('updates')}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/80 transition-all group shadow-sm text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-400 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
              <BellRing className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-200">{t('updates')}</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Exam Notices</span>
          </button>

          {/* 15. Support / Help */}
          <button 
            onClick={() => handleFeatureClick('support')}
            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/80 transition-all group shadow-sm text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-teal-500/15 text-teal-400 flex items-center justify-center mb-1.5 group-hover:scale-110 transition-transform">
              <Headphones className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-200">{t('supportDesk')}</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Help & FAQs</span>
          </button>
        </div>
      </div>

      {/* BOTTOM BANNER AD UNIT */}
      <AdUnit variant="banner" />

      {/* EDIT EXAM COUNTDOWN MODAL */}
      {editCountdownOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <form onSubmit={handleSaveCountdown} className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white space-y-3 shadow-2xl">
            <h3 className="font-bold text-sm">Customize Your Exam Target</h3>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Exam Title</label>
              <input 
                type="text" 
                required
                value={cdTitle}
                onChange={e => setCdTitle(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Exam Date</label>
              <input 
                type="date" 
                required
                value={cdDate}
                onChange={e => setCdDate(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button type="button" onClick={() => setEditCountdownOpen(false)} className="flex-1 py-2 rounded-xl bg-slate-800 text-xs font-semibold">Cancel</button>
              <button type="submit" className="flex-1 py-2 rounded-xl bg-indigo-600 text-xs font-bold text-white">Save Target</button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
