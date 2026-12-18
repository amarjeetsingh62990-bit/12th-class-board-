import React, { createContext, useContext, useState, useEffect } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  User, Banner, Note, Book, Course, QuestionBankItem, Quiz, Transaction,
  SupportTicket, Announcement, QuizAttempt, Language, ExamCountdown,
  LiveClass, PYQPaper, DoubtPost, Flashcard, FormulaItem, ReaderItem, BookmarkItem, OfflineItem, AdminSession,
  PaymentSettings, AdSettings, CheckoutItem
} from '../types';
import {
  MASTER_ADMIN_USER, INITIAL_USERS, INITIAL_BANNERS, INITIAL_NOTES, INITIAL_BOOKS, INITIAL_COURSES,
  INITIAL_QUESTION_BANK, INITIAL_QUIZZES, INITIAL_TRANSACTIONS, INITIAL_SUPPORT_TICKETS,
  INITIAL_ANNOUNCEMENTS, INITIAL_EXAM_COUNTDOWN, INITIAL_LIVE_CLASSES,
  INITIAL_PYQ_PAPERS, INITIAL_DOUBTS, INITIAL_FLASHCARDS, INITIAL_FORMULAS, INITIAL_PAYMENT_SETTINGS,
  INITIAL_AD_SETTINGS
} from '../mockData';
import { TRANSLATIONS } from '../i18n';
import {
  MASTER_ADMIN_EMAIL,
  DEFAULT_MASTER_ADMIN_PIN,
  testFirestoreConnection,
  firebaseSignIn,
  firebaseRegister,
  firebaseSignOut,
  firebaseUpdatePassword,
  saveFirestoreDoc,
  deleteFirestoreDoc,
  fetchFirestoreCollection,
  clearFirestoreCollection,
} from '../services/firebaseService';
import { db, isFirebaseEnabled } from '../firebase';

function normalizeUser(u: any): User {
  if (!u || typeof u !== 'object') {
    return MASTER_ADMIN_USER;
  }
  return {
    ...u,
    purchasedNotes: Array.isArray(u.purchasedNotes) ? u.purchasedNotes : [],
    purchasedBooks: Array.isArray(u.purchasedBooks) ? u.purchasedBooks : [],
    enrolledCourses: Array.isArray(u.enrolledCourses) ? u.enrolledCourses : [],
    quizAttempts: Array.isArray(u.quizAttempts) ? u.quizAttempts : [],
    bookmarks: Array.isArray(u.bookmarks) ? u.bookmarks : [],
    offlineDownloads: Array.isArray(u.offlineDownloads) ? u.offlineDownloads : [],
    studyStreak: u.studyStreak ?? 0,
    dailyQuizTarget: u.dailyQuizTarget ?? 3,
    quizzesCompletedToday: u.quizzesCompletedToday ?? 0,
    chaptersCompleted: u.chaptersCompleted ?? 0,
    totalChaptersGoal: u.totalChaptersGoal ?? 15,
    notifiedLiveClasses: Array.isArray(u.notifiedLiveClasses) ? u.notifiedLiveClasses : [],
    walletBalance: typeof u.walletBalance === 'number' ? u.walletBalance : 0,
  };
}

function safeStorageRead<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    if (!saved || saved === 'undefined' || saved === 'null') return fallback;
    const parsed = JSON.parse(saved);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

interface AppContextType {
  currentUser: User | null;
  impersonatingAdmin: User | null;
  users: User[];
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;

  activeTab: 'home' | 'books' | 'youtube' | 'account' | 'ai-bot';
  setActiveTab: (tab: 'home' | 'books' | 'youtube' | 'account' | 'ai-bot') => void;
  isAdminOpen: boolean;
  setIsAdminOpen: (open: boolean) => void;
  isAdminUnlocked: boolean;
  adminGateOpen: boolean;
  setAdminGateOpen: (open: boolean) => void;
  openAdminGate: () => void;
  verifyAndUnlockAdmin: (email: string, pass: string) => boolean;
  lockAdminPanel: () => void;
  activeView: string | null;
  setActiveView: (view: string | null) => void;
  studyTimerOpen: boolean;
  setStudyTimerOpen: (open: boolean) => void;

  selectedReaderItem: ReaderItem | null;
  setSelectedReaderItem: (item: ReaderItem | null) => void;
  openBookInReader: (book: Book) => void;
  openNoteInReader: (note: Note) => void;
  openPYQInReader: (pyq: PYQPaper) => void;

  selectedQuiz: Quiz | null;
  setSelectedQuiz: (quiz: Quiz | null) => void;

  // Data
  banners: Banner[];
  notes: Note[];
  books: Book[];
  courses: Course[];
  questionBank: QuestionBankItem[];
  quizzes: Quiz[];
  transactions: Transaction[];
  supportTickets: SupportTicket[];
  announcements: Announcement[];
  examCountdown: ExamCountdown;
  liveClasses: LiveClass[];
  pyqPapers: PYQPaper[];
  doubts: DoubtPost[];
  flashcards: Flashcard[];
  formulas: FormulaItem[];
  adminSessions: AdminSession[];
  paymentSettings: PaymentSettings;
  adSettings: AdSettings;
  checkoutItem: CheckoutItem | null;
  setCheckoutItem: (item: CheckoutItem | null) => void;
  firebaseConnected: boolean;

  // Auth actions
  loginUser: (identifier: string, pass: string, expectedRole?: 'student' | 'admin') => boolean;
  registerUser: (name: string, email: string, phone: string, pass: string, className: string) => boolean;
  logoutUser: () => void;
  resetAdminPassword: (oldPass: string, newPass: string) => boolean;
  changeStudentPassword: (oldPass: string, newPass: string, identifier?: string) => boolean;

  // Student Actions
  addWalletBalance: (amount: number, purpose: string, proofUrl?: string, utr?: string) => void;
  purchaseItem: (itemId: string, itemType: 'note' | 'book' | 'course', price: number) => boolean;
  openCheckout: (item: CheckoutItem) => void;
  hasPendingPayment: (itemId: string, itemType: 'note' | 'book' | 'course') => boolean;
  submitCheckoutPaymentProof: (payload: { utr: string; proofUrl: string }) => boolean;
  submitQuizAttempt: (attempt: QuizAttempt) => void;
  createSupportTicket: (subject: string, message: string) => void;
  toggleBookmark: (item: Omit<BookmarkItem, 'savedAt'>) => void;
  isBookmarked: (id: string) => boolean;
  saveForOffline: (item: Omit<OfflineItem, 'savedAt'>) => void;
  removeOfflineDownload: (id: string) => void;
  isSavedOffline: (id: string) => boolean;
  toggleLiveClassNotify: (classId: string) => void;
  logCompletedChapter: () => void;
  updateStudentCountdown: (countdown: ExamCountdown) => void;
  addDoubtPost: (subject: string, questionText: string, imageUrl?: string) => void;
  addDoubtReply: (doubtId: string, text: string) => void;
  askAIAboutDoubt: (questionText: string) => void;

  // Admin Actions
  saveBanner: (banner: Banner) => void;
  deleteBanner: (id: string) => void;
  saveNote: (note: Note) => void;
  deleteNote: (id: string) => void;
  saveBook: (book: Book) => void;
  deleteBook: (id: string) => void;
  saveCourse: (course: Course) => void;
  deleteCourse: (id: string) => void;
  saveQuiz: (quiz: Quiz) => void;
  deleteQuiz: (id: string) => void;
  saveQuestion: (q: QuestionBankItem) => void;
  deleteQuestion: (id: string) => void;
  updateTransactionStatus: (id: string, status: 'Success' | 'Pending' | 'Rejected') => void;
  deleteTransaction: (id: string) => void;
  savePaymentSettings: (settings: PaymentSettings) => void;
  saveAdSettings: (settings: Omit<AdSettings, 'updatedAt' | 'adsEnabled'>) => boolean;
  adminCreditWallet: (userId: string, amount: number, isCredit: boolean) => void;
  adminToggleBlockUser: (userId: string) => void;
  adminUpdateUser: (user: User) => void;
  adminDeleteUser: (userId: string) => void;
  adminForceLogoutUser: (userId: string) => void;
  adminLoginAsUser: (userId: string) => void;
  returnToMasterAdmin: () => void;
  adminGrantOrRevokeAccess: (userId: string, itemId: string, itemType: 'note' | 'book' | 'course') => void;
  adminDeleteDoubt: (doubtId: string) => void;
  replySupportTicket: (ticketId: string, reply: string) => void;
  deleteSupportTicket: (ticketId: string) => void;
  adminResetSessions: () => void;
  saveExamCountdown: (countdown: ExamCountdown) => void;
  saveLiveClass: (lc: LiveClass) => void;
  deleteLiveClass: (id: string) => void;
  savePYQ: (pyq: PYQPaper) => void;
  deletePYQ: (id: string) => void;
  saveFlashcard: (fc: Flashcard) => void;
  deleteFlashcard: (id: string) => void;
  saveFormula: (fm: FormulaItem) => void;
  deleteFormula: (id: string) => void;
  saveAnnouncement: (ann: Announcement) => void;
  deleteAnnouncement: (id: string) => void;

  // AI Chat State
  aiChatHistory: { role: 'user' | 'model'; text: string }[];
  sendAIMessage: (prompt: string) => Promise<void>;
  clearAIChat: () => void;

  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_PREFIX = 'c12be_v2_';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem(`${STORAGE_PREFIX}lang`);
    return saved === 'hi' ? 'hi' : 'en';
  });

  const t = (key: string): string => {
    return TRANSLATIONS[language][key] || TRANSLATIONS.en[key] || key;
  };

  const CRED_VERSION_KEY = `${STORAGE_PREFIX}admin_creds_version`;
  const CURRENT_CRED_VERSION = '2026_2';

  // Mandatory Login-First: currentUser always defaults to null until authenticated
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_PREFIX}current_user`);
      if (!saved || saved === 'null' || saved === 'undefined') return null;
      const parsed = JSON.parse(saved);
      if (!parsed || typeof parsed !== 'object') return null;
      if (parsed.role === 'admin' && parsed.email?.toLowerCase() !== MASTER_ADMIN_EMAIL.toLowerCase()) {
        return null;
      }
      return normalizeUser(parsed);
    } catch {
      return null;
    }
  });

  const [impersonatingAdmin, setImpersonatingAdmin] = useState<User | null>(() => {
    const saved = safeStorageRead<User | null>(`${STORAGE_PREFIX}impersonating_admin`, null);
    return saved ? normalizeUser(saved) : null;
  });

  const [sessionLoginTs, setSessionLoginTs] = useState<number>(() => {
    const saved = Number(localStorage.getItem(`${STORAGE_PREFIX}session_ts`));
    return Number.isFinite(saved) && saved > 0 ? saved : Date.now();
  });

  const [users, setUsers] = useState<User[]>(() => {
    const parsed = safeStorageRead<any[]>(`${STORAGE_PREFIX}users`, INITIAL_USERS);
    if (!Array.isArray(parsed) || parsed.length === 0) return INITIAL_USERS;
    const normalized = parsed.filter(Boolean).map(normalizeUser).map(u =>
      u.role === 'admin'
        ? { ...u, email: MASTER_ADMIN_EMAIL, role: 'admin' as const }
        : u
    );
    const hasAdmin = normalized.some(u => u.role === 'admin');
    return hasAdmin ? normalized : [MASTER_ADMIN_USER, ...normalized];
  });

  const LOCAL_SESSION_KEY = `${STORAGE_PREFIX}active_session_id`;

  const [localSessionId, setLocalSessionId] = useState<string>(() => {
    try {
      return localStorage.getItem(LOCAL_SESSION_KEY) || '';
    } catch {
      return '';
    }
  });

  const [activeTab, setActiveTab] = useState<'home' | 'books' | 'youtube' | 'account' | 'ai-bot'>(() => {
    try {
      const saved = sessionStorage.getItem(`${STORAGE_PREFIX}active_tab`) || localStorage.getItem(`${STORAGE_PREFIX}active_tab`);
      if (saved === 'home' || saved === 'books' || saved === 'youtube' || saved === 'account' || saved === 'ai-bot') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'home';
  });
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [adminGateOpen, setAdminGateOpen] = useState(false);
  const [activeView, setActiveView] = useState<string | null>(() => {
    try {
      const saved = sessionStorage.getItem(`${STORAGE_PREFIX}active_view`);
      return saved && saved !== 'null' ? saved : null;
    } catch {
      return null;
    }
  });
  const [studyTimerOpen, setStudyTimerOpen] = useState(false);
  const [selectedReaderItem, setSelectedReaderItem] = useState<ReaderItem | null>(() => {
    try {
      const saved = sessionStorage.getItem(`${STORAGE_PREFIX}reader_item`);
      if (!saved || saved === 'null') return null;
      return JSON.parse(saved) as ReaderItem;
    } catch {
      return null;
    }
  });
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);

  const [banners, setBanners] = useState<Banner[]>(() => safeStorageRead(`${STORAGE_PREFIX}banners`, INITIAL_BANNERS));
  const [notes, setNotes] = useState<Note[]>(() => safeStorageRead(`${STORAGE_PREFIX}notes`, INITIAL_NOTES));
  const [books, setBooks] = useState<Book[]>(() => safeStorageRead(`${STORAGE_PREFIX}books`, INITIAL_BOOKS));
  const [courses, setCourses] = useState<Course[]>(() => safeStorageRead(`${STORAGE_PREFIX}courses`, INITIAL_COURSES));
  const [questionBank, setQuestionBank] = useState<QuestionBankItem[]>(() => safeStorageRead(`${STORAGE_PREFIX}qbank`, INITIAL_QUESTION_BANK));
  const [quizzes, setQuizzes] = useState<Quiz[]>(() => safeStorageRead(`${STORAGE_PREFIX}quizzes`, INITIAL_QUIZZES));
  const [transactions, setTransactions] = useState<Transaction[]>(() => safeStorageRead(`${STORAGE_PREFIX}transactions`, INITIAL_TRANSACTIONS));
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(() => safeStorageRead(`${STORAGE_PREFIX}tickets`, INITIAL_SUPPORT_TICKETS));
  const [announcements, setAnnouncements] = useState<Announcement[]>(() => safeStorageRead(`${STORAGE_PREFIX}announcements`, INITIAL_ANNOUNCEMENTS));
  const [examCountdown, setExamCountdown] = useState<ExamCountdown>(() => safeStorageRead(`${STORAGE_PREFIX}countdown`, INITIAL_EXAM_COUNTDOWN));
  const [liveClasses, setLiveClasses] = useState<LiveClass[]>(() => safeStorageRead(`${STORAGE_PREFIX}live_classes`, INITIAL_LIVE_CLASSES));
  const [pyqPapers, setPyqPapers] = useState<PYQPaper[]>(() => safeStorageRead(`${STORAGE_PREFIX}pyq`, INITIAL_PYQ_PAPERS));
  const [doubts, setDoubts] = useState<DoubtPost[]>(() => safeStorageRead(`${STORAGE_PREFIX}doubts`, INITIAL_DOUBTS));
  const [flashcards, setFlashcards] = useState<Flashcard[]>(() => safeStorageRead(`${STORAGE_PREFIX}flashcards`, INITIAL_FLASHCARDS));
  const [formulas, setFormulas] = useState<FormulaItem[]>(() => safeStorageRead(`${STORAGE_PREFIX}formulas`, INITIAL_FORMULAS));

  const [aiChatHistory, setAiChatHistory] = useState<{ role: 'user' | 'model'; text: string }[]>(() =>
    safeStorageRead(`${STORAGE_PREFIX}aichat`, [
      { role: 'model', text: 'Namaste! I am your Class 12 Board Excellence AI Study Assistant powered by Gemini. Ask any Physics, Chemistry, Mathematics, Biology, or Board exam question in Hindi or English!' }
    ])
  );

  const [adminPin, setAdminPin] = useState<string>(() => {
    const credVer = localStorage.getItem(CRED_VERSION_KEY);
    if (credVer !== CURRENT_CRED_VERSION) {
      localStorage.setItem(CRED_VERSION_KEY, CURRENT_CRED_VERSION);
      localStorage.setItem(`${STORAGE_PREFIX}admin_pin`, DEFAULT_MASTER_ADMIN_PIN);
      return DEFAULT_MASTER_ADMIN_PIN;
    }
    const saved = localStorage.getItem(`${STORAGE_PREFIX}admin_pin`);
    return saved || DEFAULT_MASTER_ADMIN_PIN;
  });

  const [adminSessions, setAdminSessions] = useState<AdminSession[]>(() =>
    safeStorageRead<AdminSession[]>(`${STORAGE_PREFIX}admin_sessions`, [])
  );

  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(() =>
    safeStorageRead<PaymentSettings>(`${STORAGE_PREFIX}payment_settings`, INITIAL_PAYMENT_SETTINGS)
  );
  const [adSettings, setAdSettings] = useState<AdSettings>(() =>
    safeStorageRead<AdSettings>(`${STORAGE_PREFIX}ad_settings`, INITIAL_AD_SETTINGS)
  );
  const [checkoutItem, setCheckoutItem] = useState<CheckoutItem | null>(null);

  const [firebaseConnected, setFirebaseConnected] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Boot Firestore check & sync if configured
  useEffect(() => {
    if (!isFirebaseEnabled) return;
    let cancelled = false;
    testFirestoreConnection().then(async (ok) => {
      if (cancelled || !ok) return;
      setFirebaseConnected(true);
      try {
        const [
          fbBanners, fbNotes, fbBooks, fbCourses, fbQBank, fbQuizzes,
          fbLive, fbPyq, fbFlashcards, fbFormulas, fbAnn, fbDoubts, fbUsers, fbTickets, fbTx, fbSettings
        ] = await Promise.all([
          fetchFirestoreCollection<Banner>('banners'),
          fetchFirestoreCollection<Note>('notes'),
          fetchFirestoreCollection<Book>('books'),
          fetchFirestoreCollection<Course>('courses'),
          fetchFirestoreCollection<QuestionBankItem>('questionBank'),
          fetchFirestoreCollection<Quiz>('quizzes'),
          fetchFirestoreCollection<LiveClass>('liveClasses'),
          fetchFirestoreCollection<PYQPaper>('pyqPapers'),
          fetchFirestoreCollection<Flashcard>('flashcards'),
          fetchFirestoreCollection<FormulaItem>('formulas'),
          fetchFirestoreCollection<Announcement>('announcements'),
          fetchFirestoreCollection<DoubtPost>('doubts'),
          fetchFirestoreCollection<User>('users'),
          fetchFirestoreCollection<SupportTicket>('supportTickets'),
          fetchFirestoreCollection<Transaction>('transactions'),
          fetchFirestoreCollection<any>('settings'),
        ]);
        if (cancelled) return;
        if (fbBanners?.length) setBanners(fbBanners);
        if (fbNotes?.length) setNotes(fbNotes);
        if (fbBooks?.length) setBooks(fbBooks);
        if (fbCourses?.length) setCourses(fbCourses);
        if (fbQBank?.length) setQuestionBank(fbQBank);
        if (fbQuizzes?.length) setQuizzes(fbQuizzes);
        if (fbLive?.length) setLiveClasses(fbLive);
        if (fbPyq?.length) setPyqPapers(fbPyq);
        if (fbFlashcards?.length) setFlashcards(fbFlashcards);
        if (fbFormulas?.length) setFormulas(fbFormulas);
        if (fbAnn?.length) setAnnouncements(fbAnn);
        if (fbDoubts?.length) setDoubts(fbDoubts);
        if (fbUsers?.length) {
          const normalized = fbUsers.map(normalizeUser).map(u =>
            u.role === 'admin'
              ? { ...u, email: MASTER_ADMIN_EMAIL, role: 'admin' as const }
              : u
          );
          const hasAdmin = normalized.some(u => u.role === 'admin');
          setUsers(hasAdmin ? normalized : [MASTER_ADMIN_USER, ...normalized]);
        }
        if (fbTickets?.length) setSupportTickets(fbTickets);
        if (fbTx?.length) setTransactions(fbTx);
        if (fbSettings?.length) {
          const qrDoc = fbSettings.find((s: any) => s.id === 'paymentQR');
          if (qrDoc) {
            setPaymentSettings(prev => ({
              ...prev,
              qrImageUrl: qrDoc.qrImageUrl ?? prev.qrImageUrl,
              upiId: qrDoc.upiId ?? prev.upiId,
              merchantName: qrDoc.merchantName ?? prev.merchantName,
              instructions: qrDoc.instructions ?? prev.instructions,
              updatedAt: qrDoc.updatedAt ?? prev.updatedAt,
            }));
          }
          const cdDoc = fbSettings.find((s: any) => s.id === 'examCountdown');
          if (cdDoc) {
            setExamCountdown({
              title: cdDoc.title || '',
              targetDate: cdDoc.targetDate || '',
              subtitle: cdDoc.subtitle || '',
            });
          }
          const adDoc = fbSettings.find((s: any) => s.id === 'adSettings');
          if (adDoc) {
            setAdSettings(prev => ({
              ...prev,
              publisherId: adDoc.publisherId ?? prev.publisherId,
              bannerSlotId: adDoc.bannerSlotId ?? prev.bannerSlotId,
              inFeedSlotId: adDoc.inFeedSlotId ?? prev.inFeedSlotId,
              admobAppId: adDoc.admobAppId ?? prev.admobAppId,
              adsEnabled: Boolean(adDoc.adsEnabled),
              updatedAt: adDoc.updatedAt ?? prev.updatedAt,
            }));
          }
        }
      } catch (e) {
        console.warn('Firestore initial sync skipped:', e);
      }
    });
    return () => { cancelled = true; };
  }, []);

  // Preserve scroll position and navigation state cleanly when switching apps / browser tabs
  useEffect(() => {
    try {
      const savedScroll = Number(sessionStorage.getItem(`${STORAGE_PREFIX}scroll_y`));
      if (Number.isFinite(savedScroll) && savedScroll > 0) {
        requestAnimationFrame(() => window.scrollTo(0, savedScroll));
      }
    } catch {
      // ignore
    }

    let scrollTimer: ReturnType<typeof setTimeout> | null = null;
    const saveScroll = () => {
      try {
        sessionStorage.setItem(`${STORAGE_PREFIX}scroll_y`, String(window.scrollY));
      } catch {
        // ignore
      }
    };

    const handleScroll = () => {
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(saveScroll, 120);
    };

    const handleVisibilityOrHide = () => {
      if (document.hidden) {
        saveScroll();
      } else {
        try {
          const savedScroll = Number(sessionStorage.getItem(`${STORAGE_PREFIX}scroll_y`));
          if (Number.isFinite(savedScroll) && savedScroll > 0) {
            requestAnimationFrame(() => window.scrollTo(0, savedScroll));
          }
        } catch {
          // ignore
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('pagehide', saveScroll);
    document.addEventListener('visibilitychange', handleVisibilityOrHide);
    return () => {
      if (scrollTimer) clearTimeout(scrollTimer);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('pagehide', saveScroll);
      document.removeEventListener('visibilitychange', handleVisibilityOrHide);
    };
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(`${STORAGE_PREFIX}active_tab`, activeTab);
      localStorage.setItem(`${STORAGE_PREFIX}active_tab`, activeTab);
    } catch {
      // ignore
    }
  }, [activeTab]);

  useEffect(() => {
    try {
      if (activeView) {
        sessionStorage.setItem(`${STORAGE_PREFIX}active_view`, activeView);
      } else {
        sessionStorage.removeItem(`${STORAGE_PREFIX}active_view`);
      }
    } catch {
      // ignore
    }
  }, [activeView]);

  useEffect(() => {
    try {
      if (selectedReaderItem) {
        sessionStorage.setItem(`${STORAGE_PREFIX}reader_item`, JSON.stringify(selectedReaderItem));
      } else {
        sessionStorage.removeItem(`${STORAGE_PREFIX}reader_item`);
      }
    } catch {
      // ignore
    }
  }, [selectedReaderItem]);

  // Real-time force-logout / block / single-device session watcher for active student
  useEffect(() => {
    if (!currentUser || currentUser.role !== 'student' || impersonatingAdmin) return;
    const matched = users.find(u => u.id === currentUser.id);
    if (matched?.blocked) {
      localStorage.removeItem(LOCAL_SESSION_KEY);
      setLocalSessionId('');
      setCurrentUser(null);
      setActiveView(null);
      setIsAdminOpen(false);
      showToast('Your account has been blocked by Master Admin.', 'error');
      return;
    }
    if (matched?.forceLoggedOutAt && matched.forceLoggedOutAt > sessionLoginTs) {
      localStorage.removeItem(LOCAL_SESSION_KEY);
      setLocalSessionId('');
      setCurrentUser(null);
      setActiveView(null);
      setIsAdminOpen(false);
      showToast('You were logged out by Master Admin.', 'info');
      return;
    }
    if (
      matched &&
      localSessionId &&
      ((matched.activeSessionId && matched.activeSessionId !== localSessionId) ||
        matched.activeSessionId === '')
    ) {
      localStorage.removeItem(LOCAL_SESSION_KEY);
      setLocalSessionId('');
      setCurrentUser(null);
      setActiveView(null);
      setIsAdminOpen(false);
      showToast('Session ended: only 1 active device session is allowed per account.', 'info');
    }
  }, [users, currentUser, impersonatingAdmin, sessionLoginTs, localSessionId]);

  // Cross-tab localStorage listener for single-device enforcement in local fallback mode
  useEffect(() => {
    if (!currentUser || currentUser.role !== 'student' || impersonatingAdmin) return;
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === `${STORAGE_PREFIX}users` && e.newValue) {
        try {
          const updatedUsers = JSON.parse(e.newValue) as User[];
          setUsers(updatedUsers.filter(Boolean).map(normalizeUser));
        } catch {
          // ignore
        }
      }
      if (e.key === LOCAL_SESSION_KEY && e.newValue !== localSessionId) {
        setCurrentUser(null);
        setActiveView(null);
        setIsAdminOpen(false);
        showToast('This account was signed in on another session.', 'info');
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [currentUser?.id, impersonatingAdmin, localSessionId]);

  useEffect(() => {
    if (!isFirebaseEnabled || !db || !currentUser || currentUser.role !== 'student' || impersonatingAdmin) return;
    const unsub = onSnapshot(
      doc(db, 'users', currentUser.id),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data() as User;
        if (data.blocked) {
          localStorage.removeItem(LOCAL_SESSION_KEY);
          setLocalSessionId('');
          setCurrentUser(null);
          setActiveView(null);
          showToast('Your account has been blocked by Master Admin.', 'error');
        } else if (data.forceLoggedOutAt && data.forceLoggedOutAt > sessionLoginTs) {
          localStorage.removeItem(LOCAL_SESSION_KEY);
          setLocalSessionId('');
          setCurrentUser(null);
          setActiveView(null);
          showToast('Your session was terminated by Master Admin.', 'info');
        } else if (
          localSessionId &&
          ((data.activeSessionId && data.activeSessionId !== localSessionId) ||
            data.activeSessionId === '')
        ) {
          localStorage.removeItem(LOCAL_SESSION_KEY);
          setLocalSessionId('');
          setCurrentUser(null);
          setActiveView(null);
          showToast('Session ended: only 1 active device is allowed per account.', 'info');
        }
      },
      () => {}
    );
    return () => unsub();
  }, [currentUser?.id, impersonatingAdmin, sessionLoginTs, localSessionId]);

  // Persist state changes
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}lang`, language); }, [language]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}current_user`, JSON.stringify(currentUser)); }, [currentUser]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}impersonating_admin`, JSON.stringify(impersonatingAdmin)); }, [impersonatingAdmin]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}session_ts`, String(sessionLoginTs)); }, [sessionLoginTs]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}users`, JSON.stringify(users)); }, [users]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}banners`, JSON.stringify(banners)); }, [banners]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}notes`, JSON.stringify(notes)); }, [notes]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}books`, JSON.stringify(books)); }, [books]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}courses`, JSON.stringify(courses)); }, [courses]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}qbank`, JSON.stringify(questionBank)); }, [questionBank]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}quizzes`, JSON.stringify(quizzes)); }, [quizzes]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}transactions`, JSON.stringify(transactions)); }, [transactions]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}tickets`, JSON.stringify(supportTickets)); }, [supportTickets]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}announcements`, JSON.stringify(announcements)); }, [announcements]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}countdown`, JSON.stringify(examCountdown)); }, [examCountdown]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}live_classes`, JSON.stringify(liveClasses)); }, [liveClasses]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}pyq`, JSON.stringify(pyqPapers)); }, [pyqPapers]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}doubts`, JSON.stringify(doubts)); }, [doubts]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}flashcards`, JSON.stringify(flashcards)); }, [flashcards]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}formulas`, JSON.stringify(formulas)); }, [formulas]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}aichat`, JSON.stringify(aiChatHistory)); }, [aiChatHistory]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}admin_pin`, adminPin); }, [adminPin]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}admin_sessions`, JSON.stringify(adminSessions)); }, [adminSessions]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}payment_settings`, JSON.stringify(paymentSettings)); }, [paymentSettings]);
  useEffect(() => { localStorage.setItem(`${STORAGE_PREFIX}ad_settings`, JSON.stringify(adSettings)); }, [adSettings]);

  const updateCurrentAndUsers = (updated: User) => {
    setCurrentUser(updated);
    setUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
    if (isFirebaseEnabled) {
      saveFirestoreDoc('users', updated.id, updated).catch(() => {});
    }
  };

  // Reader helpers
  const openBookInReader = (book: Book) => {
    setSelectedReaderItem({
      id: book.id,
      type: 'book',
      title: book.title,
      authorOrSubject: `By ${book.author} • ${book.subject}`,
      category: book.category,
      pages: book.pages || 180,
      contentSections: [
        {
          heading: 'Book Overview & Core Concepts',
          body: (book.description || book.title) + ' Pay careful attention to highlighted theorems, worked examples, and chapter-end summaries.',
          highlight: `Subject Focus: ${book.subject} — Complete Syllabus Coverage`
        }
      ]
    });
  };

  const openNoteInReader = (note: Note) => {
    setSelectedReaderItem({
      id: note.id,
      type: 'note',
      title: note.title,
      authorOrSubject: note.subject,
      category: note.category === 'free' ? 'Free Study Note' : 'Premium Study Note',
      pages: 12,
      contentSections: [
        {
          heading: `${note.subject} — Chapter Revision Notes`,
          body: (note.description || note.title) + ' Includes step-by-step derivations, diagrams, and exam-focused points.',
          highlight: 'Key Takeaway: Review formulas, constants, and SI units for board exam accuracy.'
        }
      ]
    });
  };

  const openPYQInReader = (pyq: PYQPaper) => {
    setSelectedReaderItem({
      id: pyq.id,
      type: 'pyq',
      title: pyq.title,
      authorOrSubject: `${pyq.subject} • Year ${pyq.year}`,
      category: 'Previous Year Paper',
      pages: Math.max(1, pyq.questions.length),
      contentSections: pyq.questions.length > 0
        ? pyq.questions.map((q, idx) => ({
            heading: `Question ${idx + 1}`,
            body: `${q.question}\n\nOptions:\n${q.options.map((opt, i) => `${String.fromCharCode(65 + i)}) ${opt}`).join('\n')}`,
            highlight: `Answer: ${String.fromCharCode(65 + q.correctAnswer)}) ${q.options[q.correctAnswer]}${q.explanation ? ` — ${q.explanation}` : ''}`
          }))
        : [{ heading: pyq.title, body: `Subject: ${pyq.subject} (${pyq.year})`, highlight: 'Uploaded by Master Admin' }]
    });
  };

  const openAdminGate = () => {
    setIsAdminOpen(false);
    setIsAdminUnlocked(false);
    setAdminGateOpen(true);
  };

  const verifyAndUnlockAdmin = (email: string, pass: string): boolean => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !pass || cleanEmail !== MASTER_ADMIN_EMAIL.toLowerCase() || pass !== adminPin) {
      setIsAdminUnlocked(false);
      setIsAdminOpen(false);
      showToast('Access Denied! Invalid Admin Email or Password.', 'error');
      return false;
    }

    const adminUser: User = {
      ...(users.find(u => u.role === 'admin') || MASTER_ADMIN_USER),
      email: MASTER_ADMIN_EMAIL,
      role: 'admin',
      isOnline: true,
      lastActiveAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
    };
    setImpersonatingAdmin(null);
    setCurrentUser(adminUser);
    setUsers(prev => prev.map(u => (u.role === 'admin' ? adminUser : u)));
    setAdminGateOpen(false);
    setIsAdminUnlocked(true);
    setIsAdminOpen(true);
    if (isFirebaseEnabled) {
      firebaseSignIn(MASTER_ADMIN_EMAIL, pass).catch(() => {});
    }
    showToast('Master Admin Verified! Admin Panel Unlocked.', 'success');
    return true;
  };

  const lockAdminPanel = () => {
    setIsAdminOpen(false);
    setIsAdminUnlocked(false);
    setAdminGateOpen(false);
    setActiveView(null);
    setActiveTab('home');
    showToast('Admin Panel locked. Returned to Home safely.', 'info');
  };

  const loginUser = (identifier: string, pass: string, expectedRole?: 'student' | 'admin'): boolean => {
    const cleanId = identifier.trim().toLowerCase();
    const digitsOnly = identifier.replace(/\D/g, '');
    const isAdminEmail = cleanId === MASTER_ADMIN_EMAIL.toLowerCase();

    if (expectedRole === 'admin') {
      if (cleanId !== MASTER_ADMIN_EMAIL.toLowerCase() || pass !== adminPin) {
        showToast('Access Denied! Invalid Admin Email or Password.', 'error');
        return false;
      }
    }

    if (isAdminEmail) {
      if (pass !== adminPin) {
        showToast('Access Denied! Invalid Admin Email or Password.', 'error');
        return false;
      }
      const adminUser: User = {
        ...(users.find(u => u.role === 'admin') || MASTER_ADMIN_USER),
        email: cleanId,
        role: 'admin',
        isOnline: true,
        lastActiveAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      };
      setImpersonatingAdmin(null);
      setSessionLoginTs(Date.now());
      setCurrentUser(adminUser);
      setUsers(prev => prev.map(u => u.role === 'admin' ? adminUser : u));
      setActiveTab('home');
      setActiveView(null);
      setIsAdminUnlocked(true);
      setIsAdminOpen(true);

      const newSession: AdminSession = {
        id: `sess-${Date.now()}`,
        device: navigator.userAgent.includes('Mobile') ? 'Mobile Browser' : 'Desktop Browser',
        email: cleanId,
        loginAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      };
      setAdminSessions(prev => [newSession, ...prev]);
      if (isFirebaseEnabled) {
        firebaseSignIn(cleanId, pass).catch(() => {});
        saveFirestoreDoc('adminSessions', newSession.id, newSession).catch(() => {});
      }
      showToast('Master Admin Logged in Successfully!', 'success');
      return true;
    }

    const found = users.find(
      u =>
        u.role !== 'admin' &&
        (u.email.toLowerCase() === cleanId || (digitsOnly.length === 10 && (u.phone || '').replace(/\D/g, '') === digitsOnly))
    );

    if (!found) {
      showToast('No student account found with that Email or Phone number.', 'error');
      return false;
    }

    if (found.blocked) {
      showToast('Your account has been blocked by Master Admin. Contact support.', 'error');
      return false;
    }

    if (found.password && found.password !== pass) {
      showToast('Incorrect password. Please try again.', 'error');
      return false;
    }

    // Strict 1 User = 1 Active Device/Session check
    const existingDeviceToken = localStorage.getItem(LOCAL_SESSION_KEY) || '';
    if (found.activeSessionId && found.activeSessionId !== existingDeviceToken) {
      showToast('This account is already logged in on another device. Only 1 device is allowed.', 'error');
      return false;
    }

    const nowTs = Date.now();
    const newSessionId = `dev-${nowTs}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(LOCAL_SESSION_KEY, newSessionId);
    setLocalSessionId(newSessionId);

    const loggedInStudent: User = {
      ...found,
      isOnline: true,
      activeSessionId: newSessionId,
      lastActiveAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
    };
    setImpersonatingAdmin(null);
    setSessionLoginTs(nowTs);
    setCurrentUser(loggedInStudent);
    setUsers(prev => prev.map(u => u.id === loggedInStudent.id ? loggedInStudent : u));
    setActiveTab('home');
    setActiveView(null);
    setIsAdminOpen(false);
    if (isFirebaseEnabled) {
      firebaseSignIn(found.email, pass).catch(() => {});
      saveFirestoreDoc('users', loggedInStudent.id, loggedInStudent).catch(() => {});
    }
    showToast(`Welcome back, ${found.name}!`, 'success');
    return true;
  };

  // Registration redirects to Login screen (does NOT auto-login)
  const registerUser = (name: string, email: string, phone: string, pass: string, className: string): boolean => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.replace(/\D/g, '');

    if (cleanPhone.length !== 10) {
      showToast('Please enter a valid 10-digit phone number.', 'error');
      return false;
    }
    if (cleanEmail === MASTER_ADMIN_EMAIL.toLowerCase()) {
      showToast('This email is reserved for Master Admin.', 'error');
      return false;
    }
    const existingEmail = users.find(u => u.email.toLowerCase() === cleanEmail);
    if (existingEmail) {
      showToast('Email is already registered. Please sign in.', 'error');
      return false;
    }
    const existingPhone = users.find(u => (u.phone || '').replace(/\D/g, '') === cleanPhone);
    if (existingPhone) {
      showToast('Phone number is already registered. Please sign in.', 'error');
      return false;
    }

    const newUser: User = {
      id: `student-${Date.now()}`,
      name: name.trim(),
      email: cleanEmail,
      phone: cleanPhone,
      password: pass,
      role: 'student',
      className,
      walletBalance: 0,
      purchasedNotes: [],
      purchasedBooks: [],
      enrolledCourses: [],
      quizAttempts: [],
      bookmarks: [],
      offlineDownloads: [],
      studyStreak: 0,
      dailyQuizTarget: 3,
      quizzesCompletedToday: 0,
      chaptersCompleted: 0,
      totalChaptersGoal: 15,
      notifiedLiveClasses: [],
      blocked: false,
      isOnline: false,
      activeSessionId: '',
      createdAt: new Date().toISOString()
    };

    setUsers(prev => [...prev, newUser]);
    if (isFirebaseEnabled) {
      firebaseRegister(cleanEmail, pass).catch(() => {});
      saveFirestoreDoc('users', newUser.id, newUser).catch(() => {});
    }
    showToast('Registration successful! Please sign in with your credentials.', 'success');
    return true;
  };

  const logoutUser = () => {
    if (currentUser && !impersonatingAdmin) {
      const updated: User = { ...currentUser, isOnline: false, activeSessionId: '' };
      setUsers(prev => prev.map(u => u.id === currentUser.id ? updated : u));
      if (isFirebaseEnabled && currentUser.role === 'student') {
        saveFirestoreDoc('users', currentUser.id, updated).catch(() => {});
      }
    }
    localStorage.removeItem(LOCAL_SESSION_KEY);
    setLocalSessionId('');
    try {
      sessionStorage.removeItem(`${STORAGE_PREFIX}active_view`);
      sessionStorage.removeItem(`${STORAGE_PREFIX}reader_item`);
      sessionStorage.removeItem(`${STORAGE_PREFIX}scroll_y`);
    } catch {
      // ignore
    }
    setCurrentUser(null);
    setImpersonatingAdmin(null);
    setIsAdminOpen(false);
    setIsAdminUnlocked(false);
    setAdminGateOpen(false);
    setActiveView(null);
    setSelectedReaderItem(null);
    if (isFirebaseEnabled) {
      firebaseSignOut().catch(() => {});
    }
    showToast('Logged out successfully.', 'info');
  };

  // STRICT Password Reset: MUST verify exact matching Old/Current password
  const resetAdminPassword = (oldPass: string, newPass: string): boolean => {
    if (!oldPass || oldPass !== adminPin) {
      showToast('Current / Old Master Admin Password is incorrect!', 'error');
      return false;
    }
    if (!newPass || newPass.length < 4) {
      showToast('New password must be at least 4 characters.', 'error');
      return false;
    }
    setAdminPin(newPass);
    if (isFirebaseEnabled) {
      firebaseUpdatePassword(newPass).catch(() => {});
    }
    showToast('Master Admin Password updated successfully!', 'success');
    return true;
  };

  const changeStudentPassword = (oldPass: string, newPass: string, identifier?: string): boolean => {
    const cleanId = (identifier || '').trim().toLowerCase();
    const digitsOnly = (identifier || '').replace(/\D/g, '');
    const targetUser = currentUser && currentUser.role === 'student'
      ? currentUser
      : users.find(
          u =>
            u.role === 'student' &&
            (u.email.toLowerCase() === cleanId || (digitsOnly.length === 10 && (u.phone || '').replace(/\D/g, '') === digitsOnly))
        );

    if (!targetUser) {
      showToast('Student account not found.', 'error');
      return false;
    }
    if (!oldPass || targetUser.password !== oldPass) {
      showToast('Current / Old Password does not match!', 'error');
      return false;
    }
    if (!newPass || newPass.length < 4) {
      showToast('New password must be at least 4 characters.', 'error');
      return false;
    }

    const updated = { ...targetUser, password: newPass };
    setUsers(prev => prev.map(u => u.id === targetUser.id ? updated : u));
    if (currentUser?.id === targetUser.id) {
      setCurrentUser(updated);
    }
    if (isFirebaseEnabled) {
      saveFirestoreDoc('users', targetUser.id, updated).catch(() => {});
      firebaseUpdatePassword(newPass).catch(() => {});
    }
    showToast('Password updated successfully!', 'success');
    return true;
  };

  const addWalletBalance = (amount: number, purpose: string, proofUrl?: string, utr?: string) => {
    if (!currentUser) return;
    const isManualProof = Boolean(proofUrl || utr);
    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      userId: currentUser.id,
      userName: currentUser.name,
      userEmail: currentUser.email,
      userPhone: currentUser.phone,
      amount,
      purpose,
      type: 'credit',
      status: isManualProof ? 'Pending' : 'Success',
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      proofUrl,
      utr,
      itemType: 'wallet',
      itemTitle: 'Study Wallet Top-up',
    };

    setTransactions(prev => [newTx, ...prev]);
    if (isFirebaseEnabled) {
      saveFirestoreDoc('transactions', newTx.id, newTx).catch(() => {});
    }

    if (!isManualProof) {
      updateCurrentAndUsers({ ...currentUser, walletBalance: currentUser.walletBalance + amount });
      showToast(`Successfully added ₹${amount} to wallet!`, 'success');
    } else {
      showToast('Payment submitted! Waiting for Admin approval.', 'info');
    }
  };

  const hasPendingPayment = (itemId: string, itemType: 'note' | 'book' | 'course'): boolean => {
    if (!currentUser) return false;
    return transactions.some(
      tx =>
        tx.userId === currentUser.id &&
        tx.itemId === itemId &&
        tx.itemType === itemType &&
        tx.status === 'Pending'
    );
  };

  const openCheckout = (item: CheckoutItem) => {
    if (!currentUser) return;
    if (hasPendingPayment(item.id, item.type)) {
      showToast('Your payment for this item is already pending verification.', 'info');
      return;
    }
    setCheckoutItem(item);
  };

  const submitCheckoutPaymentProof = ({ utr, proofUrl }: { utr: string; proofUrl: string }): boolean => {
    if (!currentUser || !checkoutItem) return false;
    const cleanUtr = utr.trim();
    if (!cleanUtr) {
      showToast('Please enter your UTR / Transaction Reference ID.', 'error');
      return false;
    }
    if (!proofUrl) {
      showToast('Please upload your payment screenshot.', 'error');
      return false;
    }

    const typeLabel =
      checkoutItem.type === 'book' ? 'Book' : checkoutItem.type === 'note' ? 'Paid Note' : 'Course';

    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      userId: currentUser.id,
      userName: currentUser.name,
      userEmail: currentUser.email,
      userPhone: currentUser.phone,
      amount: checkoutItem.price,
      purpose: `${typeLabel}: ${checkoutItem.title}`,
      type: 'debit',
      status: 'Pending',
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      proofUrl,
      utr: cleanUtr,
      itemId: checkoutItem.id,
      itemType: checkoutItem.type,
      itemTitle: checkoutItem.title,
    };

    setTransactions(prev => [newTx, ...prev]);
    if (isFirebaseEnabled) {
      saveFirestoreDoc('transactions', newTx.id, newTx).catch(() => {});
    }
    setCheckoutItem(null);
    showToast('Payment submitted! Waiting for Admin approval.', 'success');
    return true;
  };

  const purchaseItem = (itemId: string, itemType: 'note' | 'book' | 'course', price: number): boolean => {
    if (!currentUser) return false;

    if (currentUser.walletBalance < price) {
      showToast('Insufficient wallet balance! Please pay via UPI QR Code.', 'error');
      return false;
    }

    const updatedUser = { ...currentUser, walletBalance: currentUser.walletBalance - price };
    let purpose = '';
    let itemTitle = itemId;

    if (itemType === 'note') {
      if (updatedUser.purchasedNotes.includes(itemId)) return true;
      updatedUser.purchasedNotes = [...updatedUser.purchasedNotes, itemId];
      const note = notes.find(n => n.id === itemId);
      itemTitle = note?.title || itemId;
      purpose = `Purchased Note: ${itemTitle}`;
    } else if (itemType === 'book') {
      if (updatedUser.purchasedBooks.includes(itemId)) return true;
      updatedUser.purchasedBooks = [...updatedUser.purchasedBooks, itemId];
      const book = books.find(b => b.id === itemId);
      itemTitle = book?.title || itemId;
      purpose = `Purchased Book: ${itemTitle}`;
    } else if (itemType === 'course') {
      if (updatedUser.enrolledCourses.includes(itemId)) return true;
      updatedUser.enrolledCourses = [...updatedUser.enrolledCourses, itemId];
      const course = courses.find(c => c.id === itemId);
      itemTitle = course?.title || itemId;
      purpose = `Enrolled Course: ${itemTitle}`;
    }

    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      userId: currentUser.id,
      userName: currentUser.name,
      userEmail: currentUser.email,
      userPhone: currentUser.phone,
      amount: price,
      purpose,
      type: 'debit',
      status: 'Success',
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      itemId,
      itemType,
      itemTitle,
    };

    updateCurrentAndUsers(updatedUser);
    setTransactions(prev => [newTx, ...prev]);
    if (isFirebaseEnabled) {
      saveFirestoreDoc('transactions', newTx.id, newTx).catch(() => {});
    }
    showToast('Purchase successful! Unlocked immediately.', 'success');
    return true;
  };

  const submitQuizAttempt = (attempt: QuizAttempt) => {
    if (!currentUser) return;
    const updatedUser: User = {
      ...currentUser,
      quizAttempts: [attempt, ...currentUser.quizAttempts],
      quizzesCompletedToday: currentUser.quizzesCompletedToday + 1,
      studyStreak: currentUser.quizzesCompletedToday === 0 ? currentUser.studyStreak + 1 : currentUser.studyStreak
    };
    updateCurrentAndUsers(updatedUser);
    showToast(`Quiz completed! Score: ${attempt.score}/${attempt.totalMarks} (${attempt.accuracy}%)`, 'success');
  };

  const createSupportTicket = (subject: string, message: string) => {
    if (!currentUser) return;
    const newTicket: SupportTicket = {
      id: `sup-${Date.now()}`,
      userId: currentUser.id,
      userName: currentUser.name,
      userEmail: currentUser.email,
      subject,
      message,
      status: 'Open',
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    setSupportTickets(prev => [newTicket, ...prev]);
    if (isFirebaseEnabled) {
      saveFirestoreDoc('supportTickets', newTicket.id, newTicket).catch(() => {});
    }
    showToast('Support ticket raised successfully!', 'success');
  };

  // Bookmarks & Offline Downloads
  const isBookmarked = (id: string) => {
    return currentUser?.bookmarks.some(b => b.id === id) || false;
  };

  const toggleBookmark = (item: Omit<BookmarkItem, 'savedAt'>) => {
    if (!currentUser) return;
    const exists = currentUser.bookmarks.some(b => b.id === item.id);
    const updatedBookmarks = exists
      ? currentUser.bookmarks.filter(b => b.id !== item.id)
      : [{ ...item, savedAt: new Date().toISOString().split('T')[0] }, ...currentUser.bookmarks];
    updateCurrentAndUsers({ ...currentUser, bookmarks: updatedBookmarks });
    showToast(exists ? 'Removed from Bookmarks' : 'Saved to Bookmarks!', exists ? 'info' : 'success');
  };

  const isSavedOffline = (id: string) => {
    return currentUser?.offlineDownloads.some(d => d.id === id) || false;
  };

  const saveForOffline = (item: Omit<OfflineItem, 'savedAt'>) => {
    if (!currentUser) return;
    if (currentUser.offlineDownloads.some(d => d.id === item.id)) {
      showToast('Already available in Offline Downloads!', 'info');
      return;
    }
    const updatedDownloads = [
      { ...item, savedAt: new Date().toISOString().split('T')[0] },
      ...currentUser.offlineDownloads
    ];
    updateCurrentAndUsers({ ...currentUser, offlineDownloads: updatedDownloads });
    showToast(`"${item.title}" downloaded for offline reading!`, 'success');
  };

  const removeOfflineDownload = (id: string) => {
    if (!currentUser) return;
    const updatedDownloads = currentUser.offlineDownloads.filter(d => d.id !== id);
    updateCurrentAndUsers({ ...currentUser, offlineDownloads: updatedDownloads });
    showToast('Removed from Offline Downloads', 'info');
  };

  const toggleLiveClassNotify = (classId: string) => {
    if (!currentUser) return;
    const exists = currentUser.notifiedLiveClasses.includes(classId);
    const updated = exists
      ? currentUser.notifiedLiveClasses.filter(id => id !== classId)
      : [...currentUser.notifiedLiveClasses, classId];
    updateCurrentAndUsers({ ...currentUser, notifiedLiveClasses: updated });
    showToast(exists ? 'Class reminder turned off' : 'Reminder set! You will be notified before class starts.', exists ? 'info' : 'success');
  };

  const logCompletedChapter = () => {
    if (!currentUser) return;
    const nextChapters = Math.min(currentUser.totalChaptersGoal, currentUser.chaptersCompleted + 1);
    updateCurrentAndUsers({ ...currentUser, chaptersCompleted: nextChapters });
    showToast('Great job! +1 chapter logged in your study goal.', 'success');
  };

  const updateStudentCountdown = (countdown: ExamCountdown) => {
    setExamCountdown(countdown);
    showToast('Exam countdown updated!', 'success');
  };

  // Doubt Corner
  const addDoubtPost = (subject: string, questionText: string, imageUrl?: string) => {
    if (!currentUser) return;
    const post: DoubtPost = {
      id: `dbt-${Date.now()}`,
      userId: currentUser.id,
      userName: currentUser.name,
      subject,
      questionText,
      imageUrl,
      createdAt: 'Just now',
      replies: []
    };
    setDoubts(prev => [post, ...prev]);
    if (isFirebaseEnabled) {
      saveFirestoreDoc('doubts', post.id, post).catch(() => {});
    }
    showToast('Your doubt has been posted!', 'success');
  };

  const addDoubtReply = (doubtId: string, text: string) => {
    if (!currentUser) return;
    setDoubts(prev => prev.map(d => {
      if (d.id === doubtId) {
        const updatedDoubt: DoubtPost = {
          ...d,
          replies: [
            ...d.replies,
            {
              id: `rep-${Date.now()}`,
              userName: currentUser.name,
              role: currentUser.role,
              text,
              createdAt: 'Just now'
            }
          ]
        };
        if (isFirebaseEnabled) {
          saveFirestoreDoc('doubts', doubtId, updatedDoubt).catch(() => {});
        }
        return updatedDoubt;
      }
      return d;
    }));
    showToast('Reply posted!', 'success');
  };

  const askAIAboutDoubt = (questionText: string) => {
    setActiveView(null);
    setActiveTab('ai-bot');
    sendAIMessage(`Please solve this Class 12 doubt step-by-step:\n"${questionText}"`);
  };

  // Admin Actions (Master Admin Superuser Control)
  const saveBanner = (banner: Banner) => {
    setBanners(prev => {
      const exists = prev.find(b => b.id === banner.id);
      if (exists) return prev.map(b => b.id === banner.id ? banner : b);
      return [...prev, banner];
    });
    if (isFirebaseEnabled) saveFirestoreDoc('banners', banner.id, banner).catch(() => {});
    showToast('Banner saved successfully!', 'success');
  };

  const deleteBanner = (id: string) => {
    setBanners(prev => prev.filter(b => b.id !== id));
    if (isFirebaseEnabled) deleteFirestoreDoc('banners', id).catch(() => {});
    showToast('Banner permanently deleted.', 'info');
  };

  const saveNote = (note: Note) => {
    setNotes(prev => {
      const exists = prev.find(n => n.id === note.id);
      if (exists) return prev.map(n => n.id === note.id ? note : n);
      return [note, ...prev];
    });
    if (isFirebaseEnabled) saveFirestoreDoc('notes', note.id, note).catch(() => {});
    showToast('Note saved successfully!', 'success');
  };

  const deleteNote = (id: string) => {
    setNotes(prev => prev.filter(n => n.id !== id));
    if (isFirebaseEnabled) deleteFirestoreDoc('notes', id).catch(() => {});
    showToast('Note permanently deleted.', 'info');
  };

  const saveBook = (book: Book) => {
    setBooks(prev => {
      const exists = prev.find(b => b.id === book.id);
      if (exists) return prev.map(b => b.id === book.id ? book : b);
      return [book, ...prev];
    });
    if (isFirebaseEnabled) saveFirestoreDoc('books', book.id, book).catch(() => {});
    showToast('Book saved successfully!', 'success');
  };

  const deleteBook = (id: string) => {
    setBooks(prev => prev.filter(b => b.id !== id));
    if (isFirebaseEnabled) deleteFirestoreDoc('books', id).catch(() => {});
    showToast('Book permanently deleted.', 'info');
  };

  const saveCourse = (course: Course) => {
    setCourses(prev => {
      const exists = prev.find(c => c.id === course.id);
      if (exists) return prev.map(c => c.id === course.id ? course : c);
      return [course, ...prev];
    });
    if (isFirebaseEnabled) saveFirestoreDoc('courses', course.id, course).catch(() => {});
    showToast('Course saved successfully!', 'success');
  };

  const deleteCourse = (id: string) => {
    setCourses(prev => prev.filter(c => c.id !== id));
    if (isFirebaseEnabled) deleteFirestoreDoc('courses', id).catch(() => {});
    showToast('Course permanently deleted.', 'info');
  };

  const saveQuiz = (quiz: Quiz) => {
    setQuizzes(prev => {
      const exists = prev.find(q => q.id === quiz.id);
      if (exists) return prev.map(q => q.id === quiz.id ? quiz : q);
      return [quiz, ...prev];
    });
    if (isFirebaseEnabled) saveFirestoreDoc('quizzes', quiz.id, quiz).catch(() => {});
    showToast('Test / Quiz saved successfully!', 'success');
  };

  const deleteQuiz = (id: string) => {
    setQuizzes(prev => prev.filter(q => q.id !== id));
    if (isFirebaseEnabled) deleteFirestoreDoc('quizzes', id).catch(() => {});
    showToast('Quiz permanently deleted.', 'info');
  };

  const saveQuestion = (q: QuestionBankItem) => {
    setQuestionBank(prev => {
      const exists = prev.find(item => item.id === q.id);
      if (exists) return prev.map(item => item.id === q.id ? q : item);
      return [q, ...prev];
    });
    if (isFirebaseEnabled) saveFirestoreDoc('questionBank', q.id, q).catch(() => {});
    showToast('Question saved successfully!', 'success');
  };

  const deleteQuestion = (id: string) => {
    setQuestionBank(prev => prev.filter(q => q.id !== id));
    if (isFirebaseEnabled) deleteFirestoreDoc('questionBank', id).catch(() => {});
    showToast('Question permanently deleted.', 'info');
  };

  const updateTransactionStatus = (id: string, status: 'Success' | 'Pending' | 'Rejected') => {
    const targetTx = transactions.find(t => t.id === id);
    if (!targetTx) return;

    if (status === 'Success' && targetTx.status !== 'Success') {
      const unlockUserRecord = (u: User): User => {
        const updated = { ...u };
        if (targetTx.itemId && targetTx.itemType && targetTx.itemType !== 'wallet') {
          if (targetTx.itemType === 'book' && !u.purchasedBooks.includes(targetTx.itemId)) {
            updated.purchasedBooks = [...u.purchasedBooks, targetTx.itemId];
          } else if (targetTx.itemType === 'note' && !u.purchasedNotes.includes(targetTx.itemId)) {
            updated.purchasedNotes = [...u.purchasedNotes, targetTx.itemId];
          } else if (targetTx.itemType === 'course' && !u.enrolledCourses.includes(targetTx.itemId)) {
            updated.enrolledCourses = [...u.enrolledCourses, targetTx.itemId];
          }
        } else {
          updated.walletBalance = u.walletBalance + targetTx.amount;
        }
        return updated;
      };

      setUsers(uList =>
        uList.map(u => {
          if (u.id === targetTx.userId) {
            const updatedUser = unlockUserRecord(u);
            if (isFirebaseEnabled) saveFirestoreDoc('users', u.id, updatedUser).catch(() => {});
            return updatedUser;
          }
          return u;
        })
      );

      if (currentUser && currentUser.id === targetTx.userId) {
        setCurrentUser(unlockUserRecord(currentUser));
      }
    }

    setTransactions(prev =>
      prev.map(tx => {
        if (tx.id === id) {
          const updatedTx = { ...tx, status };
          if (isFirebaseEnabled) saveFirestoreDoc('transactions', id, updatedTx).catch(() => {});
          return updatedTx;
        }
        return tx;
      })
    );

    if (status === 'Success') {
      showToast(
        targetTx.itemId && targetTx.itemType && targetTx.itemType !== 'wallet'
          ? 'Payment approved & item unlocked for student!'
          : 'Payment approved & wallet credited!',
        'success'
      );
    } else if (status === 'Rejected') {
      showToast('Payment order rejected.', 'info');
    } else {
      showToast(`Transaction marked as ${status}`, 'info');
    }
  };

  const deleteTransaction = (id: string) => {
    setTransactions(prev => prev.filter(tx => tx.id !== id));
    if (isFirebaseEnabled) deleteFirestoreDoc('transactions', id).catch(() => {});
    showToast('Transaction record deleted.', 'info');
  };

  const savePaymentSettings = (settings: PaymentSettings) => {
    const clean: PaymentSettings = {
      ...settings,
      qrImageUrl: settings.qrImageUrl.trim(),
      upiId: settings.upiId.trim(),
      merchantName: settings.merchantName.trim() || 'Class 12 Board Excellence',
      instructions: settings.instructions.trim() || INITIAL_PAYMENT_SETTINGS.instructions,
      updatedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
    };
    setPaymentSettings(clean);
    if (isFirebaseEnabled) {
      saveFirestoreDoc('settings', 'paymentQR', clean).catch(() => {});
    }
    showToast('Payment QR & UPI Settings saved!', 'success');
  };

  const saveAdSettings = (settings: Omit<AdSettings, 'updatedAt' | 'adsEnabled'>): boolean => {
    const pubId = settings.publisherId.trim();
    const bannerSlot = settings.bannerSlotId.trim();
    const inFeedSlot = settings.inFeedSlotId.trim();
    const admobAppId = settings.admobAppId.trim();

    if (pubId && !/^ca-pub-\d{6,24}$/.test(pubId)) {
      showToast('Enter a valid AdSense Publisher ID (e.g., ca-pub-1234567890123456).', 'error');
      return false;
    }

    if (admobAppId && !/^ca-app-pub-\d{6,24}~\d{6,20}$/.test(admobAppId)) {
      showToast('AdMob App ID should look like ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY.', 'error');
      return false;
    }

    const adsEnabled = Boolean(pubId);
    const clean: AdSettings = {
      publisherId: pubId,
      bannerSlotId: bannerSlot,
      inFeedSlotId: inFeedSlot,
      admobAppId,
      adsEnabled,
      updatedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
    };

    setAdSettings(clean);
    try {
      localStorage.setItem(`${STORAGE_PREFIX}ad_settings`, JSON.stringify(clean));
    } catch {
      // ignore
    }
    if (isFirebaseEnabled) {
      saveFirestoreDoc('settings', 'adSettings', clean).catch(() => {});
    }
    fetch('/api/ads-config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ publisherId: pubId }),
    }).catch(() => {});

    showToast(
      adsEnabled
        ? 'Real Google AdSense & AdMob Ads activated!'
        : 'AdSense IDs cleared. Real ads deactivated.',
      adsEnabled ? 'success' : 'info'
    );
    return true;
  };

  const adminCreditWallet = (userId: string, amount: number, isCredit: boolean) => {
    const finalAmount = isCredit ? amount : -amount;
    setUsers(prev => prev.map(u => {
      if (u.id === userId) {
        const newBal = Math.max(0, u.walletBalance + finalAmount);
        const updated = { ...u, walletBalance: newBal };
        if (currentUser && currentUser.id === userId) setCurrentUser(updated);
        if (isFirebaseEnabled) saveFirestoreDoc('users', userId, updated).catch(() => {});
        return updated;
      }
      return u;
    }));
    showToast(`Wallet ${isCredit ? 'credited' : 'debited'} successfully!`, 'success');
  };

  const adminToggleBlockUser = (userId: string) => {
    setUsers(prev => prev.map(u => {
      if (u.id === userId && u.role !== 'admin') {
        const updated = { ...u, blocked: !u.blocked, isOnline: u.blocked ? u.isOnline : false };
        if (isFirebaseEnabled) saveFirestoreDoc('users', userId, updated).catch(() => {});
        showToast(`${updated.name} ${updated.blocked ? 'blocked' : 'unblocked'}.`, 'info');
        return updated;
      }
      return u;
    }));
  };

  const adminUpdateUser = (updatedUser: User) => {
    setUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u));
    if (currentUser && currentUser.id === updatedUser.id) setCurrentUser(updatedUser);
    if (isFirebaseEnabled) saveFirestoreDoc('users', updatedUser.id, updatedUser).catch(() => {});
    showToast('Student account updated!', 'success');
  };

  const adminDeleteUser = (userId: string) => {
    setUsers(prev => prev.filter(u => u.id !== userId || u.role === 'admin'));
    if (isFirebaseEnabled) deleteFirestoreDoc('users', userId).catch(() => {});
    showToast('Student account permanently deleted.', 'info');
  };

  const adminForceLogoutUser = (userId: string) => {
    const ts = Date.now();
    setUsers(prev => prev.map(u => {
      if (u.id === userId && u.role !== 'admin') {
        const updated: User = { ...u, isOnline: false, activeSessionId: '', forceLoggedOutAt: ts };
        if (isFirebaseEnabled) saveFirestoreDoc('users', userId, updated).catch(() => {});
        return updated;
      }
      return u;
    }));
    showToast('Student session terminated & active device unlocked (Force Logged Out).', 'success');
  };

  const adminLoginAsUser = (userId: string) => {
    if (currentUser?.role !== 'admin') return;
    const target = users.find(u => u.id === userId && u.role !== 'admin');
    if (!target) return;
    setImpersonatingAdmin(currentUser);
    setCurrentUser(target);
    setIsAdminOpen(false);
    setIsAdminUnlocked(false);
    setActiveTab('home');
    setActiveView(null);
    showToast(`Inspecting account as ${target.name}`, 'info');
  };

  const returnToMasterAdmin = () => {
    if (!impersonatingAdmin) return;
    setCurrentUser(impersonatingAdmin);
    setImpersonatingAdmin(null);
    setActiveView(null);
    setActiveTab('home');
    setIsAdminOpen(false);
    setIsAdminUnlocked(false);
    setAdminGateOpen(true);
    showToast('Returned to Master Admin account. Verify credentials to unlock Admin Panel.', 'info');
  };

  const adminGrantOrRevokeAccess = (userId: string, itemId: string, itemType: 'note' | 'book' | 'course') => {
    setUsers(prev => prev.map(u => {
      if (u.id !== userId) return u;
      const updated = { ...u };
      if (itemType === 'note') {
        const has = u.purchasedNotes.includes(itemId);
        updated.purchasedNotes = has ? u.purchasedNotes.filter(id => id !== itemId) : [...u.purchasedNotes, itemId];
        showToast(has ? 'Note access revoked' : 'Note access granted!', 'success');
      } else if (itemType === 'book') {
        const has = u.purchasedBooks.includes(itemId);
        updated.purchasedBooks = has ? u.purchasedBooks.filter(id => id !== itemId) : [...u.purchasedBooks, itemId];
        showToast(has ? 'Book access revoked' : 'Book access granted!', 'success');
      } else {
        const has = u.enrolledCourses.includes(itemId);
        updated.enrolledCourses = has ? u.enrolledCourses.filter(id => id !== itemId) : [...u.enrolledCourses, itemId];
        showToast(has ? 'Course access revoked' : 'Course access granted!', 'success');
      }
      if (currentUser && currentUser.id === userId) setCurrentUser(updated);
      if (isFirebaseEnabled) saveFirestoreDoc('users', userId, updated).catch(() => {});
      return updated;
    }));
  };

  const adminDeleteDoubt = (doubtId: string) => {
    setDoubts(prev => prev.filter(d => d.id !== doubtId));
    if (isFirebaseEnabled) deleteFirestoreDoc('doubts', doubtId).catch(() => {});
    showToast('Doubt post permanently deleted.', 'info');
  };

  const replySupportTicket = (ticketId: string, reply: string) => {
    setSupportTickets(prev => prev.map(t => {
      if (t.id === ticketId) {
        const updated = { ...t, adminReply: reply, status: 'Resolved' as const };
        if (isFirebaseEnabled) saveFirestoreDoc('supportTickets', ticketId, updated).catch(() => {});
        return updated;
      }
      return t;
    }));
    showToast('Reply sent to student!', 'success');
  };

  const deleteSupportTicket = (ticketId: string) => {
    setSupportTickets(prev => prev.filter(t => t.id !== ticketId));
    if (isFirebaseEnabled) deleteFirestoreDoc('supportTickets', ticketId).catch(() => {});
    showToast('Support ticket permanently deleted.', 'info');
  };

  const adminResetSessions = () => {
    setAdminSessions([]);
    if (isFirebaseEnabled) clearFirestoreCollection('adminSessions').catch(() => {});
    showToast('All active admin sessions reset to 0!', 'success');
  };

  const saveExamCountdown = (countdown: ExamCountdown) => {
    setExamCountdown(countdown);
    if (isFirebaseEnabled) saveFirestoreDoc('settings', 'examCountdown', countdown).catch(() => {});
    showToast('Exam Countdown updated globally!', 'success');
  };

  const saveLiveClass = (lc: LiveClass) => {
    setLiveClasses(prev => {
      const exists = prev.find(c => c.id === lc.id);
      if (exists) return prev.map(c => c.id === lc.id ? lc : c);
      return [lc, ...prev];
    });
    if (isFirebaseEnabled) saveFirestoreDoc('liveClasses', lc.id, lc).catch(() => {});
    showToast('Live Class saved!', 'success');
  };

  const deleteLiveClass = (id: string) => {
    setLiveClasses(prev => prev.filter(c => c.id !== id));
    if (isFirebaseEnabled) deleteFirestoreDoc('liveClasses', id).catch(() => {});
    showToast('Live Class permanently deleted.', 'info');
  };

  const savePYQ = (pyq: PYQPaper) => {
    setPyqPapers(prev => {
      const exists = prev.find(p => p.id === pyq.id);
      if (exists) return prev.map(p => p.id === pyq.id ? pyq : p);
      return [pyq, ...prev];
    });
    if (isFirebaseEnabled) saveFirestoreDoc('pyqPapers', pyq.id, pyq).catch(() => {});
    showToast('Model / PYQ Paper saved!', 'success');
  };

  const deletePYQ = (id: string) => {
    setPyqPapers(prev => prev.filter(p => p.id !== id));
    if (isFirebaseEnabled) deleteFirestoreDoc('pyqPapers', id).catch(() => {});
    showToast('Model Paper permanently deleted.', 'info');
  };

  const saveFlashcard = (fc: Flashcard) => {
    setFlashcards(prev => {
      const exists = prev.find(f => f.id === fc.id);
      if (exists) return prev.map(f => f.id === fc.id ? fc : f);
      return [fc, ...prev];
    });
    if (isFirebaseEnabled) saveFirestoreDoc('flashcards', fc.id, fc).catch(() => {});
    showToast('Flashcard saved!', 'success');
  };

  const deleteFlashcard = (id: string) => {
    setFlashcards(prev => prev.filter(f => f.id !== id));
    if (isFirebaseEnabled) deleteFirestoreDoc('flashcards', id).catch(() => {});
    showToast('Flashcard permanently deleted.', 'info');
  };

  const saveFormula = (fm: FormulaItem) => {
    setFormulas(prev => {
      const exists = prev.find(f => f.id === fm.id);
      if (exists) return prev.map(f => f.id === fm.id ? fm : f);
      return [fm, ...prev];
    });
    if (isFirebaseEnabled) saveFirestoreDoc('formulas', fm.id, fm).catch(() => {});
    showToast('Formula item saved!', 'success');
  };

  const deleteFormula = (id: string) => {
    setFormulas(prev => prev.filter(f => f.id !== id));
    if (isFirebaseEnabled) deleteFirestoreDoc('formulas', id).catch(() => {});
    showToast('Formula item permanently deleted.', 'info');
  };

  const saveAnnouncement = (ann: Announcement) => {
    setAnnouncements(prev => [ann, ...prev]);
    if (isFirebaseEnabled) saveFirestoreDoc('announcements', ann.id, ann).catch(() => {});
    showToast('Announcement published!', 'success');
  };

  const deleteAnnouncement = (id: string) => {
    setAnnouncements(prev => prev.filter(a => a.id !== id));
    if (isFirebaseEnabled) deleteFirestoreDoc('announcements', id).catch(() => {});
    showToast('Announcement permanently deleted.', 'info');
  };

  // Live Google Gemini AI Chat
  const sendAIMessage = async (prompt: string) => {
    if (!prompt.trim()) return;
    const newHistory = [...aiChatHistory, { role: 'user' as const, text: prompt }];
    setAiChatHistory(newHistory);

    try {
      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, history: aiChatHistory })
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setAiChatHistory([...newHistory, { role: 'model', text: `⚠️ ${data.error || 'AI service returned an error. Please try again.'}` }]);
        return;
      }
      setAiChatHistory([...newHistory, { role: 'model', text: data.reply }]);
    } catch (e) {
      console.error(e);
      setAiChatHistory([...newHistory, { role: 'model', text: '⚠️ Network error connecting to Gemini AI service. Please check your connection.' }]);
    }
  };

  const clearAIChat = () => {
    setAiChatHistory([
      { role: 'model', text: 'Chat cleared. Ask any Class 12 study question in Hindi or English!' }
    ]);
    showToast('AI Chat history cleared', 'info');
  };

  return (
    <AppContext.Provider value={{
      currentUser, impersonatingAdmin, users, language, setLanguage, t,
      activeTab, setActiveTab,
      isAdminOpen, setIsAdminOpen,
      isAdminUnlocked, adminGateOpen, setAdminGateOpen,
      openAdminGate, verifyAndUnlockAdmin, lockAdminPanel,
      activeView, setActiveView, studyTimerOpen, setStudyTimerOpen,
      selectedReaderItem, setSelectedReaderItem, openBookInReader, openNoteInReader, openPYQInReader,
      selectedQuiz, setSelectedQuiz,
      banners, notes, books, courses, questionBank, quizzes, transactions, supportTickets, announcements,
      examCountdown, liveClasses, pyqPapers, doubts, flashcards, formulas, adminSessions,
      paymentSettings, adSettings, checkoutItem, setCheckoutItem, firebaseConnected,
      loginUser, registerUser, logoutUser, resetAdminPassword, changeStudentPassword,
      addWalletBalance, purchaseItem, openCheckout, hasPendingPayment, submitCheckoutPaymentProof,
      submitQuizAttempt, createSupportTicket,
      toggleBookmark, isBookmarked, saveForOffline, removeOfflineDownload, isSavedOffline,
      toggleLiveClassNotify, logCompletedChapter, updateStudentCountdown,
      addDoubtPost, addDoubtReply, askAIAboutDoubt,
      saveBanner, deleteBanner, saveNote, deleteNote, saveBook, deleteBook,
      saveCourse, deleteCourse, saveQuiz, deleteQuiz, saveQuestion, deleteQuestion,
      updateTransactionStatus, deleteTransaction, savePaymentSettings, saveAdSettings,
      adminCreditWallet, adminToggleBlockUser, adminUpdateUser, adminDeleteUser,
      adminForceLogoutUser, adminLoginAsUser, returnToMasterAdmin, adminGrantOrRevokeAccess, adminDeleteDoubt,
      replySupportTicket, deleteSupportTicket, adminResetSessions,
      saveExamCountdown, saveLiveClass, deleteLiveClass, savePYQ, deletePYQ,
      saveFlashcard, deleteFlashcard, saveFormula, deleteFormula, saveAnnouncement, deleteAnnouncement,
      aiChatHistory, sendAIMessage, clearAIChat,
      toast, showToast
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
