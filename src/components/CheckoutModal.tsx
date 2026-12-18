import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  X, QrCode, Copy, Check, Download, ZoomIn, Upload, Loader2,
  BookOpen, FileText, Video, ShieldCheck, Wallet, Image as ImageIcon
} from 'lucide-react';
import { uploadFileToStorage } from '../services/firebaseService';

export const CheckoutModal: React.FC = () => {
  const {
    checkoutItem,
    setCheckoutItem,
    paymentSettings,
    currentUser,
    submitCheckoutPaymentProof,
    purchaseItem,
    openBookInReader,
    openNoteInReader,
    books,
    notes,
    showToast,
  } = useApp();

  const [utr, setUtr] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [qrZoomOpen, setQrZoomOpen] = useState(false);

  useEffect(() => {
    if (checkoutItem) {
      setUtr('');
      setProofUrl('');
      setCopiedUpi(false);
      setQrZoomOpen(false);
    }
  }, [checkoutItem?.id]);

  if (!checkoutItem || !currentUser) return null;

  const instructionLines = (paymentSettings.instructions || '')
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);

  const handleCopyUpi = async () => {
    if (!paymentSettings.upiId) return;
    try {
      await navigator.clipboard.writeText(paymentSettings.upiId);
      setCopiedUpi(true);
      showToast('UPI ID copied to clipboard!', 'success');
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      showToast('Copy failed. Please select and copy manually.', 'info');
    }
  };

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadFileToStorage(file, 'payment-proofs');
      setProofUrl(url);
      showToast('Payment screenshot attached!', 'success');
    } catch {
      showToast('Failed to process screenshot. Please try again.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitCheckoutPaymentProof({ utr, proofUrl });
  };

  const handleWalletInstantPay = () => {
    const ok = purchaseItem(checkoutItem.id, checkoutItem.type, checkoutItem.price);
    if (ok) {
      const itemId = checkoutItem.id;
      const itemType = checkoutItem.type;
      setCheckoutItem(null);
      if (itemType === 'book') {
        const b = books.find(x => x.id === itemId);
        if (b) openBookInReader(b);
      } else if (itemType === 'note') {
        const n = notes.find(x => x.id === itemId);
        if (n) openNoteInReader(n);
      }
    }
  };

  const ItemFallbackIcon =
    checkoutItem.type === 'book' ? BookOpen : checkoutItem.type === 'note' ? FileText : Video;

  const typeLabel =
    checkoutItem.type === 'book' ? 'Premium Book' : checkoutItem.type === 'note' ? 'Paid Note' : 'Video Course';

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
        <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-t-3xl sm:rounded-3xl text-slate-100 shadow-2xl max-h-[92vh] flex flex-col overflow-hidden">
          {/* Drag handle on mobile */}
          <div className="sm:hidden w-10 h-1.5 bg-slate-700 rounded-full mx-auto mt-2.5 shrink-0" />

          {/* Header */}
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-white">UPI QR Payment Checkout</h3>
                <p className="text-[11px] text-slate-400">Scan, pay & upload proof to unlock</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setCheckoutItem(null)}
              className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center"
              aria-label="Close checkout"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* Item Summary Card */}
            <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3.5 flex items-center gap-3.5">
              {checkoutItem.coverUrl ? (
                <img
                  src={checkoutItem.coverUrl}
                  alt={checkoutItem.title}
                  referrerPolicy="no-referrer"
                  className="w-14 h-18 object-cover rounded-xl border border-slate-800 shrink-0"
                />
              ) : (
                <div className="w-14 h-18 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-indigo-400 shrink-0">
                  <ItemFallbackIcon className="w-6 h-6" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                  {typeLabel}
                </span>
                <h4 className="font-bold text-sm text-white line-clamp-2 leading-snug mt-0.5">
                  {checkoutItem.title}
                </h4>
                {checkoutItem.subtitle && (
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">{checkoutItem.subtitle}</p>
                )}
              </div>
              <div className="text-right shrink-0 pl-2">
                <span className="text-[10px] text-slate-400 block">Payable</span>
                <span className="text-xl font-black text-amber-400">₹{checkoutItem.price}</span>
              </div>
            </div>

            {/* Admin QR Code & UPI ID Card */}
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                    Pay To Official Account
                  </span>
                  <h5 className="text-sm font-bold text-white">
                    {paymentSettings.merchantName || 'Class 12 Board Excellence'}
                  </h5>
                </div>
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
              </div>

              {paymentSettings.qrImageUrl ? (
                <div className="flex flex-col items-center gap-2.5">
                  <div className="bg-white p-3 rounded-2xl shadow-lg border border-slate-200">
                    <img
                      src={paymentSettings.qrImageUrl}
                      alt="Official UPI Payment QR Code"
                      referrerPolicy="no-referrer"
                      onClick={() => setQrZoomOpen(true)}
                      className="w-48 h-48 object-contain cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQrZoomOpen(true)}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <ZoomIn className="w-4 h-4 text-sky-400" /> Zoom QR
                    </button>
                    <a
                      href={paymentSettings.qrImageUrl}
                      download="payment-qr-code.png"
                      className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Download className="w-4 h-4 text-emerald-400" /> Download QR
                    </a>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-center space-y-1">
                  <QrCode className="w-7 h-7 text-amber-400 mx-auto" />
                  <p className="text-xs font-semibold text-amber-200">
                    QR Code image not uploaded by Admin yet.
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {paymentSettings.upiId
                      ? 'Please copy the UPI ID below to complete payment.'
                      : 'Please ask Master Admin to configure Payment QR & UPI settings.'}
                  </p>
                </div>
              )}

              {/* UPI ID Copy Row */}
              {paymentSettings.upiId && (
                <div className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5">
                  <div className="min-w-0">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">UPI ID</span>
                    <span className="text-xs sm:text-sm font-mono font-bold text-white truncate block">
                      {paymentSettings.upiId}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
                  >
                    {copiedUpi ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copiedUpi ? 'Copied' : 'Copy UPI ID'}
                  </button>
                </div>
              )}

              {/* 3-Step Payment Instructions */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                  How to Pay & Unlock
                </p>
                {instructionLines.length > 0 ? (
                  <div className="space-y-1 text-xs text-slate-300 leading-relaxed">
                    {instructionLines.map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-1 text-xs text-slate-300 leading-relaxed">
                    <p>1. Scan this QR Code using PhonePe / GPay / Paytm.</p>
                    <p>2. Pay the exact amount (₹{checkoutItem.price}).</p>
                    <p>3. Enter your 12-digit UTR / Transaction ID and upload the payment screenshot below.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Proof Submission Form */}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  UTR / Transaction Reference ID <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter 12-digit UTR / Transaction Ref ID"
                  value={utr}
                  onChange={e => setUtr(e.target.value)}
                  className="w-full min-h-[44px] bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Upload Payment Screenshot <span className="text-rose-400">*</span>
                </label>
                {proofUrl ? (
                  <div className="bg-slate-950 border border-emerald-500/40 rounded-xl p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={proofUrl}
                        alt="Uploaded payment proof"
                        className="w-14 h-14 object-cover rounded-lg border border-slate-700 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-emerald-400">Screenshot Attached</p>
                        <p className="text-[11px] text-slate-400 truncate">Ready for admin verification</p>
                      </div>
                    </div>
                    <label className="cursor-pointer min-h-[44px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center shrink-0">
                      Replace
                      <input type="file" accept="image/*" onChange={handleScreenshotUpload} className="hidden" />
                    </label>
                  </div>
                ) : (
                  <label className="cursor-pointer min-h-[56px] w-full rounded-xl bg-slate-950 hover:bg-slate-800/80 border-2 border-dashed border-slate-700 hover:border-amber-500/60 px-4 py-3 flex items-center justify-center gap-2 text-xs font-semibold text-amber-300 transition-colors">
                    {uploading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Uploading Screenshot...</span>
                      </>
                    ) : (
                      <>
                        <ImageIcon className="w-4 h-4" />
                        <span>Tap to Upload Payment Screenshot</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploading}
                      onChange={handleScreenshotUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <button
                type="submit"
                disabled={uploading}
                className="w-full min-h-[48px] py-3 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-sm font-extrabold shadow-lg shadow-amber-600/20 flex items-center justify-center gap-2 transition-all"
              >
                <Upload className="w-4 h-4" /> Submit Payment Proof
              </button>
            </form>

            {/* Optional Wallet Pay if user already has sufficient balance */}
            {currentUser.walletBalance >= checkoutItem.price && (
              <button
                type="button"
                onClick={handleWalletInstantPay}
                className="w-full min-h-[44px] py-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2"
              >
                <Wallet className="w-4 h-4" /> Or Pay Instantly via Study Wallet (Balance: ₹{currentUser.walletBalance})
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Full-Screen Zoomed QR Modal */}
      {qrZoomOpen && paymentSettings.qrImageUrl && (
        <div
          onClick={() => setQrZoomOpen(false)}
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center p-6 bg-black/90 backdrop-blur-md animate-fade-in"
        >
          <button
            type="button"
            onClick={() => setQrZoomOpen(false)}
            className="absolute top-4 right-4 min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 text-white flex items-center justify-center"
            aria-label="Close zoomed QR"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            onClick={e => e.stopPropagation()}
            className="bg-white p-4 rounded-3xl shadow-2xl max-w-xs w-full text-center space-y-2"
          >
            <img
              src={paymentSettings.qrImageUrl}
              alt="Zoomed UPI Payment QR Code"
              referrerPolicy="no-referrer"
              className="w-full aspect-square object-contain"
            />
            <p className="text-xs font-bold text-slate-900">
              {paymentSettings.merchantName || 'Class 12 Board Excellence'}
            </p>
            {paymentSettings.upiId && (
              <p className="text-[11px] font-mono text-slate-600">{paymentSettings.upiId}</p>
            )}
          </div>
        </div>
      )}
    </>
  );
};
