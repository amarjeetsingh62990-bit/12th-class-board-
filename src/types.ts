export type UserRole = 'student' | 'admin';
export type Language = 'en' | 'hi';

export interface BookmarkItem {
  id: string;
  type: 'note' | 'book' | 'question';
  title: string;
  subtitle: string;
  savedAt: string;
}

export interface OfflineItem {
  id: string;
  type: 'note' | 'book' | 'pyq';
  title: string;
  subject: string;
  savedAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  password?: string;
  role: UserRole;
  className: string;
  walletBalance: number;
  purchasedNotes: string[];
  purchasedBooks: string[];
  enrolledCourses: string[];
  quizAttempts: QuizAttempt[];
  bookmarks: BookmarkItem[];
  offlineDownloads: OfflineItem[];
  studyStreak: number;
  dailyQuizTarget: number;
  quizzesCompletedToday: number;
  chaptersCompleted: number;
  totalChaptersGoal: number;
  notifiedLiveClasses: string[];
  blocked?: boolean;
  isOnline?: boolean;
  lastActiveAt?: string;
  activeSessionId?: string;
  forceLoggedOutAt?: number;
  createdAt: string;
}

export interface AdminSession {
  id: string;
  device: string;
  email: string;
  loginAt: string;
}

export interface Banner {
  id: string;
  title: string;
  imageUrl: string;
  linkUrl?: string;
  order: number;
  active: boolean;
}

export interface Note {
  id: string;
  title: string;
  subject: string;
  category: 'free' | 'paid';
  price?: number;
  thumbnailUrl: string;
  fileUrl: string;
  description: string;
  downloadsCount: number;
  createdAt: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  subject: string;
  category: 'Textbook' | 'Guide' | 'Model Paper';
  priceType: 'free' | 'paid';
  price?: number;
  coverUrl: string;
  pdfUrl: string;
  description: string;
  pages: number;
  rating: number;
}

export interface Course {
  id: string;
  title: string;
  instructor: string;
  thumbnailUrl: string;
  videoUrl: string;
  chaptersCount: number;
  price: number;
  category: string;
  description: string;
  lessons: { id: string; title: string; duration: string; videoUrl: string }[];
}

export interface QuestionBankItem {
  id: string;
  question: string;
  answer: string;
  subject: string;
  classLevel: string;
  year: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
}

export interface Quiz {
  id: string;
  title: string;
  subject: string;
  durationMinutes: number;
  totalMarks: number;
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  quizId: string;
  quizTitle: string;
  score: number;
  totalMarks: number;
  accuracy: number;
  timeTakenSeconds: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  date: string;
  answers: Record<string, number>;
}

export interface Transaction {
  id: string;
  userId: string;
  userName: string;
  userEmail?: string;
  userPhone?: string;
  amount: number;
  purpose: string;
  type: 'credit' | 'debit';
  status: 'Success' | 'Pending' | 'Rejected';
  date: string;
  proofUrl?: string;
  utr?: string;
  itemId?: string;
  itemType?: 'note' | 'book' | 'course' | 'wallet';
  itemTitle?: string;
}

export interface PaymentSettings {
  qrImageUrl: string;
  upiId: string;
  merchantName: string;
  instructions: string;
  updatedAt?: string;
}

export interface AdSettings {
  publisherId: string;
  bannerSlotId: string;
  inFeedSlotId: string;
  admobAppId: string;
  adsEnabled: boolean;
  updatedAt?: string;
}

export interface CheckoutItem {
  id: string;
  type: 'note' | 'book' | 'course';
  title: string;
  subtitle?: string;
  coverUrl?: string;
  price: number;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  subject: string;
  message: string;
  status: 'Open' | 'Resolved';
  adminReply?: string;
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  date: string;
  important: boolean;
}

export interface ExamCountdown {
  title: string;
  targetDate: string; // YYYY-MM-DD
  subtitle: string;
}

export interface LiveClass {
  id: string;
  subject: string;
  topic: string;
  teacher: string;
  dateTime: string;
  streamUrl: string;
  status: 'live' | 'upcoming' | 'recorded';
}

export interface PYQPaper {
  id: string;
  title: string;
  subject: string;
  year: string;
  pdfUrl: string;
  durationMinutes: number;
  totalMarks: number;
  questions: QuizQuestion[];
}

export interface DoubtReply {
  id: string;
  userName: string;
  role: UserRole;
  text: string;
  createdAt: string;
}

export interface DoubtPost {
  id: string;
  userId: string;
  userName: string;
  subject: string;
  questionText: string;
  imageUrl?: string;
  createdAt: string;
  replies: DoubtReply[];
}

export interface Flashcard {
  id: string;
  subject: string;
  topic: string;
  front: string;
  back: string;
}

export interface FormulaItem {
  id: string;
  subject: string;
  title: string;
  formula: string;
  explanation: string;
}

export interface ReaderItem {
  id: string;
  type: 'book' | 'note' | 'pyq';
  title: string;
  authorOrSubject: string;
  category: string;
  pages: number;
  contentSections?: { heading: string; body: string; highlight?: string }[];
}
