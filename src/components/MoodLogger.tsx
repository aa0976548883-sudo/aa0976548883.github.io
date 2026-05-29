import React, { useState } from 'react';
import { MoodLog } from '../types';
import { Leaf, Plus, Sparkles, Smile } from 'lucide-react';

interface MoodLoggerProps {
  logs: MoodLog[];
  onAddLog: (log: MoodLog) => void;
}

export default function MoodLogger({ logs, onAddLog }: MoodLoggerProps) {
  const [selectedEmoji, setSelectedEmoji] = useState<'😊' | '😌' | '😐' | '🥺' | '😫'>('😌');
  const [stress, setStress] = useState<number>(3);
  const [note, setNote] = useState('');

  // Map emoji choice to cozy labels
  const emojiDetails = {
    '😊': '喜悅舒緩',
    '😌': '安詳平靜',
    '😐': '清透淡然',
    '🥺': '迷失疲憊',
    '😫': '焦慮高壓'
  };

  // Convert stress level index to weather descriptions
  const getStressDescription = (val: number) => {
    if (val <= 2) return '微風徐徐 (身心清透無負擔) 🍃';
    if (val <= 5) return '小起微波 (有些許雜念與牽掛) 🌊';
    if (val <= 8) return '落葉飄零 (事務交織、略感沉重) 🍂';
    return '暴風侵襲 (思緒紊亂、強烈焦慮) ⛈️';
  };

  const handleLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newLog: MoodLog = {
      id: 'mood_' + Date.now(),
      emoji: selectedEmoji,
      label: emojiDetails[selectedEmoji],
      stressLevel: stress,
      note: note.trim() || '默默與庇護所待在一起。',
      timestamp: new Date().toISOString(),
    };
    onAddLog(newLog);
    setNote('');
  };

  // Get color representing mood logs for the timeline
  const getFlowerColor = (emoji: string) => {
    switch (emoji) {
      case '😊': return 'bg-emerald-500 border-emerald-305 text-emerald-950';
      case '😌': return 'bg-teal-500 border-teal-300 text-teal-950';
      case '😐': return 'bg-sky-400 border-sky-305 text-sky-950';
      case '🥺': return 'bg-amber-405 border-amber-305 text-amber-950';
      case '😫': return 'bg-rose-500 border-rose-300 text-rose-950';
      default: return 'bg-stone-500 border-stone-300 text-stone-100';
    }
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between h-full">
      {/* Title */}
      <div className="border-b border-stone-100 pb-3 mb-4 select-none text-left">
        <h3 className="text-sm font-bold text-stone-850 flex items-center gap-2">
          <Smile className="w-4 h-4 text-emerald-700" />
          心情灌溉觀測站 (Mood Flora)
        </h3>
        <p className="text-[10px] text-stone-400 mt-1 leading-normal">
          將你此時的心境碎屑，化作生態缸的泥土養分與一株新芽。
        </p>
      </div>

      {/* Creation form */}
      <form onSubmit={handleLogSubmit} className="space-y-4">
        {/* Emoji Selector Grid */}
        <div>
          <label className="text-[9.5px] font-mono font-bold text-stone-400 uppercase block mb-2 tracking-widest text-left select-none">
            選擇一款心境種子 (Seed Choice)
          </label>
          <div className="grid grid-cols-5 gap-1.5 select-none font-sans">
            {(Object.keys(emojiDetails) as Array<'😊' | '😌' | '😐' | '🥺' | '😫'>).map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setSelectedEmoji(em)}
                className={`py-2 rounded-xl border flex flex-col items-center gap-1 transition-all cursor-pointer ${
                  selectedEmoji === em
                    ? 'bg-emerald-50 border-emerald-555 text-emerald-900 font-bold scale-102 shadow-sm'
                    : 'bg-stone-50 border-stone-200/85 hover:bg-stone-105 hover:border-stone-250 text-stone-400'
                }`}
              >
                <span className="text-xl">{em}</span>
                <span className="text-[9px] font-semibold tracking-tight">
                  {emojiDetails[em].substring(0, 2)}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Stress Level Slider */}
        <div className="font-sans text-left">
          <div className="flex justify-between items-center mb-1 select-none">
            <label className="text-[9.5px] font-mono font-bold text-stone-400 uppercase tracking-widest">
              當前緊繃指數 (Stress Index)
            </label>
            <span className="text-[10px] font-bold font-mono text-emerald-805 bg-stone-50 border border-stone-200 px-2 rounded-full py-0.5">
              Lv. {stress} / 10
            </span>
          </div>
          <input
            type="range"
            min="1"
            max="10"
            value={stress}
            onChange={(e) => setStress(parseInt(e.target.value))}
            className="w-full accent-emerald-700 h-1 bg-stone-200 rounded appearance-none cursor-pointer mb-2"
          />
          <span className="text-[10.5px] text-stone-500 block italic leading-none pl-0.5 transition-all select-none">
            {getStressDescription(stress)}
          </span>
        </div>

        {/* Note log */}
        <div className="font-sans text-left">
          <label className="text-[9.5px] font-mono font-bold text-stone-400 block mb-1 select-none">
            寫下思緒碎屑（將被大自然慢慢吸收化解）：
          </label>
          <input
            type="text"
            placeholder="例如：稍微被期末考壓得有些喘不過氣..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full bg-stone-50 border border-stone-200 text-stone-800 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-stone-400"
          />
        </div>

        <button
          type="submit"
          className="w-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs py-2.5 rounded-xl font-bold shadow-sm flex items-center justify-center gap-1.5 cursor-pointer transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          播種心情之苗
        </button>
      </form>

      {/* Sprouted Leaf timeline */}
      <div className="mt-4 pt-3.5 border-t border-stone-105 font-sans text-left">
        <label className="text-[9.5px] font-mono font-bold text-stone-400 uppercase tracking-widest block mb-2.5 select-none">
          歷史心情植栽花圃 (Sprouted Garden Bed)
        </label>
        
        {logs.length === 0 ? (
          <div className="text-center py-6 border border-dashed border-stone-200 rounded-2xl select-none">
            <span className="text-[10px] text-stone-405 block font-mono">SOIL IS EMPTY</span>
            <span className="text-xs text-stone-355 italic">泥土乾淨，等待你撥撒心情新芽。</span>
          </div>
        ) : (
          <div className="flex items-center gap-3.5 overflow-x-auto py-2 px-1 max-w-full">
            {logs.slice(-7).map((log) => {
              const cl = getFlowerColor(log.emoji);
              return (
                <div key={log.id} className="flex flex-col items-center flex-shrink-0 relative group">
                  
                  {/* Stem and Leaf Graphic representation */}
                  <div className="w-8 h-8 rounded-full border border-stone-200/80 flex items-center justify-center text-lg shadow-sm transition-transform group-hover:scale-115 cursor-help bg-stone-50 position-relative">
                    {log.emoji}
                    {/* Flower stem node */}
                    <div className="absolute top-[28px] w-[2px] h-[10px] bg-emerald-800"></div>
                  </div>

                  {/* Leaf petal */}
                  <div className={`w-3 h-1.5 rounded-full mt-4 ${cl}`}></div>
                  
                  {/* Hover detail tooltips */}
                  <div className="absolute top-12 scale-0 group-hover:scale-100 bg-stone-900 text-white text-[9px] p-2 rounded-xl z-50 min-w-[120px] shadow text-center font-sans transition-transform origin-top duration-150 leading-normal">
                    <p className="font-bold text-emerald-355">{log.label}</p>
                    <p className="text-[8px] text-stone-300 mt-1 truncate max-w-full">{log.note}</p>
                    <p className="text-[8px] text-stone-400 mt-0.5">緊繃度: {log.stressLevel}/10</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
