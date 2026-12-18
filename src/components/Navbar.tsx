import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Home, BookOpen, PlayCircle, User as UserIcon, Bot, Bell, Shield, Search, X, Sparkles, Languages } from 'lucide-react';
import { AppLogo, APP_NAME } from './AppLogo';

export const Navbar: React.FC = () => {
  const {
    activeTab, setActiveTab,
    currentUser, openAdminGate,
    announcements,
    setActiveView, language, setLanguage, t
  } = useApp();

  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setActiveView(`search:${searchQuery}`);
    setSearchOpen(false);
    setSearchQuery('');
  };

  return (
    <>
      {/* TOP HEADER (No Login button since users are already authenticated inside) */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-3 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <AppLogo className="w-10 h-10 shrink-0 border border-amber-400/40 shadow-md" />
          <div className="min-w-0">
            <h1 className="text-xs sm:text-sm font-extrabold text-amber-100 tracking-tight truncate">
              {APP_NAME}
            </h1>
            <p className="text-[11px] text-slate-400 leading-tight truncate">
              {currentUser ? `Hi, ${currentUser.name.split(' ')[0]}` : APP_NAME}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Language Toggle EN / HI */}
          <button
            onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-indigo-300 border border-slate-700/70 text-[11px] font-bold transition-all"
            title="Switch Language (English / Hindi)"
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{language === 'en' ? 'EN' : 'हिं'}</span>
          </button>

          {/* Search Trigger */}
          <button
            onClick={() => setSearchOpen(true)}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition-all"
            title="Search Notes, Books & Quizzes"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Notifications Bell */}
          <div className="relative">
            <button
              onClick={() => setNotifOpen(!notifOpen)}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition-all relative"
            >
              <Bell className="w-4 h-4" />
              {announcements.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl z-50 p-4 text-slate-100 animate-fade-in">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
                  <h4 className="font-bold text-sm flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-indigo-400" /> Announcements ({announcements.length})
                  </h4>
                  <button onClick={() => setNotifOpen(false)} className="text-slate-400 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {announcements.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6">No announcements uploaded yet.</p>
                  ) : (
                    announcements.map(ann => (
                      <div key={ann.id} className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/50">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-semibold text-indigo-400">{ann.title}</span>
                          <span className="text-[10px] text-slate-500">{ann.date}</span>
                        </div>
                        <p className="text-xs text-slate-300">{ann.content}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Admin Panel Gate Button — ALWAYS opens Master Admin Verification / Login modal */}
          {currentUser && (
            <button
              onClick={openAdminGate}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs shadow-lg shadow-amber-600/30 transition-all"
              title="Master Admin Verification"
            >
              <Shield className="w-3.5 h-3.5" /> Admin
            </button>
          )}
        </div>
      </header>

      {/* SEARCH MODAL */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-4 text-white">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
              <h3 className="font-bold text-sm">Search Study Material</h3>
              <button onClick={() => setSearchOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  autoFocus
                  placeholder="Search physics, integration, chemistry notes..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button type="submit" className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold">
                Search
              </button>
            </form>
          </div>
        </div>
      )}

      {/* FIXED BOTTOM NAVIGATION BAR (5 RESPONSIVE TABS) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-lg border-t border-slate-800 px-1.5 py-2">
        <div className="max-w-lg mx-auto grid grid-cols-5 gap-1">
          <button
            onClick={() => { setActiveTab('home'); setActiveView(null); }}
            className={`flex flex-col items-center justify-center gap-1 px-1 py-1.5 rounded-2xl transition-all ${activeTab === 'home' ? 'text-indigo-400 bg-indigo-600/15 font-bold shadow-inner' : 'text-slate-400 hover:text-slate-200 font-medium'}`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px] sm:text-[11px] truncate max-w-full">{t('home')}</span>
          </button>

          <button
            onClick={() => { setActiveTab('books'); setActiveView(null); }}
            className={`flex flex-col items-center justify-center gap-1 px-1 py-1.5 rounded-2xl transition-all ${activeTab === 'books' ? 'text-indigo-400 bg-indigo-600/15 font-bold shadow-inner' : 'text-slate-400 hover:text-slate-200 font-medium'}`}
          >
            <BookOpen className="w-5 h-5" />
            <span className="text-[10px] sm:text-[11px] truncate max-w-full">{t('books')}</span>
          </button>

          <button
            onClick={() => {
              try {
                sessionStorage.removeItem('c12be_v2_ent_app');
                sessionStorage.removeItem('c12be_v2_ent_player');
              } catch {
                // ignore
              }
              setActiveTab('youtube');
              setActiveView(null);
              window.dispatchEvent(new CustomEvent('c12be:open-entertainment-menu'));
            }}
            className={`flex flex-col items-center justify-center gap-1 px-1 py-1.5 rounded-2xl transition-all ${activeTab === 'youtube' ? 'text-rose-400 bg-rose-600/15 font-bold shadow-inner' : 'text-slate-400 hover:text-slate-200 font-medium'}`}
          >
            <PlayCircle className="w-5 h-5" />
            <span className="text-[10px] sm:text-[11px] truncate max-w-full">{t('youtube')}</span>
          </button>

          <button
            onClick={() => { setActiveTab('account'); setActiveView(null); }}
            className={`flex flex-col items-center justify-center gap-1 px-1 py-1.5 rounded-2xl transition-all ${activeTab === 'account' ? 'text-indigo-400 bg-indigo-600/15 font-bold shadow-inner' : 'text-slate-400 hover:text-slate-200 font-medium'}`}
          >
            <UserIcon className="w-5 h-5" />
            <span className="text-[10px] sm:text-[11px] truncate max-w-full">{t('account')}</span>
          </button>

          <button
            onClick={() => { setActiveTab('ai-bot'); setActiveView(null); }}
            className={`flex flex-col items-center justify-center gap-1 px-1 py-1.5 rounded-2xl transition-all ${activeTab === 'ai-bot' ? 'text-indigo-400 bg-indigo-600/15 font-bold shadow-inner' : 'text-slate-400 hover:text-slate-200 font-medium'}`}
          >
            <Bot className="w-5 h-5" />
            <span className="text-[10px] sm:text-[11px] truncate max-w-full">{t('aiBot')}</span>
          </button>
        </div>
      </nav>
    </>
  );
};
