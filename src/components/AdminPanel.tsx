import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  X, Image, FileText, BookOpen, Video, HelpCircle, 
  Award, Users, MessageSquare, Settings, Plus, Trash2, Edit2, CheckCircle2, XCircle, RefreshCw,
  CalendarClock, Radio, ScrollText, Layers, MessagesSquare, BellRing, Upload, Ban, Key, Database, Loader2,
  LogIn, Power, ShieldAlert, Lock, QrCode, Eye, CreditCard, DollarSign, ExternalLink, Copy, Check, Download, Smartphone, Globe, Megaphone
} from 'lucide-react';
import { Banner, Note, Book, Course, QuestionBankItem, Quiz, QuizQuestion, LiveClass, PYQPaper, Flashcard, FormulaItem, User } from '../types';
import { AppLogo, APP_NAME } from './AppLogo';
import { uploadFileToStorage } from '../services/firebaseService';
import { formatAdsTxtLine, isValidPublisherId } from './AdSenseUnit';

export const AdminPanel: React.FC = () => {
  const { 
    currentUser,
    isAdminOpen, isAdminUnlocked, lockAdminPanel,
    banners, saveBanner, deleteBanner,
    notes, saveNote, deleteNote,
    books, saveBook, deleteBook,
    courses, saveCourse, deleteCourse,
    questionBank, saveQuestion, deleteQuestion,
    quizzes, saveQuiz, deleteQuiz,
    users, transactions, updateTransactionStatus, deleteTransaction, adminCreditWallet,
    paymentSettings, savePaymentSettings,
    adSettings, saveAdSettings,
    adminToggleBlockUser, adminUpdateUser, adminDeleteUser, adminForceLogoutUser, adminLoginAsUser, adminGrantOrRevokeAccess,
    adminDeleteDoubt,
    supportTickets, replySupportTicket, deleteSupportTicket, adminResetSessions, adminSessions, firebaseConnected,
    examCountdown, saveExamCountdown,
    liveClasses, saveLiveClass, deleteLiveClass,
    pyqPapers, savePYQ, deletePYQ,
    flashcards, saveFlashcard, deleteFlashcard,
    formulas, saveFormula, deleteFormula,
    doubts, addDoubtReply,
    announcements, saveAnnouncement, deleteAnnouncement,
    resetAdminPassword,
    showToast
  } = useApp();

  const [activeAdminTab, setActiveAdminTab] = useState<
    'banners' | 'payments' | 'monetization' | 'notes' | 'books' | 'courses' | 'live' | 'pyq' | 'flashcards' | 'doubts' | 'announcements' | 'qbank' | 'quizzes' | 'users' | 'tickets' | 'settings'
  >('banners');

  // Payments & QR Settings states
  const [paymentSubTab, setPaymentSubTab] = useState<'qr' | 'orders'>('orders');
  const [orderFilter, setOrderFilter] = useState<'All' | 'Pending' | 'Success' | 'Rejected'>('All');
  const [qrImageUrl, setQrImageUrl] = useState(paymentSettings.qrImageUrl);
  const [upiId, setUpiId] = useState(paymentSettings.upiId);
  const [merchantName, setMerchantName] = useState(paymentSettings.merchantName);
  const [payInstructions, setPayInstructions] = useState(paymentSettings.instructions);
  const [proofZoomUrl, setProofZoomUrl] = useState<string | null>(null);

  // Ads & Monetization Settings (AdSense & AdMob) states
  const [adPubId, setAdPubId] = useState(adSettings.publisherId);
  const [adBannerSlot, setAdBannerSlot] = useState(adSettings.bannerSlotId);
  const [adInFeedSlot, setAdInFeedSlot] = useState(adSettings.inFeedSlotId);
  const [admobAppId, setAdmobAppId] = useState(adSettings.admobAppId);
  const [copiedAdsTxt, setCopiedAdsTxt] = useState(false);

  useEffect(() => {
    setAdPubId(adSettings.publisherId);
    setAdBannerSlot(adSettings.bannerSlotId);
    setAdInFeedSlot(adSettings.inFeedSlotId);
    setAdmobAppId(adSettings.admobAppId);
  }, [adSettings.publisherId, adSettings.bannerSlotId, adSettings.inFeedSlotId, adSettings.admobAppId]);

  // Modals for editing/adding
  const [bannerModal, setBannerModal] = useState<Banner | null>(null);
  const [noteModal, setNoteModal] = useState<Note | null>(null);
  const [bookModal, setBookModal] = useState<Book | null>(null);
  const [courseModal, setCourseModal] = useState<Course | null>(null);
  const [qModal, setQModal] = useState<QuestionBankItem | null>(null);
  const [quizModal, setQuizModal] = useState<Quiz | null>(null);
  const [lcModal, setLcModal] = useState<LiveClass | null>(null);
  const [pyqModal, setPyqModal] = useState<PYQPaper | null>(null);
  const [fcModal, setFcModal] = useState<Flashcard | null>(null);
  const [fmModal, setFmModal] = useState<FormulaItem | null>(null);
  const [userEditModal, setUserEditModal] = useState<User | null>(null);
  const [accessModalUserId, setAccessModalUserId] = useState<string | null>(null);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  // Custom delete confirmation modal state (avoids window.confirm)
  const [deleteConfirm, setDeleteConfirm] = useState<{ title: string; message: string; onConfirm: () => void } | null>(null);
  const askDelete = (title: string, message: string, onConfirm: () => void) => {
    setDeleteConfirm({ title, message, onConfirm });
  };

  // Strict Master Admin password change state
  const [adminOldPass, setAdminOldPass] = useState('');
  const [adminNewPass, setAdminNewPass] = useState('');
  const [adminConfirmPass, setAdminConfirmPass] = useState('');
  const [adminPassError, setAdminPassError] = useState('');

  const [ticketReplyId, setTicketReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  // Doubt reply state
  const [doubtReplyId, setDoubtReplyId] = useState<string | null>(null);
  const [doubtReplyText, setDoubtReplyText] = useState('');

  // Countdown form state
  const [cdTitle, setCdTitle] = useState(examCountdown.title);
  const [cdDate, setCdDate] = useState(examCountdown.targetDate);
  const [cdSub, setCdSub] = useState(examCountdown.subtitle);

  // Announcement form state
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');

  // Strict security guard: only unlocked Master Admin session can open or view Admin Panel
  if (!isAdminOpen || !isAdminUnlocked || currentUser?.role !== 'admin') return null;

  const handleFileUpload = async (
    file: File | undefined,
    folder: string,
    fieldKey: string,
    onSuccess: (url: string) => void
  ) => {
    if (!file) return;
    setUploadingField(fieldKey);
    try {
      const url = await uploadFileToStorage(file, folder);
      onSuccess(url);
      showToast('File uploaded successfully!', 'success');
    } catch {
      showToast('Failed to upload file. Please try again.', 'error');
    } finally {
      setUploadingField(null);
    }
  };

  const accessUser = accessModalUserId ? users.find(u => u.id === accessModalUserId) || null : null;
  const pendingOrdersCount = transactions.filter(t => t.status === 'Pending').length;
  const filteredOrders = transactions.filter(tx => orderFilter === 'All' || tx.status === orderFilter);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-slate-100 animate-fade-in overflow-hidden">
      
      {/* Top Admin Header */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <AppLogo className="w-10 h-10 border border-amber-400/50 shadow-lg shrink-0" />
          <div className="min-w-0">
            <h2 className="font-extrabold text-sm text-amber-100 truncate">{APP_NAME} — Master Admin</h2>
            <p className="text-[11px] text-amber-400 truncate">Complete Educational Platform Control</p>
          </div>
        </div>

        <button 
          type="button"
          onClick={lockAdminPanel}
          className="px-3 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-1.5 transition-all shrink-0"
        >
          <Lock className="w-3.5 h-3.5" /> Lock / Exit Admin Panel
        </button>
      </div>

      {/* Admin Navigation Tabs */}
      <div className="bg-slate-900/80 border-b border-slate-800 px-4 py-2 flex gap-2 overflow-x-auto scrollbar-none shrink-0">
        {[
          { id: 'banners', label: 'Banners', icon: Image },
          { id: 'payments', label: 'Payments & QR Settings', icon: QrCode, badge: pendingOrdersCount },
          { id: 'monetization', label: 'Ads & Monetization', icon: DollarSign },
          { id: 'live', label: 'Live Classes', icon: Radio },
          { id: 'pyq', label: 'PYQ & Model', icon: ScrollText },
          { id: 'flashcards', label: 'Flashcards', icon: Layers },
          { id: 'doubts', label: 'Doubt Corner', icon: MessagesSquare },
          { id: 'announcements', label: 'Push Alerts', icon: BellRing },
          { id: 'notes', label: 'Notes', icon: FileText },
          { id: 'books', label: 'Books', icon: BookOpen },
          { id: 'courses', label: 'Courses', icon: Video },
          { id: 'qbank', label: 'Q-Bank', icon: HelpCircle },
          { id: 'quizzes', label: 'Quizzes', icon: Award },
          { id: 'users', label: 'Users & Pay', icon: Users },
          { id: 'tickets', label: 'Tickets', icon: MessageSquare },
          { id: 'settings', label: 'Countdown & Settings', icon: Settings },
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveAdminTab(tab.id as any);
                if (tab.id === 'payments') {
                  setQrImageUrl(paymentSettings.qrImageUrl);
                  setUpiId(paymentSettings.upiId);
                  setMerchantName(paymentSettings.merchantName);
                  setPayInstructions(paymentSettings.instructions);
                }
                if (tab.id === 'monetization') {
                  setAdPubId(adSettings.publisherId);
                  setAdBannerSlot(adSettings.bannerSlotId);
                  setAdInFeedSlot(adSettings.inFeedSlotId);
                  setAdmobAppId(adSettings.admobAppId);
                }
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${activeAdminTab === tab.id ? 'bg-amber-600 text-white shadow' : 'bg-slate-800/80 text-slate-400 hover:text-white'}`}
            >
              <Icon className="w-3.5 h-3.5" /> {tab.label}
              {tab.badge && tab.badge > 0 ? (
                <span className="ml-1 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black leading-none">
                  {tab.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 max-w-4xl mx-auto w-full space-y-4">
        
        {/* 1. BANNERS TAB */}
        {activeAdminTab === 'banners' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">Banner Management ({banners.length})</h3>
              <button 
                onClick={() => setBannerModal({ id: `banner-${Date.now()}`, title: '', imageUrl: '', linkUrl: 'courses', order: banners.length + 1, active: true })}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1 shadow"
              >
                <Plus className="w-4 h-4" /> Add Banner
              </button>
            </div>

            {banners.length === 0 ? (
              <div className="text-center py-10 bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
                No banners uploaded yet. Tap "Add Banner" to upload promotional banners.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {banners.map(b => (
                  <div key={b.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-3 flex gap-3 shadow">
                    {b.imageUrl ? (
                      <img src={b.imageUrl} alt={b.title} loading="lazy" decoding="async" className="w-24 h-20 object-cover rounded-xl shrink-0" />
                    ) : (
                      <div className="w-24 h-20 rounded-xl bg-slate-800 flex items-center justify-center text-slate-500 shrink-0">
                        <Image className="w-6 h-6" />
                      </div>
                    )}
                    <div className="flex-1 flex flex-col justify-between min-w-0">
                      <div>
                        <h4 className="font-bold text-xs text-white line-clamp-1">{b.title}</h4>
                        <p className="text-[10px] text-slate-400">Order: {b.order} • Link: {b.linkUrl || 'None'}</p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                        <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${b.active ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>
                          {b.active ? 'Active' : 'Hidden'}
                        </span>
                        <div className="flex gap-2">
                          <button onClick={() => setBannerModal(b)} className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300" title="Edit Banner"><Edit2 className="w-3.5 h-3.5" /></button>
                          <button onClick={() => askDelete('Delete Banner', `Permanently delete "${b.title}"?`, () => deleteBanner(b.id))} className="p-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-400" title="Delete Banner"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PAYMENTS & QR SETTINGS TAB */}
        {activeAdminTab === 'payments' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-sm text-amber-300 flex items-center gap-1.5">
                  <QrCode className="w-4 h-4" /> Payments & QR Settings
                </h3>
                <p className="text-[11px] text-slate-400">Configure your official UPI QR code and verify student payment proofs</p>
              </div>
              <div className="grid grid-cols-2 gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs font-bold">
                <button
                  onClick={() => setPaymentSubTab('orders')}
                  className={`px-3 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    paymentSubTab === 'orders' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" /> Payment Orders ({pendingOrdersCount} Pending)
                </button>
                <button
                  onClick={() => setPaymentSubTab('qr')}
                  className={`px-3 py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    paymentSubTab === 'qr' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5" /> Payment QR & UPI Settings
                </button>
              </div>
            </div>

            {/* SUB-TAB A: PAYMENT QR & UPI SETTINGS */}
            {paymentSubTab === 'qr' && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl max-w-xl mx-auto">
                <div className="flex flex-col items-center gap-3">
                  {qrImageUrl ? (
                    <div className="bg-white p-3 rounded-2xl shadow-lg border border-slate-200">
                      <img
                        src={qrImageUrl}
                        alt="Official Payment QR Code"
                        referrerPolicy="no-referrer"
                        className="w-44 h-44 object-contain"
                      />
                    </div>
                  ) : (
                    <div className="w-44 h-44 rounded-2xl bg-slate-950 border-2 border-dashed border-slate-700 flex flex-col items-center justify-center text-slate-500 p-4 text-center">
                      <QrCode className="w-10 h-10 mb-2 text-amber-400/70" />
                      <span className="text-[11px]">Upload PhonePe / GPay / Paytm / UPI QR Code</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 flex-wrap justify-center">
                    <label className="cursor-pointer px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 shadow">
                      {uploadingField === 'admin-qr' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                      <span>{uploadingField === 'admin-qr' ? 'Uploading QR...' : qrImageUrl ? 'Replace QR Code Image' : 'Upload QR Code Image'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={e =>
                          handleFileUpload(e.target.files?.[0], 'settings/qr', 'admin-qr', url => setQrImageUrl(url))
                        }
                      />
                    </label>
                    {qrImageUrl && (
                      <button
                        type="button"
                        onClick={() => setQrImageUrl('')}
                        className="px-3 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 text-xs font-bold"
                      >
                        Remove QR
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-800">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Official UPI ID</label>
                    <input
                      type="text"
                      placeholder="e.g., yourname@ybl or 9876543210@paytm"
                      value={upiId}
                      onChange={e => setUpiId(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Merchant / Receiver Name</label>
                    <input
                      type="text"
                      placeholder="e.g., Class 12 Board Excellence"
                      value={merchantName}
                      onChange={e => setMerchantName(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Payment Note / Step-by-Step Instructions</label>
                    <textarea
                      rows={3}
                      placeholder="Instructions shown on Student Checkout screen..."
                      value={payInstructions}
                      onChange={e => setPayInstructions(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      savePaymentSettings({
                        qrImageUrl,
                        upiId,
                        merchantName,
                        instructions: payInstructions,
                      })
                    }
                    className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-extrabold shadow-lg"
                  >
                    Save Payment QR & UPI Settings
                  </button>
                  {paymentSettings.updatedAt && (
                    <p className="text-[10px] text-center text-slate-500">Last updated: {paymentSettings.updatedAt}</p>
                  )}
                </div>
              </div>
            )}

            {/* SUB-TAB B: PAYMENT ORDERS & VERIFICATION */}
            {paymentSubTab === 'orders' && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {(['All', 'Pending', 'Success', 'Rejected'] as const).map(f => {
                    const count = f === 'All' ? transactions.length : transactions.filter(t => t.status === f).length;
                    const label = f === 'Success' ? 'Approved' : f;
                    return (
                      <button
                        key={f}
                        onClick={() => setOrderFilter(f)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                          orderFilter === f ? 'bg-amber-600 text-white shadow' : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {label} ({count})
                      </button>
                    );
                  })}
                </div>

                {filteredOrders.length === 0 ? (
                  <div className="text-center py-10 bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
                    No payment orders found for this filter.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredOrders.map(tx => {
                      const statusLabel =
                        tx.status === 'Pending' ? 'Pending Verification' : tx.status === 'Success' ? 'Approved' : 'Rejected';
                      return (
                        <div key={tx.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-lg">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                                  tx.status === 'Success'
                                    ? 'bg-emerald-500/20 text-emerald-400'
                                    : tx.status === 'Pending'
                                      ? 'bg-amber-500/20 text-amber-300'
                                      : 'bg-rose-500/20 text-rose-400'
                                }`}>
                                  {statusLabel}
                                </span>
                                <span className="text-[10px] text-slate-500">{tx.date}</span>
                              </div>
                              <h4 className="font-bold text-sm text-white truncate">{tx.itemTitle || tx.purpose}</h4>
                              <p className="text-xs text-slate-300">
                                Student: <strong className="text-white">{tx.userName}</strong>
                                {tx.userEmail ? ` • ${tx.userEmail}` : ''}
                                {tx.userPhone ? ` • ${tx.userPhone}` : ''}
                              </p>
                              {tx.utr && (
                                <p className="text-xs font-mono text-amber-300">
                                  UTR / Ref ID: <strong>{tx.utr}</strong>
                                </p>
                              )}
                            </div>

                            <div className="text-right shrink-0">
                              <span className="text-lg font-black text-emerald-400">₹{tx.amount}</span>
                            </div>
                          </div>

                          {/* Screenshot Proof + Actions Row */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2.5 border-t border-slate-800">
                            {tx.proofUrl ? (
                              <button
                                type="button"
                                onClick={() => setProofZoomUrl(tx.proofUrl || null)}
                                className="flex items-center gap-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-700 rounded-xl p-2 text-left transition-colors"
                              >
                                <img
                                  src={tx.proofUrl}
                                  alt="Payment Screenshot"
                                  referrerPolicy="no-referrer"
                                  className="w-12 h-12 object-cover rounded-lg border border-slate-700 shrink-0"
                                />
                                <div className="pr-2">
                                  <span className="text-xs font-bold text-sky-400 flex items-center gap-1">
                                    <Eye className="w-3.5 h-3.5" /> Inspect Screenshot
                                  </span>
                                  <span className="text-[10px] text-slate-400 block">Tap to enlarge</span>
                                </div>
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-500">No screenshot uploaded</span>
                            )}

                            <div className="flex items-center gap-2 flex-wrap">
                              {tx.status === 'Pending' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => updateTransactionStatus(tx.id, 'Success')}
                                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow"
                                  >
                                    <CheckCircle2 className="w-4 h-4" /> Approve & Unlock
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => updateTransactionStatus(tx.id, 'Rejected')}
                                    className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 shadow"
                                  >
                                    <XCircle className="w-4 h-4" /> Reject
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  askDelete(
                                    'Delete Payment Order',
                                    `Permanently delete payment order from ${tx.userName} (₹${tx.amount})?`,
                                    () => deleteTransaction(tx.id)
                                  )
                                }
                                className="p-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-400"
                                title="Delete Order Record"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ADS & MONETIZATION SETTINGS TAB (ADSENSE & ADMOB) */}
        {activeAdminTab === 'monetization' && (() => {
          const isActiveRealAds = Boolean(adSettings.adsEnabled && isValidPublisherId(adSettings.publisherId));
          const adsTxtLine = formatAdsTxtLine(adPubId || adSettings.publisherId);
          return (
            <div className="space-y-4 max-w-2xl mx-auto">
              {/* ADMIN EARNINGS CARD */}
              <div className="bg-gradient-to-br from-emerald-950/90 via-slate-900 to-indigo-950/90 border border-emerald-500/35 rounded-2xl p-5 shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                        <DollarSign className="w-4 h-4" /> Admin Earnings & Official Payouts
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          isActiveRealAds
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        }`}
                      >
                        {isActiveRealAds ? 'Real Ads Active' : 'Setup Required'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">
                      100% of AdSense (Web) & AdMob (Android APK) revenue goes directly to your connected Google account.
                    </p>
                  </div>
                </div>

                {/* Live ID Status Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
                    <span className="text-slate-400 block text-[10px]">AdSense Publisher</span>
                    <span className="font-mono font-bold text-white truncate block mt-0.5">
                      {adSettings.publisherId || 'Not set'}
                    </span>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
                    <span className="text-slate-400 block text-[10px]">Banner Slot</span>
                    <span className="font-mono font-bold text-white truncate block mt-0.5">
                      {adSettings.bannerSlotId || 'Not set'}
                    </span>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
                    <span className="text-slate-400 block text-[10px]">In-Feed Slot</span>
                    <span className="font-mono font-bold text-white truncate block mt-0.5">
                      {adSettings.inFeedSlotId || 'Not set'}
                    </span>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
                    <span className="text-slate-400 block text-[10px]">AdMob App ID</span>
                    <span className="font-mono font-bold text-white truncate block mt-0.5">
                      {adSettings.admobAppId || 'Not set'}
                    </span>
                  </div>
                </div>

                {/* Official Google AdSense / AdMob Dashboard Action Links */}
                <div className="pt-2 border-t border-emerald-500/20 space-y-2">
                  <p className="text-[11px] text-slate-300">
                    Check real-time finalized balance, $100 payout threshold progress, and bank transfers directly on Google:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <a
                      href="https://www.google.com/adsense"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg transition-all"
                    >
                      <Globe className="w-4 h-4 shrink-0" />
                      <span>Open Official Google AdSense Dashboard</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                    <a
                      href="https://apps.admob.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg transition-all"
                    >
                      <Smartphone className="w-4 h-4 shrink-0" />
                      <span>Open Official Google AdMob Dashboard</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  </div>
                </div>
              </div>

              {/* ADSENSE & ADMOB ID CONFIGURATION FORM */}
              <form
                onSubmit={e => {
                  e.preventDefault();
                  saveAdSettings({
                    publisherId: adPubId,
                    bannerSlotId: adBannerSlot,
                    inFeedSlotId: adInFeedSlot,
                    admobAppId,
                  });
                }}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-sm text-amber-300 flex items-center gap-1.5">
                      <Megaphone className="w-4 h-4" /> Ads & Monetization Settings
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Connect your Google AdSense & AdMob IDs to inject real responsive ads automatically.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1">
                      Google AdSense Publisher ID
                    </label>
                    <input
                      type="text"
                      placeholder="ca-pub-XXXXXXXXXXXXXXXX"
                      value={adPubId}
                      onChange={e => setAdPubId(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">
                      Dynamically loads <code>adsbygoogle.js?client={'{PUBLISHER_ID}'}</code> in app &lt;head&gt; only when valid.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-200 mb-1">
                        Banner Ad Slot ID
                      </label>
                      <input
                        type="text"
                        placeholder="e.g., 1234567890"
                        value={adBannerSlot}
                        onChange={e => setAdBannerSlot(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
                      />
                      <p className="text-[10px] text-slate-400 mt-1">For bottom banner ads across student tabs.</p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-200 mb-1">
                        Interstitial / In-Feed Ad Slot ID
                      </label>
                      <input
                        type="text"
                        placeholder="e.g., 0987654321"
                        value={adInFeedSlot}
                        onChange={e => setAdInFeedSlot(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
                      />
                      <p className="text-[10px] text-slate-400 mt-1">For between-content ads in Home, Books & Notes.</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1">
                      Google AdMob App ID (Android APK / Capacitor Ready)
                    </label>
                    <input
                      type="text"
                      placeholder="ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY"
                      value={admobAppId}
                      onChange={e => setAdmobAppId(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">
                      Stored & bridged automatically to <code>window.__CLASS12_ADMOB_CONFIG__</code> / Android WebView APK wrappers.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <button
                    type="submit"
                    className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-lg flex items-center justify-center gap-2 transition-all"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Save & Activate Real Ads
                  </button>
                  {adSettings.adsEnabled && (
                    <button
                      type="button"
                      onClick={() => {
                        setAdPubId('');
                        setAdBannerSlot('');
                        setAdInFeedSlot('');
                        setAdmobAppId('');
                        saveAdSettings({ publisherId: '', bannerSlotId: '', inFeedSlotId: '', admobAppId: '' });
                      }}
                      className="px-4 py-3 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-rose-300 text-xs font-bold"
                    >
                      Disable Ads
                    </button>
                  )}
                </div>

                {adSettings.updatedAt && (
                  <p className="text-[10px] text-center text-slate-500">
                    Last saved: {adSettings.updatedAt} (Synced to Firebase Firestore & localStorage)
                  </p>
                )}
              </form>

              {/* ADS.TXT READINESS HELPER CARD */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-sm text-sky-300">ads.txt Readiness (Custom Domain Verification)</h4>
                    <p className="text-[11px] text-slate-400">
                      Add this exact line to <code>yourdomain.com/ads.txt</code> when hosting on a custom domain.
                    </p>
                  </div>
                </div>

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-emerald-300 break-all select-all">
                  {adsTxtLine}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(adsTxtLine).then(() => {
                        setCopiedAdsTxt(true);
                        showToast('ads.txt line copied to clipboard!', 'success');
                        setTimeout(() => setCopiedAdsTxt(false), 2500);
                      }).catch(() => {
                        showToast('Please copy the ads.txt line manually.', 'info');
                      });
                    }}
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 shadow"
                  >
                    {copiedAdsTxt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedAdsTxt ? 'Copied ads.txt Line' : 'Copy ads.txt Line'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const blob = new Blob([`${adsTxtLine}\n`], { type: 'text/plain;charset=utf-8' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'ads.txt';
                      document.body.appendChild(a);
                      a.click();
                      a.remove();
                      URL.revokeObjectURL(url);
                      showToast('ads.txt file downloaded!', 'success');
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> Download ads.txt
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* LIVE CLASSES TAB */}
        {activeAdminTab === 'live' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">Live Classes & Timetable ({liveClasses.length})</h3>
              <button 
                onClick={() => setLcModal({ id: `lc-${Date.now()}`, subject: 'Physics', topic: '', teacher: '', dateTime: '', streamUrl: '', status: 'upcoming' })}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1 shadow"
              >
                <Plus className="w-4 h-4" /> Schedule Class
              </button>
            </div>
            {liveClasses.length === 0 ? (
              <div className="text-center py-10 bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
                No live classes scheduled yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {liveClasses.map(lc => (
                  <div key={lc.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-rose-500/20 text-rose-400">
                        {lc.status} • {lc.subject}
                      </span>
                      <h4 className="font-bold text-xs text-white mt-1">{lc.topic}</h4>
                      <p className="text-[10px] text-slate-400">{lc.teacher} • {lc.dateTime}</p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => setLcModal(lc)} className="p-2 rounded-xl bg-slate-800 text-slate-300" title="Edit Class"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => askDelete('Delete Live Class', `Permanently delete "${lc.topic}"?`, () => deleteLiveClass(lc.id))} className="p-2 rounded-xl bg-rose-600/20 text-rose-400" title="Delete Class"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PYQ & MODEL PAPERS TAB */}
        {activeAdminTab === 'pyq' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">Model Papers & PYQ ({pyqPapers.length})</h3>
              <button 
                onClick={() => setPyqModal({
                  id: `pyq-${Date.now()}`,
                  title: '',
                  subject: 'Physics',
                  year: '2026',
                  pdfUrl: '',
                  durationMinutes: 60,
                  totalMarks: 70,
                  questions: []
                })}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1 shadow"
              >
                <Plus className="w-4 h-4" /> Upload PYQ
              </button>
            </div>
            {pyqPapers.length === 0 ? (
              <div className="text-center py-10 bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
                No model papers or PYQs uploaded yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {pyqPapers.map(p => (
                  <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-purple-500/20 text-purple-300">
                        {p.subject} • Year {p.year}
                      </span>
                      <h4 className="font-bold text-xs text-white mt-1">{p.title}</h4>
                      <p className="text-[10px] text-slate-400">{p.questions.length} Qs • {p.totalMarks} Marks</p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => setPyqModal(p)} className="p-2 rounded-xl bg-slate-800 text-slate-300" title="Edit PYQ"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => askDelete('Delete Paper', `Permanently delete "${p.title}"?`, () => deletePYQ(p.id))} className="p-2 rounded-xl bg-rose-600/20 text-rose-400" title="Delete PYQ"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* FLASHCARDS & FORMULAS TAB */}
        {activeAdminTab === 'flashcards' && (
          <div className="space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm">Flip Flashcards ({flashcards.length})</h3>
                <button 
                  onClick={() => setFcModal({ id: `fc-${Date.now()}`, subject: 'Physics', topic: '', front: '', back: '' })}
                  className="px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> Add Flashcard
                </button>
              </div>
              {flashcards.length === 0 ? (
                <div className="text-center py-6 bg-slate-900/50 border border-slate-800 rounded-xl text-xs text-slate-400">
                  No flashcards uploaded yet.
                </div>
              ) : (
                flashcards.map(fc => (
                  <div key={fc.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold text-fuchsia-400">{fc.subject} • {fc.topic}</span>
                      <h4 className="font-bold text-xs text-white">{fc.front}</h4>
                      <p className="text-[10px] text-slate-400">{fc.back}</p>
                    </div>
                    <button onClick={() => askDelete('Delete Flashcard', `Permanently delete "${fc.front}"?`, () => deleteFlashcard(fc.id))} className="p-2 rounded-xl bg-rose-600/20 text-rose-400 shrink-0"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm">Formula Sheet Cards ({formulas.length})</h3>
                <button 
                  onClick={() => setFmModal({ id: `fm-${Date.now()}`, subject: 'Physics', title: '', formula: '', explanation: '' })}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> Add Formula
                </button>
              </div>
              {formulas.length === 0 ? (
                <div className="text-center py-6 bg-slate-900/50 border border-slate-800 rounded-xl text-xs text-slate-400">
                  No formulas uploaded yet.
                </div>
              ) : (
                formulas.map(fm => (
                  <div key={fm.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold text-indigo-400">{fm.subject}</span>
                      <h4 className="font-bold text-xs text-white">{fm.title} — <code className="text-amber-300">{fm.formula}</code></h4>
                    </div>
                    <button onClick={() => askDelete('Delete Formula', `Permanently delete "${fm.title}"?`, () => deleteFormula(fm.id))} className="p-2 rounded-xl bg-rose-600/20 text-rose-400 shrink-0"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* DOUBT CORNER ADMIN MODERATION TAB */}
        {activeAdminTab === 'doubts' && (
          <div className="space-y-4">
            <h3 className="font-bold text-sm">Doubt Corner Moderation ({doubts.length})</h3>
            {doubts.length === 0 ? (
              <div className="text-center py-10 bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
                No student doubts posted yet.
              </div>
            ) : (
              <div className="space-y-3">
                {doubts.map(d => (
                  <div key={d.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-cyan-400">{d.subject} • Asked by {d.userName}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-500">{d.createdAt}</span>
                        <button
                          onClick={() => askDelete('Delete Doubt Post', `Permanently delete doubt by ${d.userName}?`, () => adminDeleteDoubt(d.id))}
                          className="p-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-400"
                          title="Delete Doubt Post"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-white">{d.questionText}</p>
                    {d.replies.map(r => (
                      <div key={r.id} className="p-2.5 rounded-xl bg-slate-800 text-xs text-slate-200">
                        <strong className="text-amber-400">{r.userName}:</strong> {r.text}
                      </div>
                    ))}
                    {doubtReplyId === d.id ? (
                      <div className="flex gap-2 pt-1">
                        <input 
                          type="text"
                          placeholder="Write official teacher answer..."
                          value={doubtReplyText}
                          onChange={e => setDoubtReplyText(e.target.value)}
                          className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                        />
                        <button
                          onClick={() => {
                            if (!doubtReplyText.trim()) return;
                            addDoubtReply(d.id, doubtReplyText);
                            setDoubtReplyText('');
                            setDoubtReplyId(null);
                          }}
                          className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold"
                        >
                          Post Reply
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDoubtReplyId(d.id)}
                        className="px-3 py-1.5 rounded-xl bg-amber-600/20 text-amber-400 text-xs font-bold"
                      >
                        Reply as Teacher
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PUSH NOTIFICATIONS / ANNOUNCEMENTS TAB */}
        {activeAdminTab === 'announcements' && (
          <div className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <h3 className="font-bold text-sm text-amber-400">Send Push Notification / Announcement</h3>
              <input 
                type="text" 
                placeholder="Alert Title (e.g., Live Class Starting in 10 mins!)"
                value={annTitle}
                onChange={e => setAnnTitle(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white"
              />
              <textarea 
                rows={2}
                placeholder="Announcement details shown under Home bell icon..."
                value={annContent}
                onChange={e => setAnnContent(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm text-white"
              />
              <button
                onClick={() => {
                  if (!annTitle.trim() || !annContent.trim()) return;
                  saveAnnouncement({
                    id: `ann-${Date.now()}`,
                    title: annTitle,
                    content: annContent,
                    date: new Date().toISOString().split('T')[0],
                    important: true
                  });
                  setAnnTitle('');
                  setAnnContent('');
                }}
                className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow"
              >
                Publish Notification
              </button>
            </div>

            {announcements.length === 0 ? (
              <div className="text-center py-8 bg-slate-900/50 border border-slate-800 rounded-xl text-xs text-slate-400">
                No announcements published yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {announcements.map(ann => (
                  <div key={ann.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-xs text-indigo-400">{ann.title} <span className="text-slate-500 font-normal">({ann.date})</span></h4>
                      <p className="text-xs text-slate-300 mt-0.5">{ann.content}</p>
                    </div>
                    <button onClick={() => askDelete('Delete Announcement', `Permanently delete "${ann.title}"?`, () => deleteAnnouncement(ann.id))} className="p-2 rounded-xl bg-rose-600/20 text-rose-400 shrink-0"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 2. NOTES TAB */}
        {activeAdminTab === 'notes' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">Notes Management ({notes.length})</h3>
              <button 
                onClick={() => setNoteModal({ id: `note-${Date.now()}`, title: '', subject: 'Physics', category: 'free', price: 0, thumbnailUrl: '', fileUrl: '', description: '', downloadsCount: 0, createdAt: new Date().toISOString() })}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1 shadow"
              >
                <Plus className="w-4 h-4" /> Upload Note
              </button>
            </div>

            {notes.length === 0 ? (
              <div className="text-center py-10 bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
                No study notes uploaded yet. Tap "Upload Note" to publish Free or Paid notes.
              </div>
            ) : (
              <div className="space-y-2.5">
                {notes.map(note => (
                  <div key={note.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-2 shadow">
                    <div className="flex items-center gap-3 min-w-0">
                      {note.thumbnailUrl ? (
                        <img src={note.thumbnailUrl} alt={note.title} loading="lazy" decoding="async" className="w-12 h-12 object-cover rounded-xl shrink-0" />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-sky-400 shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${note.category === 'free' ? 'bg-sky-500/20 text-sky-400' : 'bg-amber-500/20 text-amber-400'}`}>
                          {note.category} • {note.subject}
                        </span>
                        <h4 className="font-bold text-xs text-white mt-1 line-clamp-1">{note.title}</h4>
                        <p className="text-[10px] text-slate-400">Price: {note.category === 'paid' ? `₹${note.price}` : 'FREE'}</p>
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => setNoteModal(note)} className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300" title="Edit Note"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => askDelete('Delete Note', `Permanently delete "${note.title}"?`, () => deleteNote(note.id))} className="p-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-400" title="Delete Note"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3. BOOKS TAB */}
        {activeAdminTab === 'books' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">Books & Guides Library ({books.length})</h3>
              <button 
                onClick={() => setBookModal({ id: `book-${Date.now()}`, title: '', author: '', subject: 'Physics', category: 'Textbook', priceType: 'free', price: 0, coverUrl: '', pdfUrl: '', description: '', pages: 120, rating: 5.0 })}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1 shadow"
              >
                <Plus className="w-4 h-4" /> Add Book
              </button>
            </div>

            {books.length === 0 ? (
              <div className="text-center py-10 bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
                No books or guides uploaded yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {books.map(b => (
                  <div key={b.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-2 shadow">
                    <div className="flex items-center gap-3 min-w-0">
                      {b.coverUrl ? (
                        <img src={b.coverUrl} alt={b.title} loading="lazy" decoding="async" className="w-10 h-14 object-cover rounded-lg shrink-0" />
                      ) : (
                        <div className="w-10 h-14 rounded-lg bg-slate-800 flex items-center justify-center text-indigo-400 shrink-0">
                          <BookOpen className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-400">
                          {b.category} • {b.subject}
                        </span>
                        <h4 className="font-bold text-xs text-white mt-1 line-clamp-1">{b.title}</h4>
                        <p className="text-[10px] text-slate-400">By {b.author || 'Faculty'} • {b.priceType === 'free' ? 'FREE' : `₹${b.price}`}</p>
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => setBookModal(b)} className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300" title="Edit Book"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => askDelete('Delete Book', `Permanently delete "${b.title}"?`, () => deleteBook(b.id))} className="p-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-400" title="Delete Book"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 4. COURSES TAB */}
        {activeAdminTab === 'courses' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">Courses & Videos ({courses.length})</h3>
              <button 
                onClick={() => setCourseModal({ id: `course-${Date.now()}`, title: '', instructor: '', thumbnailUrl: '', videoUrl: '', chaptersCount: 1, price: 499, category: 'Science', description: '', lessons: [] })}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1 shadow"
              >
                <Plus className="w-4 h-4" /> Add Course
              </button>
            </div>

            {courses.length === 0 ? (
              <div className="text-center py-10 bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
                No video courses uploaded yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {courses.map(c => (
                  <div key={c.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-2 shadow">
                    <div className="flex items-center gap-3 min-w-0">
                      {c.thumbnailUrl ? (
                        <img src={c.thumbnailUrl} alt={c.title} loading="lazy" decoding="async" className="w-16 h-12 object-cover rounded-xl shrink-0" />
                      ) : (
                        <div className="w-16 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-violet-400 shrink-0">
                          <Video className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-violet-500/20 text-violet-400">
                          {c.category} • ₹{c.price}
                        </span>
                        <h4 className="font-bold text-xs text-white mt-1 line-clamp-1">{c.title}</h4>
                        <p className="text-[10px] text-slate-400">By {c.instructor || 'Faculty'} • {c.chaptersCount} Lessons</p>
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => setCourseModal(c)} className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300" title="Edit Course"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => askDelete('Delete Course', `Permanently delete "${c.title}"?`, () => deleteCourse(c.id))} className="p-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-400" title="Delete Course"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 5. QUESTION BANK TAB */}
        {activeAdminTab === 'qbank' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">Question Bank Q&A ({questionBank.length})</h3>
              <button 
                onClick={() => setQModal({ id: `q-${Date.now()}`, question: '', answer: '', subject: 'Physics', classLevel: 'Class 12', year: '2026' })}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1 shadow"
              >
                <Plus className="w-4 h-4" /> Add Question
              </button>
            </div>

            {questionBank.length === 0 ? (
              <div className="text-center py-10 bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
                No question bank entries uploaded yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {questionBank.map(item => (
                  <div key={item.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 flex items-center justify-between gap-2 shadow">
                    <div>
                      <span className="text-[10px] font-bold text-indigo-400">{item.subject} • {item.classLevel} ({item.year})</span>
                      <h4 className="font-bold text-xs text-white mt-1">{item.question}</h4>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => setQModal(item)} className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300" title="Edit Question"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => askDelete('Delete Question', 'Permanently delete this question from Q-Bank?', () => deleteQuestion(item.id))} className="p-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-400" title="Delete Question"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 6. QUIZZES TAB */}
        {activeAdminTab === 'quizzes' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">Mock Tests & Quizzes ({quizzes.length})</h3>
              <button 
                onClick={() => setQuizModal({
                  id: `quiz-${Date.now()}`,
                  title: '',
                  subject: 'Physics',
                  durationMinutes: 15,
                  totalMarks: 20,
                  questions: [{ id: `qq-${Date.now()}`, question: '', options: ['', '', '', ''], correctAnswer: 0, explanation: '' }]
                })}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1 shadow"
              >
                <Plus className="w-4 h-4" /> Create Quiz
              </button>
            </div>

            {quizzes.length === 0 ? (
              <div className="text-center py-10 bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
                No mock tests or quizzes created yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {quizzes.map(quiz => (
                  <div key={quiz.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-2 shadow">
                    <div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                        {quiz.subject} • {quiz.questions.length} Qs • {quiz.durationMinutes}m
                      </span>
                      <h4 className="font-bold text-xs text-white mt-1">{quiz.title}</h4>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => setQuizModal(quiz)} className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300" title="Edit Quiz"><Edit2 className="w-4 h-4" /></button>
                      <button onClick={() => askDelete('Delete Quiz', `Permanently delete "${quiz.title}"?`, () => deleteQuiz(quiz.id))} className="p-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-400" title="Delete Quiz"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 7. USERS & PAYMENTS TAB */}
        {activeAdminTab === 'users' && (
          <div className="space-y-6">
            <div>
              <h3 className="font-bold text-sm mb-3">Registered Users & Superuser Controls ({users.length})</h3>
              <div className="space-y-2.5">
                {users.map(u => (
                  <div key={u.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${u.isOnline ? 'bg-emerald-400' : 'bg-slate-500'}`}
                          title={u.isOnline ? 'Online' : 'Offline'}
                        />
                        <h4 className="font-bold text-xs text-white truncate">{u.name}</h4>
                        <span className="text-[10px] text-slate-400 truncate">({u.email})</span>
                        {u.role === 'admin' && (
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                            Master Admin
                          </span>
                        )}
                        {u.role !== 'admin' && (
                          <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${u.isOnline ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>
                            {u.isOnline ? 'Online' : 'Offline'}
                          </span>
                        )}
                        {u.role !== 'admin' && u.activeSessionId && (
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                            1 Device Locked
                          </span>
                        )}
                        {u.blocked && (
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400">
                            Blocked
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-indigo-400 mt-0.5">
                        Class: {u.className}{u.phone ? ` • Ph: ${u.phone}` : ''} • Wallet: ₹{u.walletBalance} • Unlocks: {u.purchasedNotes.length + u.purchasedBooks.length + u.enrolledCourses.length}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                      <button 
                        onClick={() => adminCreditWallet(u.id, 100, true)}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 text-[11px] font-bold"
                      >
                        +₹100
                      </button>
                      <button 
                        onClick={() => adminCreditWallet(u.id, 100, false)}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 text-[11px] font-bold"
                      >
                        -₹100
                      </button>
                      {u.role !== 'admin' && (
                        <>
                          <button
                            onClick={() => adminLoginAsUser(u.id)}
                            className="px-2.5 py-1.5 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 text-sky-300 text-[11px] font-bold flex items-center gap-1"
                            title="Inspect / Login as Student"
                          >
                            <LogIn className="w-3 h-3" /> Login as User
                          </button>
                          <button
                            onClick={() => adminForceLogoutUser(u.id)}
                            className="px-2.5 py-1.5 rounded-xl bg-orange-600/20 hover:bg-orange-600/30 text-orange-300 text-[11px] font-bold flex items-center gap-1"
                            title="Force Logout Student Session"
                          >
                            <Power className="w-3 h-3" /> Force Logout
                          </button>
                          <button
                            onClick={() => setAccessModalUserId(u.id)}
                            className="px-2.5 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 text-[11px] font-bold flex items-center gap-1"
                            title="Grant or Revoke Paid Course/Note/Book Access"
                          >
                            <Key className="w-3 h-3" /> Access
                          </button>
                          <button
                            onClick={() => setUserEditModal(u)}
                            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
                            title="Edit Student Account"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => adminToggleBlockUser(u.id)}
                            className={`p-1.5 rounded-xl ${u.blocked ? 'bg-emerald-600/20 text-emerald-400' : 'bg-amber-600/20 text-amber-400'}`}
                            title={u.blocked ? 'Unblock Student' : 'Block Student'}
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => askDelete('Delete Student Account', `Permanently delete student "${u.name}" (${u.email})? This cannot be undone.`, () => adminDeleteUser(u.id))}
                            className="p-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-400"
                            title="Delete Student"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-sm">Payment Proofs & Transactions ({transactions.length})</h3>
                <button
                  type="button"
                  onClick={() => {
                    setActiveAdminTab('payments');
                    setPaymentSubTab('orders');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 text-xs font-bold flex items-center gap-1.5"
                >
                  <QrCode className="w-3.5 h-3.5" /> Open Payments & QR Settings
                </button>
              </div>
              {transactions.length === 0 ? (
                <div className="text-center py-8 bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
                  No payment proofs or transactions recorded yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {transactions.map(tx => (
                    <div key={tx.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 flex items-center justify-between gap-2 shadow">
                      <div className="min-w-0">
                        <h4 className="font-bold text-xs text-white truncate">{tx.userName} — {tx.itemTitle || tx.purpose}</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Amount: ₹{tx.amount} • {tx.date}{tx.utr ? ` • UTR: ${tx.utr}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {tx.proofUrl && (
                          <button
                            type="button"
                            onClick={() => setProofZoomUrl(tx.proofUrl || null)}
                            className="p-1.5 rounded-lg bg-slate-800 text-sky-400 hover:text-sky-300"
                            title="View Payment Screenshot"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        )}
                        <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                          tx.status === 'Success' ? 'bg-emerald-500/20 text-emerald-400' :
                          tx.status === 'Pending' ? 'bg-amber-500/20 text-amber-400' : 'bg-rose-500/20 text-rose-400'
                        }`}>
                          {tx.status === 'Pending' ? 'Pending Verification' : tx.status === 'Success' ? 'Approved' : 'Rejected'}
                        </span>
                        {tx.status === 'Pending' && (
                          <div className="flex gap-1">
                            <button 
                              onClick={() => updateTransactionStatus(tx.id, 'Success')}
                              className="p-1.5 rounded-lg bg-emerald-600 text-white" 
                              title="Approve & Unlock"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => updateTransactionStatus(tx.id, 'Rejected')}
                              className="p-1.5 rounded-lg bg-rose-600 text-white" 
                              title="Reject"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 8. SUPPORT TICKETS TAB */}
        {activeAdminTab === 'tickets' && (
          <div className="space-y-4">
            <h3 className="font-bold text-sm">Student Support Tickets ({supportTickets.length})</h3>
            {supportTickets.length === 0 ? (
              <div className="text-center py-10 bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
                No student support tickets received yet.
              </div>
            ) : (
              <div className="space-y-3">
                {supportTickets.map(t => (
                  <div key={t.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2 shadow">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-xs text-white">{t.subject} <span className="text-slate-400">by {t.userName}</span></h4>
                        <p className="text-[10px] text-slate-500">{t.createdAt}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${t.status === 'Resolved' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                          {t.status}
                        </span>
                        <button
                          onClick={() => askDelete('Delete Support Ticket', `Permanently delete ticket "${t.subject}"?`, () => deleteSupportTicket(t.id))}
                          className="p-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-400"
                          title="Delete Support Ticket"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-300">{t.message}</p>
                    
                    {t.adminReply ? (
                      <div className="p-2 rounded-xl bg-indigo-950/60 border border-indigo-800/50 text-xs text-indigo-200">
                        <strong>Admin Reply:</strong> {t.adminReply}
                      </div>
                    ) : (
                      ticketReplyId === t.id ? (
                        <div className="space-y-2 pt-2">
                          <textarea 
                            rows={2}
                            placeholder="Type reply to student..."
                            value={replyText}
                            onChange={e => setReplyText(e.target.value)}
                            className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                          />
                          <div className="flex gap-2">
                            <button onClick={() => setTicketReplyId(null)} className="px-3 py-1.5 rounded-xl bg-slate-800 text-xs">Cancel</button>
                            <button 
                              onClick={() => {
                                replySupportTicket(t.id, replyText);
                                setTicketReplyId(null);
                                setReplyText('');
                              }} 
                              className="px-3 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold"
                            >
                              Send Reply
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button 
                          onClick={() => setTicketReplyId(t.id)}
                          className="px-3 py-1 rounded-xl bg-amber-600/20 text-amber-400 text-xs font-bold"
                        >
                          Reply Ticket
                        </button>
                      )
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 9. EXAM COUNTDOWN & SETTINGS TAB */}
        {activeAdminTab === 'settings' && (
          <div className="space-y-6 max-w-md mx-auto">
            {/* Exam Countdown Editor */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
              <h3 className="font-bold text-sm text-indigo-400 flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4" /> Global Exam Countdown Banner
              </h3>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Exam Title</label>
                <input type="text" placeholder="e.g., Class 12 Board Final Exam" value={cdTitle} onChange={e => setCdTitle(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Target Date</label>
                <input type="date" value={cdDate} onChange={e => setCdDate(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Motivation Subtitle</label>
                <input type="text" placeholder="e.g., Stay focused and revise daily" value={cdSub} onChange={e => setCdSub(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white" />
              </div>
              <button
                onClick={() => saveExamCountdown({ title: cdTitle, targetDate: cdDate, subtitle: cdSub })}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow"
              >
                Update Exam Countdown
              </button>
            </div>

            {/* Strict Change Master Admin Password Card */}
            <form
              onSubmit={e => {
                e.preventDefault();
                setAdminPassError('');
                if (adminNewPass !== adminConfirmPass) {
                  setAdminPassError('New Password and Confirm New Password do not match.');
                  return;
                }
                if (resetAdminPassword(adminOldPass, adminNewPass)) {
                  setAdminOldPass('');
                  setAdminNewPass('');
                  setAdminConfirmPass('');
                }
              }}
              className="bg-slate-900 border border-amber-600/30 rounded-2xl p-5 shadow-xl space-y-3"
            >
              <h3 className="font-bold text-sm text-amber-400 flex items-center gap-1.5">
                <Lock className="w-4 h-4" /> Change Master Admin Password
              </h3>
              <p className="text-[11px] text-slate-400">
                Verification of your current Old Password / PIN is strictly required before setting a new one.
              </p>
              {adminPassError && (
                <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 font-semibold">
                  {adminPassError}
                </div>
              )}
              <input
                type="password"
                required
                placeholder="Old / Current Master Password"
                value={adminOldPass}
                onChange={e => setAdminOldPass(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white"
              />
              <input
                type="password"
                required
                placeholder="New Password"
                value={adminNewPass}
                onChange={e => setAdminNewPass(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white"
              />
              <input
                type="password"
                required
                placeholder="Confirm / Re-enter New Password"
                value={adminConfirmPass}
                onChange={e => setAdminConfirmPass(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow"
              >
                Verify Old Password & Update
              </button>
            </form>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
              <h3 className="font-bold text-base">Admin Settings & Session Control</h3>
              
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Support WhatsApp Number</label>
                  <input type="text" defaultValue="+91 98765 43210" className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white" />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Support Email Address</label>
                  <input type="email" defaultValue="support@boardexcellence.in" className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white" />
                </div>

                <div className="pt-4 border-t border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-xs text-amber-400">Firebase & Active Admin Sessions</h4>
                    <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded ${firebaseConnected ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-300'}`}>
                      <Database className="w-3 h-3" />
                      {firebaseConnected ? 'Firebase Live' : 'Local Fallback Active'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Active admin sessions across devices: <strong className="text-white">{adminSessions.length} Active Session(s)</strong>
                  </p>
                  {adminSessions.length > 0 && (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      {adminSessions.map(s => (
                        <div key={s.id} className="bg-slate-800/70 border border-slate-700/60 rounded-xl px-3 py-2 text-[11px] flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-white">{s.device}</p>
                            <p className="text-slate-400">{s.email}</p>
                          </div>
                          <span className="text-[10px] text-slate-400">{s.loginAt}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <button 
                    onClick={adminResetSessions}
                    className="w-full py-3 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-600/40 text-rose-400 font-semibold text-xs flex items-center justify-center gap-2"
                  >
                    <RefreshCw className="w-4 h-4" /> Reset All Sessions to 0
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveAdminTab('monetization')}
                    className="w-full py-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center justify-center gap-2"
                  >
                    <DollarSign className="w-4 h-4" /> Open Ads & Monetization Settings (AdSense / AdMob)
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* BANNER EDIT MODAL */}
      {bannerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white space-y-3">
            <h3 className="font-bold text-sm">Save Promotional Banner</h3>
            <input type="text" placeholder="Banner Title" value={bannerModal.title} onChange={e => setBannerModal({ ...bannerModal, title: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            <input type="text" placeholder="Image URL" value={bannerModal.imageUrl} onChange={e => setBannerModal({ ...bannerModal, imageUrl: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            <label className="flex items-center justify-center gap-2 w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-dashed border-slate-600 text-xs font-semibold text-amber-300 cursor-pointer">
              {uploadingField === 'banner' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <span>{uploadingField === 'banner' ? 'Uploading...' : 'Upload Banner Image'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => handleFileUpload(e.target.files?.[0], 'banners', 'banner', url => setBannerModal({ ...bannerModal, imageUrl: url }))}
              />
            </label>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setBannerModal(null)} className="flex-1 py-2 rounded-xl bg-slate-800 text-xs">Cancel</button>
              <button onClick={() => { saveBanner(bannerModal); setBannerModal(null); }} className="flex-1 py-2 rounded-xl bg-amber-600 text-xs font-bold text-white">Save</button>
            </div>
          </div>
        </div>
      )}

      {/* LIVE CLASS EDIT MODAL */}
      {lcModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white space-y-3">
            <h3 className="font-bold text-sm">Schedule / Edit Live Class</h3>
            <input type="text" placeholder="Subject (Physics, Math...)" value={lcModal.subject} onChange={e => setLcModal({ ...lcModal, subject: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm" />
            <input type="text" placeholder="Class Topic" value={lcModal.topic} onChange={e => setLcModal({ ...lcModal, topic: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm" />
            <input type="text" placeholder="Teacher Name" value={lcModal.teacher} onChange={e => setLcModal({ ...lcModal, teacher: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm" />
            <input type="text" placeholder="Date & Time (e.g. Today • 6:00 PM)" value={lcModal.dateTime} onChange={e => setLcModal({ ...lcModal, dateTime: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm" />
            <input type="text" placeholder="YouTube Embed / Stream URL" value={lcModal.streamUrl} onChange={e => setLcModal({ ...lcModal, streamUrl: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm" />
            <select value={lcModal.status} onChange={e => setLcModal({ ...lcModal, status: e.target.value as any })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm">
              <option value="live">Live Now</option>
              <option value="upcoming">Upcoming</option>
              <option value="recorded">Recorded</option>
            </select>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setLcModal(null)} className="flex-1 py-2 rounded-xl bg-slate-800 text-xs">Cancel</button>
              <button onClick={() => { saveLiveClass(lcModal); setLcModal(null); }} className="flex-1 py-2 rounded-xl bg-amber-600 text-xs font-bold text-white">Save Class</button>
            </div>
          </div>
        </div>
      )}

      {/* PYQ EDIT MODAL */}
      {pyqModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white space-y-3">
            <h3 className="font-bold text-sm">Save PYQ / Model Paper</h3>
            <input type="text" placeholder="Paper Title" value={pyqModal.title} onChange={e => setPyqModal({ ...pyqModal, title: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm" />
            <input type="text" placeholder="Subject" value={pyqModal.subject} onChange={e => setPyqModal({ ...pyqModal, subject: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm" />
            <input type="text" placeholder="Year (e.g. 2026)" value={pyqModal.year} onChange={e => setPyqModal({ ...pyqModal, year: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm" />
            <input type="text" placeholder="PDF URL" value={pyqModal.pdfUrl} onChange={e => setPyqModal({ ...pyqModal, pdfUrl: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm" />
            <label className="flex items-center justify-center gap-2 w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-dashed border-slate-600 text-xs font-semibold text-amber-300 cursor-pointer">
              {uploadingField === 'pyq-pdf' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <span>{uploadingField === 'pyq-pdf' ? 'Uploading PDF...' : 'Upload PYQ PDF File'}</span>
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={e => handleFileUpload(e.target.files?.[0], 'pyq', 'pyq-pdf', url => setPyqModal({ ...pyqModal, pdfUrl: url }))}
              />
            </label>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setPyqModal(null)} className="flex-1 py-2 rounded-xl bg-slate-800 text-xs">Cancel</button>
              <button onClick={() => { savePYQ(pyqModal); setPyqModal(null); }} className="flex-1 py-2 rounded-xl bg-amber-600 text-xs font-bold text-white">Save Paper</button>
            </div>
          </div>
        </div>
      )}

      {/* FLASHCARD EDIT MODAL */}
      {fcModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white space-y-3">
            <h3 className="font-bold text-sm">Create Flashcard</h3>
            <input type="text" placeholder="Subject" value={fcModal.subject} onChange={e => setFcModal({ ...fcModal, subject: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm" />
            <input type="text" placeholder="Topic" value={fcModal.topic} onChange={e => setFcModal({ ...fcModal, topic: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm" />
            <input type="text" placeholder="Front (Question / Term)" value={fcModal.front} onChange={e => setFcModal({ ...fcModal, front: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm" />
            <input type="text" placeholder="Back (Answer / Definition)" value={fcModal.back} onChange={e => setFcModal({ ...fcModal, back: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm" />
            <div className="flex gap-2 pt-2">
              <button onClick={() => setFcModal(null)} className="flex-1 py-2 rounded-xl bg-slate-800 text-xs">Cancel</button>
              <button onClick={() => { saveFlashcard(fcModal); setFcModal(null); }} className="flex-1 py-2 rounded-xl bg-amber-600 text-xs font-bold text-white">Save Flashcard</button>
            </div>
          </div>
        </div>
      )}

      {/* FORMULA EDIT MODAL */}
      {fmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white space-y-3">
            <h3 className="font-bold text-sm">Add Formula Sheet Card</h3>
            <input type="text" placeholder="Subject" value={fmModal.subject} onChange={e => setFmModal({ ...fmModal, subject: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm" />
            <input type="text" placeholder="Formula Title" value={fmModal.title} onChange={e => setFmModal({ ...fmModal, title: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm" />
            <input type="text" placeholder="Formula Expression (e.g. F = ma)" value={fmModal.formula} onChange={e => setFmModal({ ...fmModal, formula: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm" />
            <input type="text" placeholder="Brief Explanation" value={fmModal.explanation} onChange={e => setFmModal({ ...fmModal, explanation: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm" />
            <div className="flex gap-2 pt-2">
              <button onClick={() => setFmModal(null)} className="flex-1 py-2 rounded-xl bg-slate-800 text-xs">Cancel</button>
              <button onClick={() => { saveFormula(fmModal); setFmModal(null); }} className="flex-1 py-2 rounded-xl bg-indigo-600 text-xs font-bold text-white">Save Formula</button>
            </div>
          </div>
        </div>
      )}

      {/* NOTE EDIT MODAL */}
      {noteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white space-y-3 max-h-[90vh] overflow-y-auto">
            <h3 className="font-bold text-sm">Save Note & Study Material</h3>
            <input type="text" placeholder="Note Title" value={noteModal.title} onChange={e => setNoteModal({ ...noteModal, title: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            <input type="text" placeholder="Subject (Physics, Chemistry...)" value={noteModal.subject} onChange={e => setNoteModal({ ...noteModal, subject: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            <textarea rows={2} placeholder="Short Description" value={noteModal.description} onChange={e => setNoteModal({ ...noteModal, description: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm" />
            <select value={noteModal.category} onChange={e => setNoteModal({ ...noteModal, category: e.target.value as any })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm">
              <option value="free">Free Note</option>
              <option value="paid">Paid Premium Note</option>
            </select>
            {noteModal.category === 'paid' && (
              <input type="number" placeholder="Price in ₹" value={noteModal.price || 49} onChange={e => setNoteModal({ ...noteModal, price: Number(e.target.value) })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            )}
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-dashed border-slate-600 text-[11px] font-semibold text-sky-300 cursor-pointer">
                {uploadingField === 'note-thumb' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                <span>{uploadingField === 'note-thumb' ? 'Uploading...' : 'Thumbnail'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={e => handleFileUpload(e.target.files?.[0], 'notes/thumbnails', 'note-thumb', url => setNoteModal({ ...noteModal, thumbnailUrl: url }))}
                />
              </label>
              <label className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-dashed border-slate-600 text-[11px] font-semibold text-amber-300 cursor-pointer">
                {uploadingField === 'note-pdf' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                <span>{uploadingField === 'note-pdf' ? 'Uploading...' : 'Note PDF'}</span>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={e => handleFileUpload(e.target.files?.[0], 'notes/pdfs', 'note-pdf', url => setNoteModal({ ...noteModal, fileUrl: url }))}
                />
              </label>
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setNoteModal(null)} className="flex-1 py-2 rounded-xl bg-slate-800 text-xs">Cancel</button>
              <button onClick={() => { saveNote(noteModal); setNoteModal(null); }} className="flex-1 py-2 rounded-xl bg-amber-600 text-xs font-bold text-white">Save</button>
            </div>
          </div>
        </div>
      )}

      {/* BOOK EDIT MODAL */}
      {bookModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white space-y-3 max-h-[90vh] overflow-y-auto">
            <h3 className="font-bold text-sm">Save Book or Guide</h3>
            <input type="text" placeholder="Book Title" value={bookModal.title} onChange={e => setBookModal({ ...bookModal, title: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            <input type="text" placeholder="Author" value={bookModal.author} onChange={e => setBookModal({ ...bookModal, author: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            <input type="text" placeholder="Subject" value={bookModal.subject} onChange={e => setBookModal({ ...bookModal, subject: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            <select value={bookModal.priceType} onChange={e => setBookModal({ ...bookModal, priceType: e.target.value as any })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm">
              <option value="free">Free Book</option>
              <option value="paid">Paid Book</option>
            </select>
            {bookModal.priceType === 'paid' && (
              <input type="number" placeholder="Price in ₹" value={bookModal.price || 99} onChange={e => setBookModal({ ...bookModal, price: Number(e.target.value) })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            )}
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-dashed border-slate-600 text-[11px] font-semibold text-sky-300 cursor-pointer">
                {uploadingField === 'book-cover' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                <span>{uploadingField === 'book-cover' ? 'Uploading...' : 'Cover Image'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={e => handleFileUpload(e.target.files?.[0], 'books/covers', 'book-cover', url => setBookModal({ ...bookModal, coverUrl: url }))}
                />
              </label>
              <label className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-dashed border-slate-600 text-[11px] font-semibold text-amber-300 cursor-pointer">
                {uploadingField === 'book-pdf' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                <span>{uploadingField === 'book-pdf' ? 'Uploading...' : 'Book PDF'}</span>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={e => handleFileUpload(e.target.files?.[0], 'books/pdfs', 'book-pdf', url => setBookModal({ ...bookModal, pdfUrl: url }))}
                />
              </label>
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setBookModal(null)} className="flex-1 py-2 rounded-xl bg-slate-800 text-xs">Cancel</button>
              <button onClick={() => { saveBook(bookModal); setBookModal(null); }} className="flex-1 py-2 rounded-xl bg-amber-600 text-xs font-bold text-white">Save</button>
            </div>
          </div>
        </div>
      )}

      {/* COURSE EDIT MODAL */}
      {courseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white space-y-3 max-h-[90vh] overflow-y-auto">
            <h3 className="font-bold text-sm">Save Video Course</h3>
            <input type="text" placeholder="Course Title" value={courseModal.title} onChange={e => setCourseModal({ ...courseModal, title: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            <input type="text" placeholder="Instructor Name" value={courseModal.instructor} onChange={e => setCourseModal({ ...courseModal, instructor: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            <input type="text" placeholder="Category / Subject (e.g. Science)" value={courseModal.category} onChange={e => setCourseModal({ ...courseModal, category: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            <input type="text" placeholder="YouTube Embed / Video URL" value={courseModal.videoUrl} onChange={e => setCourseModal({ ...courseModal, videoUrl: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            <textarea rows={2} placeholder="Course Description" value={courseModal.description} onChange={e => setCourseModal({ ...courseModal, description: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm" />
            <input type="number" placeholder="Price in ₹" value={courseModal.price} onChange={e => setCourseModal({ ...courseModal, price: Number(e.target.value) })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            <label className="flex items-center justify-center gap-2 w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-dashed border-slate-600 text-xs font-semibold text-sky-300 cursor-pointer">
              {uploadingField === 'course-thumb' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <span>{uploadingField === 'course-thumb' ? 'Uploading...' : 'Upload Thumbnail'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => handleFileUpload(e.target.files?.[0], 'courses/thumbnails', 'course-thumb', url => setCourseModal({ ...courseModal, thumbnailUrl: url }))}
              />
            </label>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setCourseModal(null)} className="flex-1 py-2 rounded-xl bg-slate-800 text-xs">Cancel</button>
              <button
                onClick={() => {
                  if (!courseModal.title.trim()) {
                    showToast('Please enter a course title.', 'error');
                    return;
                  }
                  saveCourse(courseModal);
                  setCourseModal(null);
                }}
                className="flex-1 py-2 rounded-xl bg-amber-600 text-xs font-bold text-white"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUIZ BUILDER MODAL */}
      {quizModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white space-y-3 max-h-[90vh] overflow-y-auto">
            <h3 className="font-bold text-sm">Create / Edit Mock Test & Quiz</h3>
            <input type="text" placeholder="Quiz Title" value={quizModal.title} onChange={e => setQuizModal({ ...quizModal, title: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            <div className="grid grid-cols-3 gap-2">
              <input type="text" placeholder="Subject" value={quizModal.subject} onChange={e => setQuizModal({ ...quizModal, subject: e.target.value })} className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs" />
              <input type="number" min="1" placeholder="Mins" value={quizModal.durationMinutes} onChange={e => setQuizModal({ ...quizModal, durationMinutes: Number(e.target.value) })} className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs" />
              <input type="number" min="1" placeholder="Marks" value={quizModal.totalMarks} onChange={e => setQuizModal({ ...quizModal, totalMarks: Number(e.target.value) })} className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs" />
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-400">Questions ({quizModal.questions.length})</span>
                <button
                  type="button"
                  onClick={() => {
                    const nextQ: QuizQuestion = {
                      id: `qq-${Date.now()}`,
                      question: '',
                      options: ['', '', '', ''],
                      correctAnswer: 0,
                      explanation: ''
                    };
                    setQuizModal({ ...quizModal, questions: [...quizModal.questions, nextQ] });
                  }}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600/20 text-emerald-400 text-[11px] font-bold flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Add Question
                </button>
              </div>

              {quizModal.questions.map((qq, qIdx) => (
                <div key={qq.id} className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-400">Question {qIdx + 1}</span>
                    {quizModal.questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setQuizModal({ ...quizModal, questions: quizModal.questions.filter((_, i) => i !== qIdx) })}
                        className="text-rose-400 text-[11px] font-semibold"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    placeholder="Enter MCQ question..."
                    value={qq.question}
                    onChange={e => {
                      const updated = [...quizModal.questions];
                      updated[qIdx] = { ...qq, question: e.target.value };
                      setQuizModal({ ...quizModal, questions: updated });
                    }}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    {qq.options.map((opt, oIdx) => (
                      <input
                        key={oIdx}
                        type="text"
                        placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                        value={opt}
                        onChange={e => {
                          const updated = [...quizModal.questions];
                          const newOpts = [...qq.options];
                          newOpts[oIdx] = e.target.value;
                          updated[qIdx] = { ...qq, options: newOpts };
                          setQuizModal({ ...quizModal, questions: updated });
                        }}
                        className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs"
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400">Correct:</span>
                    <select
                      value={qq.correctAnswer}
                      onChange={e => {
                        const updated = [...quizModal.questions];
                        updated[qIdx] = { ...qq, correctAnswer: Number(e.target.value) };
                        setQuizModal({ ...quizModal, questions: updated });
                      }}
                      className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                    >
                      <option value={0}>Option A</option>
                      <option value={1}>Option B</option>
                      <option value={2}>Option C</option>
                      <option value={3}>Option D</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2">
              <button onClick={() => setQuizModal(null)} className="flex-1 py-2 rounded-xl bg-slate-800 text-xs">Cancel</button>
              <button
                onClick={() => {
                  if (!quizModal.title.trim()) {
                    showToast('Please enter a Quiz Title.', 'error');
                    return;
                  }
                  const validQs = quizModal.questions.filter(q => q.question.trim());
                  if (validQs.length === 0) {
                    showToast('Please enter at least one question.', 'error');
                    return;
                  }
                  saveQuiz({ ...quizModal, questions: validQs });
                  setQuizModal(null);
                }}
                className="flex-1 py-2 rounded-xl bg-amber-600 text-xs font-bold text-white"
              >
                Save Quiz
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUESTION BANK EDIT MODAL */}
      {qModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white space-y-3">
            <h3 className="font-bold text-sm">Save Question Bank Item</h3>
            <input type="text" placeholder="Subject" value={qModal.subject} onChange={e => setQModal({ ...qModal, subject: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            <input type="text" placeholder="Question" value={qModal.question} onChange={e => setQModal({ ...qModal, question: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            <textarea rows={3} placeholder="Answer" value={qModal.answer} onChange={e => setQModal({ ...qModal, answer: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm" />
            <div className="flex gap-2 pt-2">
              <button onClick={() => setQModal(null)} className="flex-1 py-2 rounded-xl bg-slate-800 text-xs">Cancel</button>
              <button
                onClick={() => {
                  if (!qModal.question.trim()) {
                    showToast('Please enter a question.', 'error');
                    return;
                  }
                  saveQuestion(qModal);
                  setQModal(null);
                }}
                className="flex-1 py-2 rounded-xl bg-amber-600 text-xs font-bold text-white"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* USER EDIT MODAL (MASTER ADMIN) */}
      {userEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white space-y-3">
            <h3 className="font-bold text-sm">Edit Student Account</h3>
            <input type="text" placeholder="Full Name" value={userEditModal.name} onChange={e => setUserEditModal({ ...userEditModal, name: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            <input type="text" placeholder="Class / Course" value={userEditModal.className} onChange={e => setUserEditModal({ ...userEditModal, className: e.target.value })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            <input type="number" placeholder="Wallet Balance (₹)" value={userEditModal.walletBalance} onChange={e => setUserEditModal({ ...userEditModal, walletBalance: Math.max(0, Number(e.target.value)) })} className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm" />
            <div className="flex gap-2 pt-2">
              <button onClick={() => setUserEditModal(null)} className="flex-1 py-2 rounded-xl bg-slate-800 text-xs">Cancel</button>
              <button onClick={() => { adminUpdateUser(userEditModal); setUserEditModal(null); }} className="flex-1 py-2 rounded-xl bg-amber-600 text-xs font-bold text-white">Update Student</button>
            </div>
          </div>
        </div>
      )}

      {/* GRANT / REVOKE ACCESS MODAL (MASTER ADMIN) */}
      {accessUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-amber-300">Manage Paid Access</h3>
                <p className="text-[11px] text-slate-400">{accessUser.name} ({accessUser.email})</p>
              </div>
              <button onClick={() => setAccessModalUserId(null)} className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <h4 className="text-xs font-bold text-indigo-300 mb-1.5">Courses</h4>
                <div className="space-y-1.5">
                  {courses.length === 0 ? (
                    <p className="text-[11px] text-slate-500">No courses uploaded yet.</p>
                  ) : courses.map(c => {
                    const granted = accessUser.enrolledCourses.includes(c.id);
                    return (
                      <div key={c.id} className="flex items-center justify-between bg-slate-800/70 px-3 py-2 rounded-xl text-xs">
                        <span className="truncate pr-2">{c.title} (₹{c.price})</span>
                        <button
                          onClick={() => adminGrantOrRevokeAccess(accessUser.id, c.id, 'course')}
                          className={`px-2.5 py-1 rounded-lg font-bold shrink-0 ${granted ? 'bg-rose-600/20 text-rose-400' : 'bg-emerald-600/20 text-emerald-400'}`}
                        >
                          {granted ? 'Revoke' : 'Grant'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-amber-300 mb-1.5">Paid Notes</h4>
                <div className="space-y-1.5">
                  {notes.filter(n => n.category === 'paid').length === 0 ? (
                    <p className="text-[11px] text-slate-500">No paid notes uploaded yet.</p>
                  ) : notes.filter(n => n.category === 'paid').map(n => {
                    const granted = accessUser.purchasedNotes.includes(n.id);
                    return (
                      <div key={n.id} className="flex items-center justify-between bg-slate-800/70 px-3 py-2 rounded-xl text-xs">
                        <span className="truncate pr-2">{n.title} (₹{n.price})</span>
                        <button
                          onClick={() => adminGrantOrRevokeAccess(accessUser.id, n.id, 'note')}
                          className={`px-2.5 py-1 rounded-lg font-bold shrink-0 ${granted ? 'bg-rose-600/20 text-rose-400' : 'bg-emerald-600/20 text-emerald-400'}`}
                        >
                          {granted ? 'Revoke' : 'Grant'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-sky-300 mb-1.5">Paid Books</h4>
                <div className="space-y-1.5">
                  {books.filter(b => b.priceType === 'paid').length === 0 ? (
                    <p className="text-[11px] text-slate-500">No paid books uploaded yet.</p>
                  ) : books.filter(b => b.priceType === 'paid').map(b => {
                    const granted = accessUser.purchasedBooks.includes(b.id);
                    return (
                      <div key={b.id} className="flex items-center justify-between bg-slate-800/70 px-3 py-2 rounded-xl text-xs">
                        <span className="truncate pr-2">{b.title} (₹{b.price})</span>
                        <button
                          onClick={() => adminGrantOrRevokeAccess(accessUser.id, b.id, 'book')}
                          className={`px-2.5 py-1 rounded-lg font-bold shrink-0 ${granted ? 'bg-rose-600/20 text-rose-400' : 'bg-emerald-600/20 text-emerald-400'}`}
                        >
                          {granted ? 'Revoke' : 'Grant'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM DELETE CONFIRMATION MODAL */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm bg-slate-900 border border-rose-500/40 rounded-2xl p-5 text-white space-y-4 shadow-2xl">
            <div className="flex items-center gap-2.5 text-rose-400">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">{deleteConfirm.title}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{deleteConfirm.message}</p>
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  deleteConfirm.onConfirm();
                  setDeleteConfirm(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white shadow"
              >
                Yes, Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PAYMENT PROOF SCREENSHOT ZOOM MODAL */}
      {proofZoomUrl && (
        <div
          onClick={() => setProofZoomUrl(null)}
          className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-4 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-white">Student Payment Proof Screenshot</h4>
              <button
                type="button"
                onClick={() => setProofZoomUrl(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={proofZoomUrl}
              alt="Enlarged Payment Screenshot"
              referrerPolicy="no-referrer"
              className="w-full max-h-[75vh] object-contain rounded-xl bg-black"
            />
          </div>
        </div>
      )}

    </div>
  );
};
