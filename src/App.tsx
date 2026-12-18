/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { AuthScreen } from './components/AuthScreen';
import { SplashScreen } from './components/SplashScreen';
import { Toast } from './components/Toast';
import { ShieldAlert, ArrowLeft, Loader2 } from 'lucide-react';
import { enableNativeScreenSecurity } from './utils/nativeSecurity';
import { AdSenseScriptLoader } from './components/AdSenseUnit';

// Lazy-loaded heavy tabs & modals for faster startup & low memory usage
const HomeTab = lazy(() => import('./components/tabs/HomeTab').then((m) => ({ default: m.HomeTab })));
const BooksTab = lazy(() => import('./components/tabs/BooksTab').then((m) => ({ default: m.BooksTab })));
const YouTubeTab = lazy(() => import('./components/tabs/YouTubeTab').then((m) => ({ default: m.YouTubeTab })));
const AccountTab = lazy(() => import('./components/tabs/AccountTab').then((m) => ({ default: m.AccountTab })));
const AIBotTab = lazy(() => import('./components/tabs/AIBotTab').then((m) => ({ default: m.AIBotTab })));
const FeatureDetailView = lazy(() => import('./components/views/FeatureDetailView').then((m) => ({ default: m.FeatureDetailView })));
const QuizView = lazy(() => import('./components/views/QuizView').then((m) => ({ default: m.QuizView })));
const BookReaderModal = lazy(() => import('./components/views/BookReaderModal').then((m) => ({ default: m.BookReaderModal })));
const AdminPanel = lazy(() => import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel })));
const AdminGateModal = lazy(() => import('./components/AdminGateModal').then((m) => ({ default: m.AdminGateModal })));
const StudyTimerModal = lazy(() => import('./components/StudyTimerModal').then((m) => ({ default: m.StudyTimerModal })));
const CheckoutModal = lazy(() => import('./components/CheckoutModal').then((m) => ({ default: m.CheckoutModal })));

const TabFallback: React.FC = () => (
  <div className="flex items-center justify-center py-20 text-slate-400">
    <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
  </div>
);

const MainContent: React.FC = () => {
  const { currentUser, impersonatingAdmin, returnToMasterAdmin, activeTab, activeView } = useApp();

  useEffect(() => {
    enableNativeScreenSecurity();
  }, []);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-indigo-600 selection:text-white">
      <AdSenseScriptLoader />
      <SplashScreen />

      {!currentUser ? (
        <AuthScreen />
      ) : (
        <>
          {impersonatingAdmin && (
            <div className="sticky top-0 z-50 bg-amber-600 text-slate-950 px-4 py-2 flex items-center justify-between gap-2 text-xs font-extrabold shadow-lg">
              <div className="flex items-center gap-2 truncate">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span className="truncate">Inspecting Account: {currentUser.name} ({currentUser.email})</span>
              </div>
              <button
                onClick={returnToMasterAdmin}
                className="px-3 py-1 rounded-lg bg-slate-950 text-amber-300 hover:bg-slate-900 flex items-center gap-1 shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Return to Master Admin
              </button>
            </div>
          )}

          <Navbar />

          <Suspense fallback={<TabFallback />}>
            {activeView ? (
              <FeatureDetailView />
            ) : (
              <>
                {activeTab === 'home' && <HomeTab />}
                {activeTab === 'books' && <BooksTab />}
                {activeTab === 'youtube' && <YouTubeTab />}
                {activeTab === 'account' && <AccountTab />}
                {activeTab === 'ai-bot' && <AIBotTab />}
              </>
            )}

            {/* Authenticated Modals */}
            <AdminGateModal />
            <AdminPanel />
            <BookReaderModal />
            <QuizView />
            <StudyTimerModal />
            <CheckoutModal />
          </Suspense>
        </>
      )}

      <Toast />
    </main>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}
