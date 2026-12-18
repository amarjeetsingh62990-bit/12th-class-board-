import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { 
  User, LogOut, PlusCircle, Phone, Mail, Bookmark, HardDriveDownload, Trash2, Languages, Lock, BookOpen, FileText,
  QrCode, Copy, Check, Eye, X, Upload, Loader2
} from 'lucide-react';
import { AppLogo, APP_NAME } from '../AppLogo';
import { uploadFileToStorage } from '../../services/firebaseService';
import { AdUnit } from '../AdSenseUnit';

export const AccountTab: React.FC = () => {
  const { 
    currentUser, logoutUser, resetAdminPassword, changeStudentPassword,
    transactions, supportTickets, createSupportTicket, paymentSettings,
    addWalletBalance, openBookInReader, openNoteInReader, openPYQInReader,
    books, notes, pyqPapers, toggleBookmark, removeOfflineDownload,
    language, setLanguage, showToast, t
  } = useApp();

  const [addMoneyModal, setAddMoneyModal] = useState(false);
  const [topupAmount, setTopupAmount] = useState('500');
  const [topupUtr, setTopupUtr] = useState('');
  const [paymentProofUrl, setPaymentProofUrl] = useState('');
  const [uploadingTopupProof, setUploadingTopupProof] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [previewProofUrl, setPreviewProofUrl] = useState<string | null>(null);
  const [supportModal, setSupportModal] = useState(false);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [activeAccountSubTab, setActiveAccountSubTab] = useState<'wallet' | 'saved' | 'purchases' | 'quizzes' | 'support'>(() => {
    try {
      const saved = sessionStorage.getItem('c12be_v2_account_subtab');
      if (saved === 'wallet' || saved === 'saved' || saved === 'purchases' || saved === 'quizzes' || saved === 'support') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'wallet';
  });

  useEffect(() => {
    try {
      sessionStorage.setItem('c12be_v2_account_subtab', activeAccountSubTab);
    } catch {
      // ignore
    }
  }, [activeAccountSubTab]);

  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passError, setPassError] = useState('');

  if (!currentUser) {
    return (
      <div className="pb-24 pt-12 px-4 max-w-md mx-auto text-center space-y-4 animate-fade-in text-slate-100">
        <div className="w-16 h-16 rounded-2xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center mx-auto">
          <User className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold">Sign In Required</h3>
        <p className="text-xs text-slate-400">Please sign in to access your {APP_NAME} account.</p>
      </div>
    );
  }

  const handleTopupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(topupAmount);
    if (!amt || amt <= 0) return;
    if (!topupUtr.trim()) {
      showToast('Please enter your UTR / Transaction Reference ID.', 'error');
      return;
    }
    if (!paymentProofUrl) {
      showToast('Please upload your payment screenshot.', 'error');
      return;
    }
    addWalletBalance(amt, `Wallet Top-up via UPI QR`, paymentProofUrl, topupUtr.trim());
    setAddMoneyModal(false);
    setTopupAmount('500');
    setTopupUtr('');
    setPaymentProofUrl('');
  };

  const handleTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject || !ticketMessage) return;
    createSupportTicket(ticketSubject, ticketMessage);
    setSupportModal(false);
    setTicketSubject('');
    setTicketMessage('');
  };

  const userTransactions = transactions.filter(t => t.userId === currentUser.id);
  const userTickets = supportTickets.filter(t => t.userId === currentUser.id);

  return (
    <div className="pb-24 pt-3 px-4 max-w-xl mx-auto space-y-4 animate-fade-in text-slate-100">
      
      {/* PROFILE CARD */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/10 rounded-full blur-2xl"></div>
        
        <div className="flex items-center gap-4 relative z-10">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 text-white font-black text-2xl flex items-center justify-center shadow-lg">
            {currentUser.name.charAt(0)}
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">{currentUser.name}</h3>
              <span className="text-[10px] uppercase font-bold tracking-wider bg-indigo-500/20 text-indigo-400 px-2.5 py-0.5 rounded-full">
                {currentUser.role}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">{currentUser.email} {currentUser.phone ? `• ${currentUser.phone}` : ''}</p>
            <p className="text-xs font-semibold text-indigo-300 mt-1">Class: {currentUser.className}</p>
          </div>
        </div>

        {/* WALLET MINI BANNER */}
        <div className="mt-4 pt-4 border-t border-slate-800 flex items-center justify-between relative z-10">
          <div>
            <p className="text-xs text-slate-400">{t('walletBalance')}</p>
            <h4 className="text-2xl font-black text-white">₹{currentUser.walletBalance}</h4>
          </div>
          <button 
            onClick={() => setAddMoneyModal(true)}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 flex items-center gap-1.5 transition-all"
          >
            <PlusCircle className="w-4 h-4" /> {t('addMoney')}
          </button>
        </div>
      </div>

      {/* LANGUAGE & READING PREFERENCES BAR */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-500/15 text-indigo-400">
            <Languages className="w-4 h-4" />
          </div>
          <div>
            <h5 className="text-xs font-bold text-white">App Language / भाषा</h5>
            <p className="text-[10px] text-slate-400">Switch between English & Hindi UI</p>
          </div>
        </div>
        <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-bold">
          <button 
            onClick={() => setLanguage('en')}
            className={`px-3 py-1 rounded-lg transition-all ${language === 'en' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
          >
            English
          </button>
          <button 
            onClick={() => setLanguage('hi')}
            className={`px-3 py-1 rounded-lg transition-all ${language === 'hi' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
          >
            हिंदी
          </button>
        </div>
      </div>

      {/* ACCOUNT SUB-TABS */}
      <div className="grid grid-cols-5 gap-1.5 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 text-[11px] font-semibold">
        <button 
          onClick={() => setActiveAccountSubTab('wallet')}
          className={`py-2 rounded-xl transition-all ${activeAccountSubTab === 'wallet' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
        >
          Wallet
        </button>
        <button 
          onClick={() => setActiveAccountSubTab('saved')}
          className={`py-2 rounded-xl transition-all ${activeAccountSubTab === 'saved' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
        >
          Saved
        </button>
        <button 
          onClick={() => setActiveAccountSubTab('purchases')}
          className={`py-2 rounded-xl transition-all ${activeAccountSubTab === 'purchases' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
        >
          Orders
        </button>
        <button 
          onClick={() => setActiveAccountSubTab('quizzes')}
          className={`py-2 rounded-xl transition-all ${activeAccountSubTab === 'quizzes' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
        >
          Quizzes
        </button>
        <button 
          onClick={() => setActiveAccountSubTab('support')}
          className={`py-2 rounded-xl transition-all ${activeAccountSubTab === 'support' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
        >
          Support
        </button>
      </div>

      {/* SUB-TAB 1: WALLET & PAYMENT HISTORY */}
      {activeAccountSubTab === 'wallet' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-slate-200">Payment & Transaction History</h4>
            <span className="text-xs text-slate-400">{userTransactions.length} items</span>
          </div>

          <div className="space-y-2.5">
            {userTransactions.length === 0 ? (
              <div className="text-center py-10 text-slate-400 bg-slate-900/50 rounded-2xl border border-slate-800 text-xs">
                No transactions recorded yet.
              </div>
            ) : (
              userTransactions.map(tx => {
                const statusLabel =
                  tx.status === 'Pending'
                    ? 'Pending Verification'
                    : tx.status === 'Success'
                      ? 'Approved'
                      : 'Rejected';
                return (
                  <div key={tx.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h5 className="font-bold text-xs text-white truncate">{tx.itemTitle || tx.purpose}</h5>
                      <p className="text-[10px] text-slate-400 mt-0.5">{tx.date}</p>
                      {tx.utr && (
                        <p className="text-[10px] font-mono text-amber-300 mt-0.5 truncate">
                          UTR: {tx.utr}
                        </p>
                      )}
                      {tx.proofUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewProofUrl(tx.proofUrl || null)}
                          className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-sky-400 hover:text-sky-300"
                        >
                          <Eye className="w-3 h-3" /> View Payment Screenshot
                        </button>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <span className={`text-xs font-black ${tx.type === 'credit' ? 'text-emerald-400' : 'text-amber-400'}`}>
                        ₹{tx.amount}
                      </span>
                      <div className="mt-1">
                        <span className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${
                          tx.status === 'Success' ? 'bg-emerald-500/20 text-emerald-400' :
                          tx.status === 'Pending' ? 'bg-amber-500/20 text-amber-400' : 'bg-rose-500/20 text-rose-400'
                        }`}>
                          {statusLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: MY DOWNLOADS & SAVED ITEMS */}
      {activeAccountSubTab === 'saved' && (
        <div className="space-y-4">
          <div>
            <h4 className="font-bold text-xs uppercase tracking-wider text-emerald-400 mb-2 flex items-center gap-1.5">
              <HardDriveDownload className="w-4 h-4" /> In-App Saved Materials ({currentUser.offlineDownloads.length})
            </h4>
            <div className="space-y-2">
              {currentUser.offlineDownloads.length === 0 ? (
                <div className="text-center py-6 bg-slate-900/50 border border-slate-800 rounded-xl text-xs text-slate-400">
                  No in-app saved files yet.
                </div>
              ) : (
                currentUser.offlineDownloads.map(item => (
                  <div key={item.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2">
                    <div className="truncate">
                      <span className="text-[10px] uppercase font-bold text-emerald-400">{item.type} • {item.subject}</span>
                      <h5 className="font-bold text-xs text-white truncate">{item.title}</h5>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => {
                          if (item.type === 'book') {
                            const b = books.find(x => x.id === item.id);
                            if (b) openBookInReader(b);
                          } else if (item.type === 'note') {
                            const n = notes.find(x => x.id === item.id);
                            if (n) openNoteInReader(n);
                          } else {
                            const p = pyqPapers.find(x => x.id === item.id);
                            if (p) openPYQInReader(p);
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
                      >
                        Open
                      </button>
                      <button onClick={() => removeOfflineDownload(item.id)} className="p-1.5 rounded-lg bg-rose-600/20 text-rose-400">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <h4 className="font-bold text-xs uppercase tracking-wider text-amber-400 mb-2 flex items-center gap-1.5">
              <Bookmark className="w-4 h-4" /> Bookmarked Topics ({currentUser.bookmarks.length})
            </h4>
            <div className="space-y-2">
              {currentUser.bookmarks.length === 0 ? (
                <div className="text-center py-6 bg-slate-900/50 border border-slate-800 rounded-xl text-xs text-slate-400">
                  No bookmarks added yet.
                </div>
              ) : (
                currentUser.bookmarks.map(bm => (
                  <div key={bm.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2">
                    <div className="truncate">
                      <span className="text-[10px] uppercase font-bold text-amber-400">{bm.type} • {bm.subtitle}</span>
                      <h5 className="font-bold text-xs text-white truncate">{bm.title}</h5>
                    </div>
                    <button
                      onClick={() => toggleBookmark({ id: bm.id, type: bm.type, title: bm.title, subtitle: bm.subtitle })}
                      className="p-1.5 rounded-lg bg-slate-800 text-amber-400 shrink-0"
                    >
                      <Bookmark className="w-4 h-4 fill-amber-400" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: PURCHASES */}
      {activeAccountSubTab === 'purchases' && (
        <div className="space-y-3">
          <h4 className="font-bold text-sm text-slate-200">My Purchased Books & Notes</h4>
          <div className="space-y-2.5">
            {currentUser.purchasedBooks.length === 0 && currentUser.purchasedNotes.length === 0 ? (
              <div className="text-center py-10 bg-slate-900/50 rounded-2xl border border-slate-800 text-xs text-slate-400">
                You haven't purchased any locked books or notes yet.
              </div>
            ) : (
              <>
                {currentUser.purchasedBooks.map(bId => {
                  const book = books.find(b => b.id === bId);
                  if (!book) return null;
                  return (
                    <div key={bId} className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {book.coverUrl ? (
                          <img src={book.coverUrl} alt={book.title} loading="lazy" decoding="async" className="w-10 h-14 object-cover rounded-lg" />
                        ) : (
                          <div className="w-10 h-14 rounded-lg bg-slate-800 flex items-center justify-center text-indigo-400">
                            <BookOpen className="w-5 h-5" />
                          </div>
                        )}
                        <div>
                          <h5 className="font-bold text-xs text-white">{book.title}</h5>
                          <p className="text-[10px] text-slate-400">Book • {book.subject}</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => openBookInReader(book)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                      >
                        Read
                      </button>
                    </div>
                  );
                })}
                {currentUser.purchasedNotes.map(nId => {
                  const note = notes.find(n => n.id === nId);
                  if (!note) return null;
                  return (
                    <div key={nId} className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {note.thumbnailUrl ? (
                          <img src={note.thumbnailUrl} alt={note.title} loading="lazy" decoding="async" className="w-10 h-10 object-cover rounded-lg" />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-slate-800 flex items-center justify-center text-sky-400">
                            <FileText className="w-5 h-5" />
                          </div>
                        )}
                        <div>
                          <h5 className="font-bold text-xs text-white">{note.title}</h5>
                          <p className="text-[10px] text-slate-400">Premium Note • {note.subject}</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => openNoteInReader(note)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                      >
                        Read
                      </button>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: QUIZ ATTEMPTS */}
      {activeAccountSubTab === 'quizzes' && (
        <div className="space-y-3">
          <h4 className="font-bold text-sm text-slate-200">Test & Quiz Analytics History</h4>
          <div className="space-y-2.5">
            {currentUser.quizAttempts.length === 0 ? (
              <div className="text-center py-10 text-slate-400 bg-slate-900/50 rounded-2xl border border-slate-800 text-xs">
                No quizzes attempted yet. Try a mock test from the Home tab!
              </div>
            ) : (
              currentUser.quizAttempts.map((attempt, idx) => (
                <div key={idx} className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between">
                  <div>
                    <h5 className="font-bold text-xs text-white">{attempt.quizTitle}</h5>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {attempt.date} • Accuracy: {attempt.accuracy ?? 80}%
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-black text-indigo-400">{attempt.score} / {attempt.totalMarks}</span>
                    <p className="text-[10px] text-emerald-400 font-semibold">{attempt.correctCount ?? 0}✓ / {attempt.wrongCount ?? 0}✗</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 5: SUPPORT & HELP DESK */}
      {activeAccountSubTab === 'support' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-slate-200">Support & Help Desk</h4>
            <button 
              onClick={() => setSupportModal(true)}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
            >
              Raise Ticket
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <a 
              href="https://wa.me/919876543210" 
              target="_blank" 
              rel="noreferrer"
              className="p-3 rounded-xl bg-emerald-600/20 border border-emerald-600/30 flex items-center gap-2 text-emerald-400 hover:bg-emerald-600/30 transition-all text-xs font-bold justify-center"
            >
              <Phone className="w-4 h-4" /> WhatsApp Support
            </a>
            <a 
              href="mailto:support@boardexcellence.in"
              className="p-3 rounded-xl bg-sky-600/20 border border-sky-600/30 flex items-center gap-2 text-sky-400 hover:bg-sky-600/30 transition-all text-xs font-bold justify-center"
            >
              <Mail className="w-4 h-4" /> Email Help Desk
            </a>
          </div>

          <div className="space-y-2.5 pt-2">
            <h5 className="text-xs font-semibold text-slate-400">My Support Tickets</h5>
            {userTickets.length === 0 ? (
              <div className="text-center py-8 text-slate-400 bg-slate-900/50 rounded-2xl border border-slate-800 text-xs">
                No active support tickets.
              </div>
            ) : (
              userTickets.map(ticket => (
                <div key={ticket.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-white">{ticket.subject}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${ticket.status === 'Resolved' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
                      {ticket.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{ticket.message}</p>
                  {ticket.adminReply && (
                    <div className="p-2.5 rounded-lg bg-indigo-950/60 border border-indigo-800/50 text-xs text-indigo-200">
                      <strong>Admin Reply:</strong> {ticket.adminReply}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* CHANGE PASSWORD & LOGOUT BUTTONS */}
      <div className="space-y-2.5">
        <button
          onClick={() => { setPassError(''); setOldPass(''); setNewPass(''); setConfirmPass(''); setPasswordModalOpen(true); }}
          className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-amber-300 font-semibold text-xs flex items-center justify-center gap-2 transition-all"
        >
          <Lock className="w-4 h-4" /> Change Password (Requires Old Password)
        </button>

        <button 
          onClick={logoutUser}
          className="w-full py-3 rounded-2xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-600/40 text-rose-400 font-semibold text-xs flex items-center justify-center gap-2 transition-all"
        >
          <LogOut className="w-4 h-4" /> Logout from {APP_NAME}
        </button>
      </div>

      {/* ACCOUNT TAB BRANDED FOOTER */}
      <div className="pt-4 pb-2 flex flex-col items-center text-center gap-2 border-t border-slate-800/80">
        <AppLogo className="w-12 h-12 border border-amber-400/30 shadow" />
        <div>
          <p className="text-xs font-extrabold text-amber-100">{APP_NAME}</p>
          <p className="text-[10px] text-slate-500">Official Board Exam Preparation Platform</p>
        </div>
      </div>

      {/* ADD MONEY MODAL */}
      {addMoneyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white shadow-2xl space-y-3.5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">Add Money to Study Wallet</h3>
              <button
                type="button"
                onClick={() => setAddMoneyModal(false)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">Scan the official UPI QR code, pay the amount, and submit your UTR & screenshot for verification.</p>

            {paymentSettings.qrImageUrl ? (
              <div className="flex justify-center">
                <div className="w-40 h-40 bg-white p-2 rounded-xl shadow">
                  <img
                    src={paymentSettings.qrImageUrl}
                    alt="Official Payment QR"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-center space-y-1">
                <QrCode className="w-6 h-6 text-amber-400 mx-auto" />
                <p className="text-xs text-amber-200 font-semibold">Admin QR Code not uploaded yet.</p>
              </div>
            )}

            {paymentSettings.upiId && (
              <div className="flex items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
                <span className="text-xs font-mono text-white truncate">{paymentSettings.upiId}</span>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(paymentSettings.upiId);
                      setCopiedUpi(true);
                      showToast('UPI ID copied!', 'success');
                      setTimeout(() => setCopiedUpi(false), 2000);
                    } catch {
                      showToast('Copy failed.', 'info');
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
                >
                  {copiedUpi ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copiedUpi ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}

            <form onSubmit={handleTopupSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Enter Amount (₹)</label>
                <input 
                  type="number"
                  required
                  min="10"
                  value={topupAmount}
                  onChange={e => setTopupAmount(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">12-Digit UTR / Transaction ID</label>
                <input 
                  type="text"
                  required
                  placeholder="Enter UTR / Transaction Reference ID"
                  value={topupUtr}
                  onChange={e => setTopupUtr(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Payment Screenshot</label>
                <label className="cursor-pointer w-full py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-dashed border-slate-600 text-xs font-semibold text-amber-300 flex items-center justify-center gap-2">
                  {uploadingTopupProof ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  <span>
                    {uploadingTopupProof
                      ? 'Uploading...'
                      : paymentProofUrl
                        ? 'Screenshot Attached (Tap to Replace)'
                        : 'Upload Payment Screenshot'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async e => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploadingTopupProof(true);
                      try {
                        const url = await uploadFileToStorage(file, 'payment-proofs');
                        setPaymentProofUrl(url);
                        showToast('Screenshot uploaded!', 'success');
                      } catch {
                        showToast('Failed to upload screenshot.', 'error');
                      } finally {
                        setUploadingTopupProof(false);
                      }
                    }}
                  />
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button 
                  type="button"
                  onClick={() => setAddMoneyModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={uploadingTopupProof}
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white shadow"
                >
                  Submit Payment Proof
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PAYMENT SCREENSHOT PREVIEW MODAL */}
      {previewProofUrl && (
        <div
          onClick={() => setPreviewProofUrl(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-xs text-white">Submitted Payment Screenshot</h4>
              <button
                type="button"
                onClick={() => setPreviewProofUrl(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewProofUrl}
              alt="Payment Proof"
              referrerPolicy="no-referrer"
              className="w-full max-h-[65vh] object-contain rounded-xl bg-black"
            />
          </div>
        </div>
      )}

      {/* SUPPORT TICKET MODAL */}
      {supportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white shadow-2xl space-y-4">
            <h3 className="font-bold text-base">Raise Support Ticket</h3>
            <form onSubmit={handleTicketSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Subject</label>
                <input 
                  type="text"
                  required
                  placeholder="e.g. Doubt in Physics Chapter 1"
                  value={ticketSubject}
                  onChange={e => setTicketSubject(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Message / Question</label>
                <textarea 
                  required
                  rows={4}
                  placeholder="Describe your issue or doubt in detail..."
                  value={ticketMessage}
                  onChange={e => setTicketMessage(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button 
                  type="button"
                  onClick={() => setSupportModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow"
                >
                  Submit Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STRICT CHANGE PASSWORD MODAL */}
      {passwordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm bg-slate-900 border border-amber-500/30 rounded-2xl p-5 text-white shadow-2xl space-y-4">
            <div>
              <h3 className="font-bold text-base flex items-center gap-2 text-amber-300">
                <Lock className="w-4 h-4" /> Change Account Password
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Enter your exact Old / Current Password before setting a new password.
              </p>
            </div>

            {passError && (
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 font-semibold">
                {passError}
              </div>
            )}

            <form
              onSubmit={e => {
                e.preventDefault();
                setPassError('');
                if (newPass !== confirmPass) {
                  setPassError('New Password and Confirm New Password do not match.');
                  return;
                }
                if (newPass.length < 4) {
                  setPassError('New Password must be at least 4 characters.');
                  return;
                }
                const ok = currentUser.role === 'admin'
                  ? resetAdminPassword(oldPass, newPass)
                  : changeStudentPassword(oldPass, newPass);
                if (ok) {
                  setPasswordModalOpen(false);
                } else {
                  setPassError('Old / Current Password is incorrect.');
                }
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Old / Current Password</label>
                <input
                  type="password"
                  required
                  placeholder="Enter old password"
                  value={oldPass}
                  onChange={e => setOldPass(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">New Password</label>
                <input
                  type="password"
                  required
                  placeholder="Enter new password"
                  value={newPass}
                  onChange={e => setNewPass(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Confirm / Re-enter New Password</label>
                <input
                  type="password"
                  required
                  placeholder="Re-enter new password"
                  value={confirmPass}
                  onChange={e => setConfirmPass(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white shadow"
                >
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AdUnit variant="banner" />

    </div>
  );
};
