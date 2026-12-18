import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { X, Play, Pause, RotateCcw, Timer, Sparkles } from 'lucide-react';

export const StudyTimerModal: React.FC = () => {
  const { studyTimerOpen, setStudyTimerOpen, showToast } = useApp();
  const [presetMinutes, setPresetMinutes] = useState<25 | 45 | 60>(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsRunning(false);
          showToast('Focus session completed! Take a 5-minute break.', 'success');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  if (!studyTimerOpen) return null;

  const handleSelectPreset = (mins: 25 | 45 | 60) => {
    setIsRunning(false);
    setPresetMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(presetMinutes * 60);
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const totalSecs = presetMinutes * 60;
  const progressPct = Math.round(((totalSecs - secondsLeft) / totalSecs) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 text-slate-100 shadow-2xl space-y-6 relative">
        <button 
          onClick={() => setStudyTimerOpen(false)}
          className="absolute top-4 right-4 p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-400 text-xs font-bold mb-2">
            <Timer className="w-3.5 h-3.5" /> Pomodoro Study Focus
          </div>
          <h3 className="text-lg font-extrabold text-white">Deep Focus Session</h3>
          <p className="text-xs text-slate-400 mt-0.5">Stay distraction-free until the timer finishes</p>
        </div>

        {/* Presets */}
        <div className="grid grid-cols-3 gap-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
          {([25, 45, 60] as const).map(m => (
            <button
              key={m}
              onClick={() => handleSelectPreset(m)}
              className={`py-2 rounded-xl text-xs font-bold transition-all ${presetMinutes === m ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >
              {m} min
            </button>
          ))}
        </div>

        {/* Circular / Big Timer Display */}
        <div className="relative flex flex-col items-center justify-center py-6 bg-slate-950/70 rounded-3xl border border-slate-800">
          <span className="text-5xl font-black font-mono tracking-tight text-white">
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </span>
          <span className="text-[11px] text-indigo-400 font-semibold mt-2 flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> {isRunning ? 'Focus mode active...' : 'Ready to focus'}
          </span>

          {/* Progress Bar */}
          <div className="w-4/5 h-2 bg-slate-800 rounded-full overflow-hidden mt-4">
            <div 
              className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsRunning(!isRunning)}
            className={`flex-1 py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-all ${
              isRunning 
                ? 'bg-amber-600 hover:bg-amber-500 text-white' 
                : 'bg-indigo-600 hover:bg-indigo-500 text-white'
            }`}
          >
            {isRunning ? <><Pause className="w-4 h-4" /> Pause</> : <><Play className="w-4 h-4" /> Start Focus</>}
          </button>

          <button
            onClick={handleReset}
            className="p-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all"
            title="Reset Timer"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
