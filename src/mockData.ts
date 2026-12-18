import { 
  Banner, Note, Book, Course, QuestionBankItem, Quiz, Transaction, 
  SupportTicket, Announcement, User, ExamCountdown, LiveClass, 
  PYQPaper, DoubtPost, Flashcard, FormulaItem, PaymentSettings, AdSettings
} from './types';

// Zero dummy students or pre-loaded content:
// Only the official Master Admin account exists by default.
export const MASTER_ADMIN_USER: User = {
  id: 'admin-1',
  name: 'Master Admin',
  email: 'amarjeetsingh62990@gmail.com',
  role: 'admin',
  className: 'Class 12 Board Excellence',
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
  isOnline: false,
  createdAt: new Date().toISOString()
};

export const INITIAL_USERS: User[] = [MASTER_ADMIN_USER];

export const INITIAL_EXAM_COUNTDOWN: ExamCountdown = {
  title: '',
  targetDate: '',
  subtitle: ''
};

export const INITIAL_LIVE_CLASSES: LiveClass[] = [];
export const INITIAL_PYQ_PAPERS: PYQPaper[] = [];
export const INITIAL_DOUBTS: DoubtPost[] = [];
export const INITIAL_FLASHCARDS: Flashcard[] = [];
export const INITIAL_FORMULAS: FormulaItem[] = [];
export const INITIAL_BANNERS: Banner[] = [];
export const INITIAL_NOTES: Note[] = [];
export const INITIAL_BOOKS: Book[] = [];
export const INITIAL_COURSES: Course[] = [];
export const INITIAL_QUESTION_BANK: QuestionBankItem[] = [];
export const INITIAL_QUIZZES: Quiz[] = [];
export const INITIAL_TRANSACTIONS: Transaction[] = [];
export const INITIAL_SUPPORT_TICKETS: SupportTicket[] = [];
export const INITIAL_ANNOUNCEMENTS: Announcement[] = [];

export const INITIAL_PAYMENT_SETTINGS: PaymentSettings = {
  qrImageUrl: '',
  upiId: '',
  merchantName: 'Class 12 Board Excellence',
  instructions:
    '1. Scan this QR Code using PhonePe / GPay / Paytm.\n2. Pay the exact amount.\n3. Enter your 12-digit UTR / Transaction ID and upload the payment screenshot below.'
};

export const INITIAL_AD_SETTINGS: AdSettings = {
  publisherId: '',
  bannerSlotId: '',
  inFeedSlotId: '',
  admobAppId: '',
  adsEnabled: false,
};
