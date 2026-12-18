import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { StudyPrivacyWrapper, InlineWatermark } from '../PrivacyShield';
import { 
  ArrowLeft, Lock, Headphones, CheckCircle2, Clock, Play, Bookmark, HardDriveDownload,
  Radio, Bell, BellRing, ScrollText, Trophy, Flame, MessagesSquare, Bot, Send,
  Image as ImageIcon, Layers, RotateCw, BookOpen, Trash2, X, FileText, Video
} from 'lucide-react';
import { AdUnit } from '../AdSenseUnit';

export const FeatureDetailView: React.FC = () => {
  const { 
    activeView, setActiveView, notes, books, questionBank, 
    courses, announcements, currentUser, users, openCheckout, hasPendingPayment,
    quizzes, setSelectedQuiz, openNoteInReader, openBookInReader, openPYQInReader,
    toggleBookmark, isBookmarked, saveForOffline, removeOfflineDownload, isSavedOffline,
    liveClasses, toggleLiveClassNotify, pyqPapers, doubts, addDoubtPost, addDoubtReply, askAIAboutDoubt,
    flashcards, formulas, t
  } = useApp();

  // Sub-states for new views
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('c12be_v2_feature_video') || null;
    } catch {
      return null;
    }
  });
  const [pyqSubject, setPyqSubject] = useState('All');
  const [pyqYear, setPyqYear] = useState('All');
  const [lbTab, setLbTab] = useState<'weekly' | 'alltime'>('weekly');

  // Doubt Corner states
  const [doubtSubject, setDoubtSubject] = useState('Physics');
  const [doubtText, setDoubtText] = useState(() => {
    try {
      return sessionStorage.getItem('c12be_v2_doubt_draft') || '';
    } catch {
      return '';
    }
  });
  const [doubtImg, setDoubtImg] = useState('');
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyInput, setReplyInput] = useState('');

  // Flashcards & Formula states
  const [revTab, setRevTab] = useState<'flashcards' | 'formulas'>('flashcards');
  const [revSubject, setRevSubject] = useState('All');
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      if (activeVideoUrl) {
        sessionStorage.setItem('c12be_v2_feature_video', activeVideoUrl);
      } else {
        sessionStorage.removeItem('c12be_v2_feature_video');
      }
    } catch {
      // ignore
    }
  }, [activeVideoUrl]);

  useEffect(() => {
    try {
      sessionStorage.setItem('c12be_v2_doubt_draft', doubtText);
    } catch {
      // ignore
    }
  }, [doubtText]);

  if (!activeView) return null;

  const handleBack = () => setActiveView(null);
  const [viewType, queryParam] = activeView.includes(':') ? activeView.split(':') : [activeView, ''];
  const isProtectedStudyView = viewType === 'notes-paid' || viewType === 'qbank' || viewType === 'pyq';

  const handleDoubtImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setDoubtImg(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitDoubt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!doubtText.trim()) return;
    addDoubtPost(doubtSubject, doubtText, doubtImg || undefined);
    setDoubtText('');
    setDoubtImg('');
  };

  // Compute Leaderboard rankings
  const rankedStudents = [...users]
    .filter(u => u.role === 'student')
    .map(u => {
      const totalQuizScore = u.quizAttempts.reduce((sum, a) => sum + a.score, 0);
      const weeklyScore = totalQuizScore + u.studyStreak * 5;
      const allTimeScore = totalQuizScore * 2 + u.chaptersCompleted * 10 + u.studyStreak * 8;
      return {
        ...u,
        displayScore: lbTab === 'weekly' ? weeklyScore : allTimeScore
      };
    })
    .sort((a, b) => b.displayScore - a.displayScore);

  return (
    <StudyPrivacyWrapper blurOnFocusLoss={isProtectedStudyView} showWatermark>
      <div className="pb-24 pt-3 px-4 max-w-xl mx-auto space-y-4 animate-fade-in text-slate-100">
      
      {/* Top Header */}
      <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
        <button 
          onClick={handleBack}
          className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h3 className="font-bold text-base capitalize">
          {viewType === 'notes-free' && 'Free Notes & Study Materials'}
          {viewType === 'notes-paid' && 'Paid Premium Notes'}
          {viewType === 'quizzes' && 'Mock Tests & Quizzes'}
          {viewType === 'courses' && 'Structured Courses & Video Classes'}
          {viewType === 'qbank' && 'Question Bank & Important Q&A'}
          {viewType === 'videos' && 'HD Video Lectures & Playlists'}
          {viewType === 'live-classes' && 'Live Classes & Timetable'}
          {viewType === 'pyq' && 'Previous Year & Model Papers (PYQ)'}
          {viewType === 'leaderboard' && 'Student Leaderboard & Rankings'}
          {viewType === 'doubts' && 'Doubt Corner & Student Community'}
          {viewType === 'flashcards' && 'Quick Revision & Flashcards'}
          {viewType === 'downloads' && 'In-App Saved Library & Bookmarks'}
          {viewType === 'updates' && 'Daily Announcements & Exam Notices'}
          {viewType === 'support' && 'Support & Help Desk'}
          {viewType === 'search' && `Search Results for "${queryParam}"`}
        </h3>
      </div>

      {/* 1. FREE NOTES VIEW */}
      {viewType === 'notes-free' && (
        <div className="space-y-3">
          {notes.filter(n => n.category === 'free').length === 0 ? (
            <div className="p-8 text-center bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
              No free notes uploaded yet. Content added by Master Admin will appear here.
            </div>
          ) : (
            notes.filter(n => n.category === 'free').map(note => {
              const bookmarked = isBookmarked(note.id);
              const savedOffline = isSavedOffline(note.id);
              return (
                <div key={note.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex gap-3.5 shadow-lg">
                  {note.thumbnailUrl ? (
                    <img src={note.thumbnailUrl} alt={note.title} loading="lazy" decoding="async" className="w-20 h-24 object-cover rounded-xl shrink-0" />
                  ) : (
                    <div className="w-20 h-24 rounded-xl bg-slate-800 flex items-center justify-center text-sky-400 shrink-0">
                      <FileText className="w-6 h-6" />
                    </div>
                  )}
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-sky-500/20 text-sky-400 px-2 py-0.5 rounded-md">
                          {note.subject} • Free
                        </span>
                        <button
                          onClick={() => toggleBookmark({ id: note.id, type: 'note', title: note.title, subtitle: note.subject })}
                          className={`p-1.5 rounded-lg ${bookmarked ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-400'}`}
                          title="Bookmark Note"
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${bookmarked ? 'fill-amber-400' : ''}`} />
                        </button>
                      </div>
                      <h4 className="font-bold text-sm text-white mt-1 line-clamp-1">{note.title}</h4>
                      <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{note.description}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-800">
                      <button
                        onClick={() => saveForOffline({ id: note.id, type: 'note', title: note.title, subject: note.subject })}
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border flex items-center gap-1 ${
                          savedOffline ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' : 'bg-slate-800 border-slate-700 text-slate-300'
                        }`}
                      >
                        {savedOffline ? <CheckCircle2 className="w-3.5 h-3.5" /> : <HardDriveDownload className="w-3.5 h-3.5" />}
                        {savedOffline ? 'Saved' : 'Save In-App'}
                      </button>
                      <button 
                        onClick={() => openNoteInReader(note)}
                        className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5"
                      >
                        <BookOpen className="w-3.5 h-3.5" /> Read Note
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 2. PAID NOTES VIEW */}
      {viewType === 'notes-paid' && (
        <div className="space-y-3">
          {notes.filter(n => n.category === 'paid').length === 0 ? (
            <div className="p-8 text-center bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
              No premium notes uploaded yet.
            </div>
          ) : (
            notes.filter(n => n.category === 'paid').map(note => {
              const isPurchased = currentUser?.purchasedNotes.includes(note.id);
              const isPending = !isPurchased && hasPendingPayment(note.id, 'note');
              const bookmarked = isBookmarked(note.id);
              const savedOffline = isSavedOffline(note.id);
              return (
                <div key={note.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex gap-3.5 shadow-lg">
                  {note.thumbnailUrl ? (
                    <img src={note.thumbnailUrl} alt={note.title} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="w-20 h-24 object-cover rounded-xl shrink-0" />
                  ) : (
                    <div className="w-20 h-24 rounded-xl bg-slate-800 flex items-center justify-center text-amber-400 shrink-0">
                      <FileText className="w-6 h-6" />
                    </div>
                  )}
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-md">
                          {note.subject} • Premium
                        </span>
                        <button
                          onClick={() => toggleBookmark({ id: note.id, type: 'note', title: note.title, subtitle: note.subject })}
                          className={`p-1.5 rounded-lg ${bookmarked ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-400'}`}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${bookmarked ? 'fill-amber-400' : ''}`} />
                        </button>
                      </div>
                      <h4 className="font-bold text-sm text-white mt-1 line-clamp-1">{note.title}</h4>
                      <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{note.description}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-800">
                      <span className="text-sm font-black text-white">₹{note.price}</span>
                      {isPurchased ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => saveForOffline({ id: note.id, type: 'note', title: note.title, subject: note.subject })}
                            className={`p-1.5 rounded-xl border ${savedOffline ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' : 'bg-slate-800 border-slate-700 text-slate-300'}`}
                            title={savedOffline ? 'Saved In-App' : 'Save In-App'}
                          >
                            {savedOffline ? <CheckCircle2 className="w-4 h-4" /> : <HardDriveDownload className="w-4 h-4" />}
                          </button>
                          <button 
                            onClick={() => openNoteInReader(note)}
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"
                          >
                            <BookOpen className="w-3.5 h-3.5" /> Read Note
                          </button>
                        </div>
                      ) : isPending ? (
                        <span className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" /> Pending Verification
                        </span>
                      ) : (
                        <button 
                          onClick={() => openCheckout({
                            id: note.id,
                            type: 'note',
                            title: note.title,
                            subtitle: note.subject,
                            coverUrl: note.thumbnailUrl,
                            price: note.price || 49,
                          })}
                          className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5"
                        >
                          <Lock className="w-3.5 h-3.5" /> Unlock Note
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 3. QUIZZES / MOCK TESTS */}
      {viewType === 'quizzes' && (
        <div className="space-y-3">
          {quizzes.length === 0 ? (
            <div className="p-8 text-center bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
              No mock tests or quizzes created yet.
            </div>
          ) : (
            quizzes.map(quiz => (
              <div key={quiz.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between shadow-lg">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-md">
                    {quiz.subject} • {quiz.durationMinutes} mins
                  </span>
                  <h4 className="font-bold text-sm text-white mt-1.5">{quiz.title}</h4>
                  <p className="text-xs text-slate-400 mt-0.5">{quiz.questions.length} Questions • {quiz.totalMarks} Marks</p>
                </div>
                <button 
                  onClick={() => setSelectedQuiz(quiz)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow shrink-0"
                >
                  Start Test
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* 4. LIVE CLASSES & TIMETABLE */}
      {viewType === 'live-classes' && (
        <div className="space-y-3.5">
          {liveClasses.length === 0 ? (
            <div className="p-8 text-center bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
              No live classes scheduled yet.
            </div>
          ) : (
            liveClasses.map(lc => {
              const isNotified = currentUser?.notifiedLiveClasses.includes(lc.id);
              return (
                <div key={lc.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-lg">
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                      lc.status === 'live' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
                      lc.status === 'upcoming' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                      'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                    }`}>
                      {lc.status === 'live' && <Radio className="w-3 h-3 animate-pulse" />}
                      {lc.status} • {lc.subject}
                    </span>
                    <span className="text-xs font-semibold text-slate-400">{lc.dateTime}</span>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-white">{lc.topic}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">Instructor: {lc.teacher}</p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                    {lc.status === 'upcoming' && (
                      <button
                        onClick={() => toggleLiveClassNotify(lc.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all ${
                          isNotified 
                            ? 'bg-amber-500/20 border-amber-500/40 text-amber-300' 
                            : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
                        }`}
                      >
                        {isNotified ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                        {isNotified ? 'Reminder Set' : 'Notify Me'}
                      </button>
                    )}

                    <button
                      onClick={() => lc.streamUrl && setActiveVideoUrl(lc.streamUrl)}
                      disabled={!lc.streamUrl}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 shadow disabled:opacity-50 ${
                        lc.status === 'live' ? 'bg-rose-600 hover:bg-rose-500' : 'bg-indigo-600 hover:bg-indigo-500'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      {lc.status === 'live' ? 'Join Live Class' : lc.status === 'recorded' ? 'Watch Recording' : 'Preview Stream'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 5. MODEL PAPERS & PYQ */}
      {viewType === 'pyq' && (
        <div className="space-y-4">
          <div className="flex gap-2">
            <select 
              value={pyqSubject} 
              onChange={e => setPyqSubject(e.target.value)}
              className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-white"
            >
              <option value="All">All Subjects</option>
              <option value="Physics">Physics</option>
              <option value="Chemistry">Chemistry</option>
              <option value="Mathematics">Mathematics</option>
              <option value="Biology">Biology</option>
            </select>
            <select 
              value={pyqYear} 
              onChange={e => setPyqYear(e.target.value)}
              className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-white"
            >
              <option value="All">All Years</option>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
            </select>
          </div>

          <div className="space-y-3">
            {pyqPapers.filter(p => (pyqSubject === 'All' || p.subject === pyqSubject) && (pyqYear === 'All' || p.year === pyqYear)).length === 0 ? (
              <div className="p-8 text-center bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
                No previous year or model papers uploaded yet.
              </div>
            ) : (
              pyqPapers
                .filter(p => (pyqSubject === 'All' || p.subject === pyqSubject) && (pyqYear === 'All' || p.year === pyqYear))
                .map(paper => {
                  const savedOffline = isSavedOffline(paper.id);
                  return (
                    <div key={paper.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-lg">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded-md">
                          {paper.subject} • Year {paper.year}
                        </span>
                        <button
                          onClick={() => saveForOffline({ id: paper.id, type: 'pyq', title: paper.title, subject: paper.subject })}
                          className={`p-1.5 rounded-lg border ${savedOffline ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400' : 'bg-slate-800 border-slate-700 text-slate-400'}`}
                          title={savedOffline ? 'Saved In-App' : 'Save In-App'}
                        >
                          {savedOffline ? <CheckCircle2 className="w-3.5 h-3.5" /> : <HardDriveDownload className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-white">{paper.title}</h4>
                        <p className="text-xs text-slate-400 mt-0.5">{paper.questions.length} Solved Questions • {paper.durationMinutes} mins • {paper.totalMarks} Marks</p>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
                        <button
                          onClick={() => openPYQInReader(paper)}
                          className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5"
                        >
                          <ScrollText className="w-3.5 h-3.5" /> Read Paper
                        </button>
                        <button
                          onClick={() => setSelectedQuiz({
                            id: paper.id,
                            title: paper.title,
                            subject: `${paper.subject} (${paper.year})`,
                            durationMinutes: paper.durationMinutes,
                            totalMarks: paper.totalMarks,
                            questions: paper.questions
                          })}
                          disabled={paper.questions.length === 0}
                          className="py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow"
                        >
                          <Play className="w-3.5 h-3.5" /> Practice Mode
                        </button>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      )}

      {/* 6. LEADERBOARD */}
      {viewType === 'leaderboard' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 text-xs font-bold">
            <button
              onClick={() => setLbTab('weekly')}
              className={`py-2 rounded-xl transition-all ${lbTab === 'weekly' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >
              Weekly Toppers
            </button>
            <button
              onClick={() => setLbTab('alltime')}
              className={`py-2 rounded-xl transition-all ${lbTab === 'alltime' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >
              All-Time Legends
            </button>
          </div>

          <div className="space-y-2.5">
            {rankedStudents.length === 0 ? (
              <div className="p-8 text-center bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
                No registered student scores yet. Complete mock tests to appear on the leaderboard!
              </div>
            ) : (
              rankedStudents.map((st, idx) => {
                const isMe = st.id === currentUser?.id;
                return (
                  <div 
                    key={st.id} 
                    className={`p-4 rounded-2xl border flex items-center justify-between shadow-md ${
                      isMe ? 'bg-indigo-950/60 border-indigo-500/60' : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl font-black text-sm flex items-center justify-center ${
                        idx === 0 ? 'bg-yellow-500 text-slate-950' :
                        idx === 1 ? 'bg-slate-300 text-slate-950' :
                        idx === 2 ? 'bg-amber-700 text-white' : 'bg-slate-800 text-slate-300'
                      }`}>
                        #{idx + 1}
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-white flex items-center gap-1.5">
                          {st.name} {isMe && <span className="text-[10px] bg-indigo-600 px-1.5 py-0.5 rounded text-white">You</span>}
                        </h4>
                        <p className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                          <span>{st.className}</span>
                          <span className="flex items-center gap-0.5 text-orange-400 font-semibold"><Flame className="w-3 h-3" /> {st.studyStreak}d</span>
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-base font-black text-amber-400 flex items-center gap-1 justify-end">
                        <Trophy className="w-4 h-4" /> {st.displayScore}
                      </span>
                      <span className="text-[10px] text-slate-400">XP Points</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 7. DOUBT CORNER / STUDENT COMMUNITY */}
      {viewType === 'doubts' && (
        <div className="space-y-4">
          <form onSubmit={handleSubmitDoubt} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-lg">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-xs text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                <MessagesSquare className="w-4 h-4" /> Post a Study Doubt
              </h4>
              <select
                value={doubtSubject}
                onChange={e => setDoubtSubject(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white"
              >
                <option value="Physics">Physics</option>
                <option value="Chemistry">Chemistry</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Biology">Biology</option>
              </select>
            </div>

            <textarea
              rows={2}
              required
              placeholder="Write your question or doubt here..."
              value={doubtText}
              onChange={e => setDoubtText(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-indigo-500"
            />

            {doubtImg && (
              <div className="relative w-fit">
                <img src={doubtImg} alt="Doubt preview" className="h-24 rounded-xl border border-slate-700 object-cover" />
                <button type="button" onClick={() => setDoubtImg('')} className="absolute -top-2 -right-2 p-1 rounded-full bg-rose-600 text-white"><X className="w-3 h-3" /></button>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <label className="cursor-pointer px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-sky-400" /> Attach Photo
                <input type="file" accept="image/*" onChange={handleDoubtImageUpload} className="hidden" />
              </label>
              <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow flex items-center gap-1.5">
                <Send className="w-3.5 h-3.5" /> Post Doubt
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {doubts.length === 0 ? (
              <div className="p-8 text-center bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
                No doubts posted yet. Ask the first question above!
              </div>
            ) : (
              doubts.map(d => (
                <div key={d.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-400">{d.subject}</span>
                      <span className="text-xs font-bold text-white">{d.userName}</span>
                    </div>
                    <span className="text-[10px] text-slate-500">{d.createdAt}</span>
                  </div>

                  <p className="text-sm text-slate-200 leading-relaxed">{d.questionText}</p>
                  {d.imageUrl && <img src={d.imageUrl} alt="Doubt attachment" loading="lazy" decoding="async" className="w-full max-h-56 object-cover rounded-xl border border-slate-800" />}

                  {/* Replies */}
                  {d.replies.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-slate-800">
                      {d.replies.map(r => (
                        <div key={r.id} className={`p-2.5 rounded-xl text-xs ${r.role === 'admin' ? 'bg-amber-950/40 border border-amber-700/40' : 'bg-slate-800/70'}`}>
                          <div className="flex items-center justify-between mb-1">
                            <span className={`font-bold ${r.role === 'admin' ? 'text-amber-400' : 'text-indigo-300'}`}>
                              {r.userName} {r.role === 'admin' && '• Teacher/Admin'}
                            </span>
                            <span className="text-[10px] text-slate-500">{r.createdAt}</span>
                          </div>
                          <p className="text-slate-200">{r.text}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => setReplyOpenId(replyOpenId === d.id ? null : d.id)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300"
                    >
                      Reply ({d.replies.length})
                    </button>
                    <button
                      onClick={() => askAIAboutDoubt(d.questionText)}
                      className="px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 text-xs font-bold flex items-center gap-1.5"
                    >
                      <Bot className="w-3.5 h-3.5" /> {t('askAI')}
                    </button>
                  </div>

                  {replyOpenId === d.id && (
                    <div className="flex gap-2 pt-2">
                      <input
                        type="text"
                        placeholder="Write your solution..."
                        value={replyInput}
                        onChange={e => setReplyInput(e.target.value)}
                        className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                      />
                      <button
                        onClick={() => {
                          if (!replyInput.trim()) return;
                          addDoubtReply(d.id, replyInput);
                          setReplyInput('');
                          setReplyOpenId(null);
                        }}
                        className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
                      >
                        Send
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 8. FLASHCARDS & FORMULA SHEET */}
      {viewType === 'flashcards' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 text-xs font-bold">
            <button
              onClick={() => setRevTab('flashcards')}
              className={`py-2 rounded-xl transition-all ${revTab === 'flashcards' ? 'bg-fuchsia-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >
              Flip Flashcards
            </button>
            <button
              onClick={() => setRevTab('formulas')}
              className={`py-2 rounded-xl transition-all ${revTab === 'formulas' ? 'bg-fuchsia-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >
              Formula & Dates Sheet
            </button>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {['All', 'Physics', 'Chemistry', 'Mathematics', 'Biology'].map(sub => (
              <button
                key={sub}
                onClick={() => setRevSubject(sub)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap ${revSubject === sub ? 'bg-indigo-600 text-white' : 'bg-slate-900 border border-slate-800 text-slate-400'}`}
              >
                {sub}
              </button>
            ))}
          </div>

          {revTab === 'flashcards' ? (
            <div className="space-y-3">
              {flashcards.filter(f => revSubject === 'All' || f.subject === revSubject).length === 0 ? (
                <div className="p-8 text-center bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
                  No flashcards uploaded yet.
                </div>
              ) : (
                flashcards
                  .filter(f => revSubject === 'All' || f.subject === revSubject)
                  .map(fc => {
                    const isFlipped = !!flippedIds[fc.id];
                    return (
                      <div
                        key={fc.id}
                        onClick={() => setFlippedIds({ ...flippedIds, [fc.id]: !isFlipped })}
                        className={`cursor-pointer rounded-2xl p-5 border transition-all shadow-lg min-h-[140px] flex flex-col justify-between ${
                          isFlipped 
                            ? 'bg-gradient-to-br from-indigo-950 to-slate-900 border-indigo-500/50' 
                            : 'bg-slate-900 border-slate-800 hover:border-fuchsia-500/50'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                          <span className="text-fuchsia-400">{fc.subject} • {fc.topic}</span>
                          <span className="text-slate-400 flex items-center gap-1"><RotateCw className="w-3 h-3" /> Tap to flip</span>
                        </div>
                        <div className="py-3 text-center">
                          <span className="text-[10px] uppercase text-slate-400 font-bold block mb-1">
                            {isFlipped ? 'Answer / Definition' : 'Question / Term'}
                          </span>
                          <p className={`text-sm font-bold ${isFlipped ? 'text-emerald-300' : 'text-white'}`}>
                            {isFlipped ? fc.back : fc.front}
                          </p>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {formulas.filter(fm => revSubject === 'All' || fm.subject === revSubject).length === 0 ? (
                <div className="p-8 text-center bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
                  No formula sheets uploaded yet.
                </div>
              ) : (
                formulas
                  .filter(fm => revSubject === 'All' || fm.subject === revSubject)
                  .map(fm => (
                    <div key={fm.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2 shadow-lg">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-400">{fm.subject}</span>
                      <h4 className="font-bold text-sm text-white">{fm.title}</h4>
                      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-sm font-bold text-amber-300 text-center">
                        {fm.formula}
                      </div>
                      <p className="text-xs text-slate-400">{fm.explanation}</p>
                    </div>
                  ))
              )}
            </div>
          )}
        </div>
      )}

      {/* 9. MY DOWNLOADS & SAVED BOOKMARKS */}
      {viewType === 'downloads' && (
        <div className="space-y-5">
          <div>
            <h4 className="font-bold text-xs uppercase tracking-wider text-emerald-400 mb-2.5 flex items-center gap-1.5">
              <HardDriveDownload className="w-4 h-4" /> In-App Saved Materials ({currentUser?.offlineDownloads.length || 0})
            </h4>
            <div className="space-y-2.5">
              {!currentUser?.offlineDownloads.length ? (
                <div className="p-6 text-center bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
                  No in-app saved items yet. Tap "Save In-App" on any Note, Book, or PYQ!
                </div>
              ) : (
                currentUser.offlineDownloads.map(item => (
                  <div key={item.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-emerald-400">{item.type} • {item.subject}</span>
                      <h5 className="font-bold text-xs text-white line-clamp-1">{item.title}</h5>
                      <p className="text-[10px] text-slate-500">Saved on {item.savedAt}</p>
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
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
                      >
                        Open
                      </button>
                      <button
                        onClick={() => removeOfflineDownload(item.id)}
                        className="p-1.5 rounded-lg bg-rose-600/20 text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <h4 className="font-bold text-xs uppercase tracking-wider text-amber-400 mb-2.5 flex items-center gap-1.5">
              <Bookmark className="w-4 h-4" /> Saved Bookmarks ({currentUser?.bookmarks.length || 0})
            </h4>
            <div className="space-y-2.5">
              {!currentUser?.bookmarks.length ? (
                <div className="p-6 text-center bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
                  No bookmarks yet. Tap the bookmark icon on books, notes, or questions.
                </div>
              ) : (
                currentUser.bookmarks.map(bm => (
                  <div key={bm.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-amber-400">{bm.type} • {bm.subtitle}</span>
                      <h5 className="font-bold text-xs text-white line-clamp-1">{bm.title}</h5>
                    </div>
                    <button
                      onClick={() => toggleBookmark({ id: bm.id, type: bm.type, title: bm.title, subtitle: bm.subtitle })}
                      className="p-1.5 rounded-lg bg-slate-800 text-amber-400"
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

      {/* 10. COURSES & VIDEO LECTURES */}
      {(viewType === 'courses' || viewType === 'videos') && (
        <div className="space-y-4">
          {courses.length === 0 ? (
            <div className="p-8 text-center bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
              No video lectures or courses uploaded yet.
            </div>
          ) : (
            courses.map(course => {
              const isEnrolled = currentUser?.enrolledCourses.includes(course.id);
              const isPending = !isEnrolled && hasPendingPayment(course.id, 'course');
              return (
                <div key={course.id} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                  <div className="relative h-40 bg-slate-800 flex items-center justify-center">
                    {course.thumbnailUrl ? (
                      <img src={course.thumbnailUrl} alt={course.title} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    ) : (
                      <Video className="w-10 h-10 text-violet-400" />
                    )}
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <button 
                        onClick={() => {
                          if (!isEnrolled) {
                            if (!isPending) {
                              openCheckout({
                                id: course.id,
                                type: 'course',
                                title: course.title,
                                subtitle: `${course.category} • ${course.chaptersCount} Lessons`,
                                coverUrl: course.thumbnailUrl,
                                price: course.price,
                              });
                            }
                            return;
                          }
                          if (course.videoUrl) setActiveVideoUrl(course.videoUrl);
                        }}
                        className="w-12 h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
                      >
                        {isEnrolled ? <Play className="w-5 h-5 fill-white ml-0.5" /> : <Lock className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>
                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-400 px-2 py-0.5 rounded-md">
                        {course.category} • {course.chaptersCount} Lessons
                      </span>
                      <span className="text-sm font-black text-white">₹{course.price}</span>
                    </div>
                    <h4 className="font-bold text-sm text-white">{course.title}</h4>
                    <p className="text-xs text-slate-400 line-clamp-2">{course.description}</p>
                    
                    <div className="pt-2 flex justify-end">
                      {isEnrolled ? (
                        <button 
                          onClick={() => course.videoUrl && setActiveVideoUrl(course.videoUrl)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-4 h-4" /> Watch Course
                        </button>
                      ) : isPending ? (
                        <span className="px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" /> Pending Verification
                        </span>
                      ) : (
                        <button 
                          onClick={() => openCheckout({
                            id: course.id,
                            type: 'course',
                            title: course.title,
                            subtitle: `${course.category} • ${course.chaptersCount} Lessons`,
                            coverUrl: course.thumbnailUrl,
                            price: course.price,
                          })}
                          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow flex items-center gap-1.5"
                        >
                          <Lock className="w-3.5 h-3.5" /> Enroll Now
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 11. QUESTION BANK */}
      {viewType === 'qbank' && (
        <div className="space-y-3">
          {questionBank.length === 0 ? (
            <div className="p-8 text-center bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
              No question bank items uploaded yet.
            </div>
          ) : (
            questionBank.map(item => {
              const bookmarked = isBookmarked(item.id);
              return (
                <div key={item.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2 shadow-lg">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-violet-400">{item.subject} • {item.classLevel} ({item.year})</span>
                    <button
                      onClick={() => toggleBookmark({ id: item.id, type: 'question', title: item.question, subtitle: item.subject })}
                      className={`p-1.5 rounded-lg ${bookmarked ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-400'}`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${bookmarked ? 'fill-amber-400' : ''}`} />
                    </button>
                  </div>
                  <h4 className="font-bold text-sm text-white">{item.question}</h4>
                  <div className="p-3 rounded-xl bg-slate-800/80 text-xs text-slate-300 border border-slate-700/60 leading-relaxed">
                    <strong>Answer:</strong> {item.answer}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 12. ANNOUNCEMENTS */}
      {viewType === 'updates' && (
        <div className="space-y-3">
          {announcements.length === 0 ? (
            <div className="p-8 text-center bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
              No announcements or exam notices published yet.
            </div>
          ) : (
            announcements.map(ann => (
              <div key={ann.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1.5 shadow-lg">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-indigo-400">{ann.title}</h4>
                  <span className="text-[10px] text-slate-500">{ann.date}</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{ann.content}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* 13. SUPPORT */}
      {viewType === 'support' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 text-center space-y-4 shadow-lg">
          <div className="w-14 h-14 rounded-2xl bg-teal-500/20 text-teal-400 flex items-center justify-center mx-auto">
            <Headphones className="w-7 h-7" />
          </div>
          <div>
            <h4 className="font-bold text-base text-amber-100">Class 12 Board Excellence — Support Desk</h4>
            <p className="text-xs text-slate-400 mt-1">We are here to help you succeed in your Class 12 Board exams.</p>
          </div>
          <div className="space-y-2 pt-2">
            <a href="https://wa.me/919876543210" target="_blank" rel="noreferrer" className="block w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow">
              Chat on WhatsApp (+91 98765 43210)
            </a>
            <a href="mailto:support@boardexcellence.in" className="block w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow">
              Email Support (support@boardexcellence.in)
            </a>
          </div>
        </div>
      )}

      {/* 14. SEARCH RESULTS */}
      {viewType === 'search' && (
        <div className="space-y-3">
          {notes.filter(n => n.title.toLowerCase().includes(queryParam.toLowerCase()) || n.subject.toLowerCase().includes(queryParam.toLowerCase())).length === 0 &&
           books.filter(b => b.title.toLowerCase().includes(queryParam.toLowerCase()) || b.subject.toLowerCase().includes(queryParam.toLowerCase())).length === 0 &&
           questionBank.filter(q => q.question.toLowerCase().includes(queryParam.toLowerCase()) || q.subject.toLowerCase().includes(queryParam.toLowerCase())).length === 0 ? (
            <div className="p-8 text-center bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
              No matching notes, books, or questions found for "{queryParam}".
            </div>
          ) : (
            <>
              {notes.filter(n => n.title.toLowerCase().includes(queryParam.toLowerCase()) || n.subject.toLowerCase().includes(queryParam.toLowerCase())).map(n => {
                const isUnlocked = n.category === 'free' || currentUser?.purchasedNotes.includes(n.id);
                const isPending = !isUnlocked && hasPendingPayment(n.id, 'note');
                return (
                  <div key={n.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold text-sky-400 uppercase">Note • {n.subject}</span>
                      <h5 className="font-bold text-xs text-white truncate">{n.title}</h5>
                    </div>
                    {isUnlocked ? (
                      <button onClick={() => openNoteInReader(n)} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold shrink-0">Open</button>
                    ) : isPending ? (
                      <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 text-[11px] font-bold shrink-0">Pending Verification</span>
                    ) : (
                      <button
                        onClick={() => openCheckout({ id: n.id, type: 'note', title: n.title, subtitle: n.subject, coverUrl: n.thumbnailUrl, price: n.price || 49 })}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold shrink-0"
                      >
                        Buy ₹{n.price || 49}
                      </button>
                    )}
                  </div>
                );
              })}
              {books.filter(b => b.title.toLowerCase().includes(queryParam.toLowerCase()) || b.subject.toLowerCase().includes(queryParam.toLowerCase())).map(b => {
                const isUnlocked = b.priceType === 'free' || currentUser?.purchasedBooks.includes(b.id);
                const isPending = !isUnlocked && hasPendingPayment(b.id, 'book');
                return (
                  <div key={b.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold text-amber-400 uppercase">Book • {b.subject}</span>
                      <h5 className="font-bold text-xs text-white truncate">{b.title}</h5>
                    </div>
                    {isUnlocked ? (
                      <button onClick={() => openBookInReader(b)} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold shrink-0">Open</button>
                    ) : isPending ? (
                      <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 text-[11px] font-bold shrink-0">Pending Verification</span>
                    ) : (
                      <button
                        onClick={() => openCheckout({ id: b.id, type: 'book', title: b.title, subtitle: b.subject, coverUrl: b.coverUrl, price: b.price || 99 })}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold shrink-0"
                      >
                        Buy ₹{b.price || 99}
                      </button>
                    )}
                  </div>
                );
              })}
              {questionBank.filter(q => q.question.toLowerCase().includes(queryParam.toLowerCase()) || q.subject.toLowerCase().includes(queryParam.toLowerCase())).map(q => (
                <div key={q.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-1">
                  <span className="text-[10px] font-bold text-violet-400 uppercase">Q&A • {q.subject}</span>
                  <h5 className="font-bold text-xs text-white">{q.question}</h5>
                  <p className="text-xs text-slate-400">{q.answer}</p>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {/* EMBEDDED VIDEO PLAYER MODAL */}
      {activeVideoUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
              <h4 className="font-bold text-sm text-white">Class 12 Board Excellence Video Player</h4>
              <button onClick={() => setActiveVideoUrl(null)} className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative aspect-video bg-black">
              <InlineWatermark />
              <iframe
                src={activeVideoUrl}
                title="Class 12 Board Excellence Lecture Video"
                className="w-full h-full relative z-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}

      <AdUnit variant="infeed" />

    </div>
    </StudyPrivacyWrapper>
  );
};
