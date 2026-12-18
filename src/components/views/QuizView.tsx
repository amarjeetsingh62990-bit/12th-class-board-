import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Award, Clock, ArrowLeft, CheckCircle2, XCircle, MinusCircle, Target, BarChart3 } from 'lucide-react';
import { StudyPrivacyWrapper } from '../PrivacyShield';

export const QuizView: React.FC = () => {
  const { selectedQuiz, setSelectedQuiz, submitQuizAttempt, setActiveView } = useApp();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [analytics, setAnalytics] = useState({
    score: 0,
    accuracy: 0,
    timeTakenSeconds: 0,
    correctCount: 0,
    wrongCount: 0,
    skippedCount: 0,
  });
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    if (selectedQuiz) {
      try {
        const savedAns = sessionStorage.getItem(`c12be_v2_quiz_ans_${selectedQuiz.id}`);
        const savedIdx = Number(sessionStorage.getItem(`c12be_v2_quiz_idx_${selectedQuiz.id}`));
        setSelectedAnswers(savedAns ? JSON.parse(savedAns) : {});
        setCurrentIndex(Number.isFinite(savedIdx) && savedIdx >= 0 ? savedIdx : 0);
      } catch {
        setCurrentIndex(0);
        setSelectedAnswers({});
      }
      setSubmitted(false);
      setTimeLeft(selectedQuiz.durationMinutes * 60);
    }
  }, [selectedQuiz]);

  useEffect(() => {
    if (!selectedQuiz || submitted) return;
    try {
      sessionStorage.setItem(`c12be_v2_quiz_ans_${selectedQuiz.id}`, JSON.stringify(selectedAnswers));
      sessionStorage.setItem(`c12be_v2_quiz_idx_${selectedQuiz.id}`, String(currentIndex));
    } catch {
      // ignore
    }
  }, [selectedQuiz, selectedAnswers, currentIndex, submitted]);

  useEffect(() => {
    if (!selectedQuiz || submitted) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitQuiz();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [selectedQuiz, submitted]);

  if (!selectedQuiz) return null;

  const currentQ = selectedQuiz.questions[currentIndex];

  const handleSelectOption = (optionIdx: number) => {
    if (submitted) return;
    setSelectedAnswers({ ...selectedAnswers, [currentQ.id]: optionIdx });
  };

  const handleSubmitQuiz = () => {
    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;

    selectedQuiz.questions.forEach(q => {
      const ans = selectedAnswers[q.id];
      if (ans === undefined) {
        skippedCount += 1;
      } else if (ans === q.correctAnswer) {
        correctCount += 1;
      } else {
        wrongCount += 1;
      }
    });

    const totalQs = Math.max(1, selectedQuiz.questions.length);
    const finalScore = Math.round((correctCount / totalQs) * selectedQuiz.totalMarks);
    const attempted = correctCount + wrongCount;
    const accuracy = attempted > 0 ? Math.round((correctCount / attempted) * 100) : 0;
    const timeTakenSeconds = Math.max(1, selectedQuiz.durationMinutes * 60 - timeLeft);

    setAnalytics({
      score: finalScore,
      accuracy,
      timeTakenSeconds,
      correctCount,
      wrongCount,
      skippedCount
    });
    setSubmitted(true);

    submitQuizAttempt({
      quizId: selectedQuiz.id,
      quizTitle: selectedQuiz.title,
      score: finalScore,
      totalMarks: selectedQuiz.totalMarks,
      accuracy,
      timeTakenSeconds,
      correctCount,
      wrongCount,
      skippedCount,
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      answers: selectedAnswers
    });
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remSecs = secs % 60;
    return `${mins}:${remSecs < 10 ? '0' : ''}${remSecs}`;
  };

  return (
    <StudyPrivacyWrapper blurOnFocusLoss showWatermark className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-slate-100 animate-fade-in overflow-y-auto">
      
      {/* Top Navbar */}
      <div className="sticky top-0 z-10 bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setSelectedQuiz(null)}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h3 className="font-bold text-sm line-clamp-1">{selectedQuiz.title}</h3>
            <p className="text-[11px] text-slate-400">{selectedQuiz.subject}</p>
          </div>
        </div>

        {!submitted && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-400 font-mono text-xs font-bold border border-amber-500/30">
            <Clock className="w-4 h-4" /> {formatTime(timeLeft)}
          </div>
        )}
      </div>

      <div className="max-w-xl mx-auto w-full p-4 flex-1 flex flex-col justify-between my-auto">
        
        {!submitted ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between text-xs text-slate-400 font-semibold">
              <span>Question {currentIndex + 1} of {selectedQuiz.questions.length}</span>
              <span>Marks: {selectedQuiz.totalMarks}</span>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <h4 className="text-base font-bold text-white leading-relaxed">{currentQ.question}</h4>

              <div className="space-y-2.5 pt-2">
                {currentQ.options.map((opt, optIdx) => {
                  const isSelected = selectedAnswers[currentQ.id] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      onClick={() => handleSelectOption(optIdx)}
                      className={`w-full text-left p-3.5 rounded-xl border text-sm font-medium transition-all flex items-center gap-3 ${
                        isSelected 
                          ? 'bg-indigo-600/20 border-indigo-500 text-white shadow' 
                          : 'bg-slate-800/60 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold ${isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-400'}`}>
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                className="px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 disabled:opacity-50 text-xs font-semibold"
              >
                Previous
              </button>

              {currentIndex < selectedQuiz.questions.length - 1 ? (
                <button
                  onClick={() => setCurrentIndex(prev => prev + 1)}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow"
                >
                  Next Question
                </button>
              ) : (
                <button
                  onClick={handleSubmitQuiz}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-lg"
                >
                  Submit Final Test
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xl my-2">
            <div className="text-center space-y-1">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto mb-2">
                <BarChart3 className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-black text-white">Result & Performance Analytics</h3>
              <p className="text-xs text-slate-400">{selectedQuiz.title} • {selectedQuiz.subject}</p>
            </div>

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 text-center">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Total Score</span>
                <h4 className="text-xl font-black text-emerald-400 mt-1">{analytics.score}/{selectedQuiz.totalMarks}</h4>
              </div>
              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 text-center">
                <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center justify-center gap-1"><Target className="w-3 h-3" /> Accuracy</span>
                <h4 className="text-xl font-black text-indigo-400 mt-1">{analytics.accuracy}%</h4>
              </div>
              <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 text-center">
                <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center justify-center gap-1"><Clock className="w-3 h-3" /> Time</span>
                <h4 className="text-xl font-black text-amber-400 mt-1">{formatTime(analytics.timeTakenSeconds)}</h4>
              </div>
            </div>

            {/* Correct / Wrong / Skipped Breakdown */}
            <div className="grid grid-cols-3 gap-2 text-xs font-bold">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> {analytics.correctCount} Correct
              </div>
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center gap-1.5">
                <XCircle className="w-4 h-4" /> {analytics.wrongCount} Wrong
              </div>
              <div className="p-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center gap-1.5">
                <MinusCircle className="w-4 h-4" /> {analytics.skippedCount} Skipped
              </div>
            </div>

            {/* Solution Review */}
            <div className="space-y-3 text-left">
              <h5 className="font-bold text-xs text-slate-300 uppercase tracking-wider">Topic-wise Solution Review</h5>
              {selectedQuiz.questions.map((q, idx) => {
                const userAns = selectedAnswers[q.id];
                const isCorrect = userAns === q.correctAnswer;
                const isSkipped = userAns === undefined;
                return (
                  <div key={q.id} className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5">
                    <div className="flex items-start justify-between gap-2 text-xs font-semibold">
                      <span className="text-white">Q{idx+1}. {q.question}</span>
                      {isSkipped ? (
                        <MinusCircle className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                      )}
                    </div>
                    {!isSkipped && !isCorrect && (
                      <p className="text-[11px] text-rose-400">Your Answer: {q.options[userAns]}</p>
                    )}
                    <p className="text-[11px] text-slate-300">
                      Correct Answer: <strong className="text-emerald-400">{q.options[q.correctAnswer]}</strong>
                    </p>
                    {q.explanation && (
                      <div className="p-2 rounded-lg bg-indigo-950/50 border border-indigo-900/50 text-[11px] text-indigo-200">
                        <strong>Why it's right:</strong> {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex gap-2">
              <button 
                onClick={() => { setSelectedQuiz(null); setActiveView('leaderboard'); }}
                className="flex-1 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow flex items-center justify-center gap-1.5"
              >
                <Award className="w-4 h-4" /> View Leaderboard
              </button>
              <button 
                onClick={() => setSelectedQuiz(null)}
                className="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow"
              >
                Done
              </button>
            </div>
          </div>
        )}

      </div>

    </StudyPrivacyWrapper>
  );
};
