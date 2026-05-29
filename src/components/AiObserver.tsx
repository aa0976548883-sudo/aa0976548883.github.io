import React, { useState, useEffect } from 'react';
import { AiSuggestion, MoodLog, Task } from '../types';
import { Sparkles, Eye, Wind, RefreshCw, Moon, Loader2 } from 'lucide-react';

interface AiObserverProps {
  moodLogs: MoodLog[];
  tasks: Task[];
  focusSeconds: number;
  stability: number;
  onEnterRestMode: (rest: boolean) => void;
  isRestMode: boolean;
  onReduceStressGlobally: () => void;
}

export default function AiObserver({
  moodLogs,
  tasks,
  focusSeconds,
  stability,
  onEnterRestMode,
  isRestMode,
  onReduceStressGlobally,
}: AiObserverProps) {
  // AI Suggestions reports
  const [aiReport, setAiReport] = useState<AiSuggestion | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Guided Breathing States
  const [isBreathingState, setIsBreathingState] = useState(false);
  const [breathCycle, setBreathCycle] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [breathSeconds, setBreathSeconds] = useState(4);
  const [completedBreaths, setCompletedBreaths] = useState(0);

  // Default initial prediction before scanning
  const defaultReport: AiSuggestion = {
    analysis: '庇護所的迷霧稍微有些擴散，生命氣息維持安靜。陪伴你的小守宮正舒適地扭動睡姿。當前數據顯示你的整體壓力適中。建議在感到稍微疲累時，點選上面的「觀察探針」來獲取最新生態系心靈比喻。',
    humidityTip: '水分稍微有些蒸發，林地有微風拂過。',
    stabilityTip: '守宮在陰涼處小憩，環境相對平穩。',
    prediction: '即將迎來稍微忙碌的高壓期，請預先拆解你的大工作，或者點選「休息呼吸模式」。',
    recommendation: 'normal',
    suggestedSteps: ['開啟呼吸調息，感受 1 分鐘呼與吸的和諧', '適時添加微型任務來緩解工作焦慮']
  };

  const handleFetchObservation = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/gemini/observe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moodLogs: moodLogs.slice(-5),
          tasks: tasks.map(t => ({ title: t.title, completed: t.completed, priority: t.priority })),
          focusSeconds,
          stability,
          theme: 'forest'
        }),
      });
      const data = await response.json();
      if (data.analysis) {
        setAiReport(data);
      } else {
        setAiReport(defaultReport);
      }
    } catch (err) {
      console.error('Observation failed', err);
      setAiReport(defaultReport);
    } finally {
      setIsLoading(false);
    }
  };

  const activeReport = aiReport || defaultReport;

  // Guided Breathing Logic
  useEffect(() => {
    let breathInterval: any = null;
    if (isBreathingState) {
      breathInterval = setInterval(() => {
        setBreathSeconds((prev) => {
          if (prev <= 1) {
            setBreathCycle((cur) => {
              if (cur === 'inhale') {
                return 'hold';
              } else if (cur === 'hold') {
                return 'exhale';
              } else {
                setCompletedBreaths((b) => b + 1);
                onReduceStressGlobally();
                return 'inhale';
              }
            });
            return 4; // 4s cycle
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      setBreathSeconds(4);
      setBreathCycle('inhale');
    }

    return () => clearInterval(breathInterval);
  }, [isBreathingState, completedBreaths]);

  return (
    <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between h-full space-y-4">
      
      {/* Visual Header */}
      <div className="flex items-center justify-between border-b border-stone-105 pb-3 select-none text-left">
        <div className="flex flex-col">
          <span className="text-[9px] font-mono font-bold text-stone-400 uppercase tracking-widest">WORLD GUARDIAN</span>
          <h3 className="text-sm font-bold text-stone-850 flex items-center gap-2 mt-0.5">
            <Eye className="w-4 h-4 text-emerald-700 font-bold" />
            AI 的生態觀測之眼 (Observer)
          </h3>
        </div>
        <button
          onClick={handleFetchObservation}
          disabled={isLoading}
          className="bg-emerald-50 hover:bg-emerald-100 text-emerald-805 rounded-xl px-2.5 py-1 border border-emerald-200 text-[10.5px] font-semibold flex items-center gap-1.5 transition cursor-pointer"
        >
          {isLoading ? (
            <Loader2 className="w-3 h-3 animate-spin text-emerald-700" />
          ) : (
            <RefreshCw className="w-3 h-3" />
          )}
          觀察探針 Scanner
        </button>
      </div>

      {/* AI Ecological Report Display */}
      <div className="bg-stone-50 border border-stone-200/80 p-4 rounded-xl space-y-3.5 leading-relaxed text-xs text-left">
        <div className="flex items-start gap-2.5 select-none">
          <Sparkles className="w-3.5 h-3.5 text-emerald-700 mt-0.5 animate-pulse flex-shrink-0" />
          <p className="text-xs text-stone-700 italic font-medium leading-relaxed">
            「 {activeReport.analysis} 」
          </p>
        </div>

        {/* Climate parameters based on AI responses */}
        <div className="grid grid-cols-2 gap-2 pt-2.5 text-[11px] text-stone-500 border-t border-stone-100 select-none">
          <div className="flex flex-col">
            <span className="font-bold text-stone-700">💧 濕度比喻探針:</span>
            <span className="text-[10px] text-stone-400 mt-0.5 leading-snug">{activeReport.humidityTip}</span>
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-emerald-800">🌱 生物安定指數:</span>
            <span className="text-[10px] text-stone-400 mt-0.5 leading-snug">{activeReport.stabilityTip}</span>
          </div>
        </div>

        {/* Prediction advice */}
        <div className="text-[11px] bg-white p-2.5 rounded-lg border border-stone-150 select-none">
          <span className="font-bold text-amber-600 block mb-0.5 font-mono text-[9px] uppercase tracking-wider">⚠️ 壓力波段预测:</span>
          <span className="text-stone-605 leading-relaxed block font-medium">{activeReport.prediction}</span>
        </div>

        {/* Action recommendations step checkboxes */}
        <div className="space-y-1 pt-1 select-none">
          <span className="text-[9px] font-mono font-bold text-stone-400 uppercase tracking-widest block">柔性減壓行動：</span>
          {activeReport.suggestedSteps.map((step, idx) => (
            <div key={idx} className="flex gap-1.5 text-[11px] text-stone-600 italic font-medium pl-0.5">
              <span className="text-emerald-700 font-bold">•</span>
              <span>{step}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Mode selectors and Breathing box */}
      <div className="pt-4 border-t border-stone-105 flex flex-col space-y-4">
        
        {/* Toggle rest mode */}
        <div className="flex items-center justify-between bg-stone-50 p-3 rounded-xl border border-stone-200 select-none text-left">
          <div className="flex flex-col">
            <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
              <Moon className="w-3.5 h-3.5 text-emerald-700" />
              休息與充能模式 (Rest Mode)
            </span>
            <p className="text-[9.5px] text-stone-450 mt-0.5 pr-2 leading-snug">慢化溫度衰褪與水氣耗竭，進入安心守宮睡眠休養。</p>
          </div>
          <button
            onClick={() => onEnterRestMode(!isRestMode)}
            className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-all outline-none cursor-pointer ${
              isRestMode ? 'bg-[#3F6253] justify-end' : 'bg-stone-300 justify-start'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-white shadow-md transition-all"></span>
          </button>
        </div>

        {/* Deep Breathing Exercise Box */}
        <div className="bg-stone-50/50 rounded-xl border border-stone-250 p-3.5 flex flex-col items-center">
          <h4 className="text-[9px] font-mono font-bold text-stone-400 uppercase tracking-widest mb-2.5 flex items-center gap-1.5 select-none text-center">
            <Wind className="w-3.5 h-3.5 text-emerald-705 animate-pulse" />
            呼吸調息降壓倉 (Breathing bubble)
          </h4>

          {/* Interactive Breathing Bubble Circle */}
          <div className="relative w-20 h-20 flex items-center justify-center rounded-full bg-white border border-stone-200 mb-3 overflow-hidden shadow-inner cursor-default">
            
            {/* Pulsing Breathing Aura */}
            <div
              className={`absolute rounded-full bg-[#729B79]/10 transition-all duration-[3950ms] ease-in-out ${
                isBreathingState && breathCycle === 'inhale'
                  ? 'w-[75px] h-[75px] scale-105 opacity-80'
                  : isBreathingState && breathCycle === 'hold'
                  ? 'w-[65px] h-[65px] opacity-50'
                  : 'w-[30px] h-[30px] opacity-10'
              }`}
            ></div>

            {/* Inhale/Hold/Exhale text indicator */}
            <div className="z-10 text-center select-none font-sans">
              {!isBreathingState ? (
                <span className="text-[9.5px] font-mono text-stone-400">放空預備</span>
              ) : (
                <div className="flex flex-col items-center">
                  <span className="text-[10px] font-bold text-emerald-805 uppercase font-mono tracking-wide">
                    {breathCycle === 'inhale' ? '吸氣 🌿' : breathCycle === 'hold' ? '屏息 ❄️' : '呼氣 🍂'}
                  </span>
                  <span className="text-sm font-medium font-mono text-stone-700 mt-0.5">
                    {breathSeconds}秒
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Stats & Actions */}
          <div className="w-full flex items-center justify-between text-xs select-none">
            <span className="text-[10px] text-stone-450 font-mono font-bold">
              完成循環: {completedBreaths} 次
            </span>
            <button
              onClick={() => setIsBreathingState(!isBreathingState)}
              type="button"
              className={`px-3 py-1 rounded-xl text-[10.5px] font-bold cursor-pointer transition-all ${
                isBreathingState
                  ? 'bg-rose-50 border border-rose-100 text-rose-700'
                  : 'bg-emerald-50 border border-emerald-150 text-emerald-805 hover:bg-emerald-100'
              }`}
            >
              {isBreathingState ? '停止調息' : '進入呼吸調息'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
