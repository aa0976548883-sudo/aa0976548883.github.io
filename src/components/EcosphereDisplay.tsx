import React, { useState, useEffect } from 'react';
import { EcosphereScene, CompanionCreature, EvolutionStage } from '../types';
import { Sparkles, Sun, Moon, CloudRain, Snowflake, Waves, Eye, Plus, Minus, Info, ArrowRight, HelpCircle, Activity } from 'lucide-react';

interface EcosphereDisplayProps {
  scene: EcosphereScene;
  companion: CompanionCreature;
  stage: EvolutionStage;
  stability: number;
  plantGrowth: number;
  humidity: number;
  onInteractedCreature: (message: string) => void;
  onFeedSuccess?: (stabilityDelta: number, humidityDelta: number) => void;
}

export default function EcosphereDisplay({
  scene,
  companion,
  stage,
  stability,
  plantGrowth,
  humidity,
  onInteractedCreature,
  onFeedSuccess,
}: EcosphereDisplayProps) {
  // --- Local states for feeding & bug reserves ---
  const [bugFood, setBugFood] = useState({
    mealworms: 12,
    crickets: 8,
    dubia: 6,
    misting: 3,
    others: 0
  });
  const [selectedFoodType, setSelectedFoodType] = useState<'mealworms' | 'crickets' | 'dubia' | 'misting' | 'others'>('mealworms');
  const [feedCount, setFeedCount] = useState(1);
  const [energyLevel, setEnergyLevel] = useState(78);
  const [interactionLogged, setInteractionLogged] = useState<string>('守宮正趴在溫暖的木頭上，尾巴輕柔擺動。');

  // --- Historical logs of environment updates ---
  const [envLogs, setEnvLogs] = useState<Array<{ id: string; time: string; text: string }>>([
    { id: 'log_1', time: '今天 10:30', text: '溫度下降 -1°C，守宮靠向暖石。' },
    { id: 'log_2', time: '今天 09:15', text: '濕度維持在 60% 正常範圍，植被氣孔展開。' },
    { id: 'log_3', time: '今天 08:30', text: '完成專注灌溉，獲得微量水氣獎勵！' }
  ]);

  // Alert tracker to simulate earning food when focus or tasks complete
  useEffect(() => {
    // Whenever plantGrowth increases, let's award some bug foods!
    if (plantGrowth > 40) {
      setBugFood(prev => ({
        ...prev,
        mealworms: prev.mealworms + 3,
        crickets: prev.crickets + 2
      }));
      addLog('今天 08:00', `生態缸植被擴張至 ${plantGrowth}%，吸引了小昆蟲入駐：麵包蟲 +3、蟋蟀 +2！`);
    }
  }, [plantGrowth]);

  const addLog = (time: string, text: string) => {
    setEnvLogs(prev => [{ id: 'env_log_' + Date.now(), time, text }, ...prev.slice(0, 7)]);
  };

  const handleFeed = () => {
    const currentMax = bugFood[selectedFoodType];
    if (currentMax < feedCount) {
      setInteractionLogged('你手邊的這種昆蟲飼料不足唷，多完成專注來獲得小昆蟲吧！');
      return;
    }

    // Deduct food
    setBugFood(prev => ({
      ...prev,
      [selectedFoodType]: currentMax - feedCount
    }));

    // Calculate boosts
    const mult = feedCount;
    let boostEnergy = 0;
    let boostStability = 0;
    let boostHumidity = 0;
    let foodLabel = '';

    if (selectedFoodType === 'mealworms') {
      boostEnergy = 5 * mult;
      boostStability = 4 * mult;
      foodLabel = '麵包蟲';
    } else if (selectedFoodType === 'crickets') {
      boostEnergy = 7 * mult;
      boostStability = 6 * mult;
      foodLabel = '蟋蟀';
    } else if (selectedFoodType === 'dubia') {
      boostEnergy = 10 * mult;
      boostStability = 8 * mult;
      foodLabel = '杜比亞';
    } else if (selectedFoodType === 'misting') {
      boostHumidity = 15 * mult;
      boostStability = 2 * mult;
      foodLabel = '氣流水氣';
    } else {
      boostEnergy = 3 * mult;
      boostStability = 3 * mult;
      foodLabel = '能量果凍';
    }

    setEnergyLevel(prev => Math.min(100, prev + boostEnergy));
    if (onFeedSuccess) {
      onFeedSuccess(boostStability, boostHumidity);
    }

    // Cute response messages
    const responses = [
      `你餵食了 ${feedCount} 隻${foodLabel}！守宮迅速爬過來一口咬住，開心得眼睛瞇起。`,
      `守宮在葉片下方享受被餵食的 ${feedCount} 個${foodLabel}，尾巴似乎變得稍微更蓬鬆了。`,
      `你輕壓了水噴霧進行【${foodLabel}】灌水！整個生態缸落下一層細密的露水，無比舒適。`
    ];

    const actualResponse = selectedFoodType === 'misting' ? responses[2] : responses[Math.floor(Math.random() * 2)];
    setInteractionLogged(actualResponse);
    onInteractedCreature(actualResponse);
    addLog('剛剛', `餵食/噴灌: 使用了 ${feedCount}x ${foodLabel}。能量 +${boostEnergy}%、濕度上升。`);
    setFeedCount(1);
  };

  const foodNamesChinese = {
    mealworms: '麵包蟲',
    crickets: '蟋蟀',
    dubia: '杜比亞',
    misting: '氣流水霧',
    others: '其他乾糧'
  };

  const foodIcons = {
    mealworms: '🐛',
    crickets: '🦟',
    dubia: '🪳',
    misting: '💨',
    others: '🧆'
  };

  // Get Scene gradients and descriptions
  const getSceneStyle = (): { gradient: string; tint: string; weatherIcon: React.ReactNode; text: string } => {
    switch (scene) {
      case 'rainforest':
        return {
          gradient: 'from-emerald-900/90 via-teal-800/80 to-emerald-950/90',
          tint: 'rgba(20, 110, 120, 0.15)',
          weatherIcon: <CloudRain className="w-4 h-4 text-teal-300" />,
          text: '霧雨幽谷雨林'
        };
      case 'desert':
        return {
          gradient: 'from-amber-900/85 via-stone-800 to-amber-950/95',
          tint: 'rgba(180, 120, 50, 0.08)',
          weatherIcon: <Sun className="w-4 h-4 text-amber-300" />,
          text: '靜謐微光沙漠'
        };
      case 'ocean':
        return {
          gradient: 'from-sky-900/80 via-blue-800 to-indigo-950',
          tint: 'rgba(30, 80, 150, 0.12)',
          weatherIcon: <Waves className="w-4 h-4 text-sky-300" />,
          text: '深海潮汐港灣'
        };
      case 'snowy':
        return {
          gradient: 'from-slate-800 via-sky-900 to-slate-900',
          tint: 'rgba(255, 255, 255, 0.08)',
          weatherIcon: <Snowflake className="w-4 h-4 text-sky-100" />,
          text: '清透雪原霜境'
        };
      case 'night':
        return {
          gradient: 'from-violet-900 via-slate-900 to-indigo-950',
          tint: 'rgba(120, 80, 180, 0.12)',
          weatherIcon: <Moon className="w-4 h-4 text-indigo-300" />,
          text: '深夜星垂林野'
        };
      case 'forest':
      default:
        return {
          gradient: 'from-[#2e3f2d] via-[#1b2b1a] to-[#0e170d]',
          tint: 'rgba(74, 117, 89, 0.1)',
          weatherIcon: <Sparkles className="w-4 h-4 text-emerald-300" />,
          text: '晨曦露水深林'
        };
    }
  };

  const sceneInfo = getSceneStyle();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-6 w-full">
      
      {/* 1. MAIN ECOSPHERE TERRARIUM BOX */}
      <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col items-center">
        
        {/* Container Title & Health Bar */}
        <div className="w-full flex items-center justify-between pb-3 select-none mb-3">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-mono font-bold text-stone-400 tracking-wider">ECOSPHERE LAB</span>
            <h3 className="text-sm font-bold text-stone-800">{sceneInfo.text}</h3>
          </div>
          <div className="flex items-center gap-2.5 bg-stone-50 border border-stone-200/80 px-2.5 py-1 rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[11px] font-semibold text-stone-600 font-sans">健康度 {stability}%</span>
          </div>
        </div>

        {/* The Glass Terrarium Frame */}
        <div className="relative w-full aspect-[4/3] max-w-[340px] rounded-2xl border border-stone-300/80 bg-stone-100/30 overflow-hidden shadow-inner flex flex-col justify-end p-2 border-b-[8px] border-b-stone-405">
          
          {/* Glass Dome Shine reflection */}
          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/10 pointer-events-none z-30"></div>
          <div className="absolute top-2 left-4 w-[110px] h-10 bg-white/20 blur-[6px] rounded-full transform rotate-[-22deg] pointer-events-none z-30"></div>
          
          {/* Environment Scene Gradient Base Overlay */}
          <div className={`absolute inset-0 bg-gradient-to-b ${sceneInfo.gradient} z-0 opacity-95`}></div>

          {/* Plant Growth SVGs */}
          <div className="absolute inset-x-0 bottom-6 px-4 flex items-end justify-between gap-1 pointer-events-none z-10 transition-all duration-1000">
            {/* Moss base clump */}
            <div className="absolute bottom-[-5px] inset-x-0 h-4 bg-emerald-800/80 filter blur-[1px] rounded-md scale-y-110"></div>
            
            {/* Left Botanical sprout */}
            {plantGrowth > 15 && (
              <svg className="w-12 h-16 text-emerald-500/80 transform origin-bottom transition-all" viewBox="0 0 100 120" fill="currentColor" style={{ transform: `scale(${0.3 + (plantGrowth * 0.007)})` }}>
                <path d="M50,120 Q40,80 30,50 Q20,20 30,10 Q40,30 45,60 Q55,20 65,5 Q70,25 58,65 Q75,40 90,30" />
              </svg>
            )}

            {/* Tree Flora center */}
            <svg className="w-20 h-22 text-emerald-400 transform origin-bottom mx-auto transition-all" viewBox="0 0 100 100" fill="currentColor" style={{ transform: `scale(${0.4 + (plantGrowth * 0.005)})` }}>
              <path d="M50,100 Q45,70 48,50 Q28,45 22,30 Q38,40 46,45 Q48,25 48,5 Q53,25 52,42 Q68,35 78,20 Q68,45 50,48 Q52,75 50,100" />
              {plantGrowth > 55 && (
                <>
                  <circle cx="22" cy="30" r="3" fill="#fbcfe8" className="animate-pulse" />
                  <circle cx="78" cy="20" r="3" fill="#fbbf24" className="animate-pulse" />
                </>
              )}
            </svg>

            {/* Right botanical sprout */}
            {plantGrowth > 35 && (
              <svg className="w-10 h-14 text-teal-600/80 transform origin-bottom transition-all scale-x-[-1]" viewBox="0 0 100 120" fill="currentColor" style={{ transform: `scale(${0.25 + (plantGrowth * 0.006)}) scaleX(-1)` }}>
                <path d="M50,120 Q48,90 38,60 Q28,30 35,10 Q42,30 47,65 Q58,30 70,10" />
              </svg>
            )}
          </div>

          {/* Core Ground Soil Layers */}
          <div className="w-full h-8 bg-stone-850 border-t border-emerald-900/60 z-10 flex flex-col justify-end px-2 overflow-hidden relative">
            {/* Gravel substrate */}
            <div className="flex gap-1.5 opacity-60">
              <div className="w-2 h-2 rounded-full bg-stone-700"></div>
              <div className="w-1.5 h-1.5 rounded-full bg-stone-605"></div>
              <div className="w-3.5 h-2 rounded-full bg-stone-600"></div>
              <div className="w-2 h-2.5 rounded-full bg-stone-750"></div>
              <div className="w-2.5 h-1.5 rounded-full bg-stone-600"></div>
            </div>
          </div>

          {/* Basking Rock Structure */}
          <div className="absolute bottom-5 right-6 w-20 h-8 bg-gradient-to-t from-stone-800 to-stone-600 rounded-tr-2xl rounded-tl-xl border-t border-stone-500/30 z-10"></div>

          {/* Animated Hero Leopard Gecko "守宮" - Handdrawn vector style */}
          <div className="absolute bottom-[28px] right-[24px] z-20 cursor-pointer pointer-events-auto transform hover:scale-105 active:scale-95 duration-200" onClick={() => onInteractedCreature('守宮瞇著亮黃的大眼睛看著你，開心地扭了扭尾巴！')}>
            <svg className="w-16 h-12 text-amber-300 filter drop-shadow-md" viewBox="0 0 100 80" fill="currentColor">
              {/* Gecko Main Body */}
              <ellipse cx="45" cy="45" rx="20" ry="12" fill="#FBBF24" />
              {/* Highlight spots */}
              <circle cx="36" cy="40" r="2" fill="#78350F" />
              <circle cx="48" cy="46" r="2.5" fill="#78350F" />
              <circle cx="54" cy="42" r="1.5" fill="#78350F" />
              {/* Long Cozy Tail */}
              <path d="M63,47 Q82,46 80,60 Q75,72 64,68 Q72,60 63,47" fill="#FCD34D" stroke="#78350F" strokeWidth="1.5" />
              {/* Cute Gecko Head */}
              <rect x="18" y="32" width="18" height="18" rx="7" fill="#FBBF24" />
              {/* Basking smile */}
              <path d="M22,44 Q28,48 32,44" stroke="#78350F" strokeWidth="2.0" fill="none" strokeLinecap="round" />
              {/* Big warm reptile cartoon eyes */}
              <circle cx="24" cy="38" r="4.5" fill="#FFFBEB" />
              <circle cx="24" cy="38" r="2" fill="#1E293B" />
              <circle cx="32" cy="38" r="4.5" fill="#FFFBEB" />
              <circle cx="32" cy="38" r="2" fill="#1E293B" />
              {/* Front and back feet hugging the rock */}
              <path d="M40,55 C42,65 30,68 35,55" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" fill="none" />
              <path d="M54,54 C56,64 45,67 48,54" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            </svg>
          </div>
        </div>

        {/* Real-time stats bar underneath */}
        <div className="w-full grid grid-cols-4 gap-2 mt-4 text-center text-xs">
          <div className="bg-stone-50 border border-stone-150 p-2 rounded-xl">
            <span className="text-[9px] text-stone-400 block mb-0.5">溫度</span>
            <span className="font-bold text-stone-700">26°C</span>
            <span className="text-[9px] text-emerald-600 font-medium block mt-0.5">良好</span>
          </div>
          <div className="bg-stone-50 border border-stone-150 p-2 rounded-xl">
            <span className="text-[9px] text-stone-400 block mb-0.5">濕度</span>
            <span className="font-bold text-stone-700">{humidity}%</span>
            <span className="text-[9px] text-emerald-600 font-medium block mt-0.5">良好</span>
          </div>
          <div className="bg-stone-50 border border-stone-150 p-2 rounded-xl">
            <span className="text-[9px] text-stone-400 block mb-0.5">潔淨度</span>
            <span className="font-bold text-stone-700">良好</span>
            <span className="text-[9px] text-emerald-600 font-medium block mt-0.5">清爽</span>
          </div>
          <div className="bg-stone-50 border border-stone-150 p-2 rounded-xl">
            <span className="text-[9px] text-stone-400 block mb-0.5">能量</span>
            <span className="font-bold text-stone-700">{energyLevel}%</span>
            <span className="text-[9px] text-indigo-600 font-medium block mt-0.5">{energyLevel > 50 ? '充足' : '飢餓'}</span>
          </div>
        </div>
      </div>

      {/* 2. THE INTERACTIVE FEED PANEL ("餵食 / 互動") */}
      <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between">
        <div className="select-none">
          <div className="flex items-center justify-between border-b border-stone-100 pb-2 mb-4">
            <h4 className="text-sm font-semibold text-stone-850 flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-700" />
              餵食 / 生態缸互動
            </h4>
            <span className="text-[10px] text-stone-400 italic">點選昆蟲投餵</span>
          </div>

          {/* Bug counters grid */}
          <div className="grid grid-cols-5 gap-2 select-none mb-4">
            {(Object.keys(bugFood) as Array<'mealworms' | 'crickets' | 'dubia' | 'misting' | 'others'>).map((food) => (
              <button
                key={food}
                type="button"
                onClick={() => setSelectedFoodType(food)}
                className={`py-2 rounded-xl border flex flex-col items-center gap-1.5 transition-all text-xs cursor-pointer ${
                  selectedFoodType === food
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold shadow-sm'
                    : 'bg-stone-50/50 border-stone-200 text-stone-500 hover:bg-stone-100/50'
                }`}
              >
                <span className="text-xl">{foodIcons[food]}</span>
                <span className="text-[10px] font-medium leading-none truncate max-w-full">
                  {foodNamesChinese[food].substring(0, 3)}
                </span>
                <span className="text-[9px] font-mono text-stone-405 font-bold">
                  x{bugFood[food]}
                </span>
              </button>
            ))}
          </div>

          {/* Selection counter & feed button */}
          <div className="bg-stone-50 border border-stone-200/65 rounded-xl p-3 flex items-center justify-between gap-3 mb-4 select-none">
            <div className="flex flex-col">
              <span className="text-[10px] text-stone-400 font-medium">調整餵食數量</span>
              <span className="text-xs font-semibold text-stone-700 mt-0.5">{foodNamesChinese[selectedFoodType]}</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setFeedCount(prev => Math.max(1, prev - 1))}
                className="w-7 h-7 rounded-lg border border-stone-250 bg-white flex items-center justify-center hover:bg-stone-100/60 active:scale-95 transition-all cursor-pointer"
              >
                <Minus className="w-3 h-3 text-stone-605" />
              </button>
              <span className="font-bold text-base text-stone-800 font-mono w-4 text-center">{feedCount}</span>
              <button
                type="button"
                onClick={() => setFeedCount(prev => Math.min(bugFood[selectedFoodType], prev + 1))}
                className="w-7 h-7 rounded-lg border border-stone-250 bg-white flex items-center justify-center hover:bg-stone-100/60 active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="w-2.5 h-2.5 text-stone-605" />
              </button>
            </div>
          </div>
        </div>

        {/* Feedback text display */}
        <div className="text-xs bg-stone-50/50 border border-stone-200/50 p-3 rounded-xl italic text-stone-600 leading-relaxed mb-4">
          <span className="text-[9px] font-mono uppercase tracking-wider font-bold block text-stone-400 mb-1">
            小守宮行為日誌
          </span>
          {interactionLogged}
        </div>

        <button
          onClick={handleFeed}
          disabled={bugFood[selectedFoodType] < feedCount}
          className="w-full bg-emerald-700 hover:bg-emerald-800 disabled:bg-stone-250 disabled:text-stone-400 text-white text-xs py-2.5 rounded-xl font-bold shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
        >
          {selectedFoodType === 'misting' ? '進行噴灌水氣' : '投餵昆蟲給守宮'}
        </button>
      </div>

      {/* 3. ENVIRONMENTAL DETAIL LOGS ("生態瓶外在狀態變化資訊") */}
      <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm hover:shadow-md transition-all duration-300 md:col-span-2 lg:col-span-1">
        <h4 className="text-xs font-mono font-bold text-stone-400 uppercase tracking-wider mb-3 select-none flex items-center gap-1.5">
          <HelpCircle className="w-4 h-4 text-stone-400" />
          生態狀態說明
        </h4>
        <div className="space-y-3.5 select-none font-sans text-xs leading-relaxed border-b border-stone-100 pb-4 mb-4">
          <div className="flex gap-2">
            <span className="bg-emerald-50 text-emerald-700 p-1.5 rounded-lg font-bold border border-emerald-100 h-7 flex items-center justify-center">
              健康
            </span>
            <div>
              <p className="font-semibold text-stone-800">健康度 {stability}%</p>
              <p className="text-stone-405 text-[11px]">健康度會隨著你的日常習慣正常波動。完成任務、進行專注、心情舒緩都能讓生態值穩定提升！</p>
            </div>
          </div>
          <div className="flex gap-2">
            <span className="bg-teal-50 text-teal-800 p-1.5 rounded-lg font-bold border border-teal-100 h-7 flex items-center justify-center">
              平衡
            </span>
            <div>
              <p className="font-semibold text-stone-800">環境平衡</p>
              <p className="text-stone-405 text-[11px]">維持溫度、濕度、潔淨度在舒適健康的良好範圍，可以讓你的守宮更加親密健康。</p>
            </div>
          </div>
          <div className="flex gap-2">
            <span className="bg-amber-50 text-amber-800 p-1.5 rounded-lg font-bold border border-amber-100 h-7 flex items-center justify-center">
              能量
            </span>
            <div>
              <p className="font-semibold text-stone-800">生態能量 {energyLevel}%</p>
              <p className="text-stone-405 text-[11px]">能量代表你與守宮的親近程度。當能量過低時守宮會進入飢餓，記得用專注賺取的昆蟲餵食牠！</p>
            </div>
          </div>
        </div>

        {/* Evolution path indicator */}
        <div className="bg-stone-50 rounded-xl p-3 border border-stone-200 select-none pb-4">
          <span className="text-[10px] font-mono font-bold text-stone-400 uppercase tracking-widest block mb-1">
            生態瓶五大變化過渡
          </span>
          <div className="flex items-center justify-between text-[11px] font-semibold text-stone-400 mt-2.5">
            {[
              { id: 'wasteland', label: '失衡' },
              { id: 'recovery', label: '混亂' },
              { id: 'adjusting', label: '調整中' },
              { id: 'stable', label: '穩定' },
              { id: 'lush', label: '茁壯' }
            ].map((st, i) => {
              const active = (stage === 'wasteland' && i === 0) ||
                             (stage === 'recovery' && i === 1) ||
                             (stage === 'lush' && i === i) || // rough mappings
                             (stage === 'symbiosis' && i === 4) ||
                             (i === 2); // Default to adjusting if undetermined
              return (
                <div key={st.id} className="flex items-center relative gap-0.5">
                  <span className={`px-2 py-0.5 rounded ${active ? 'bg-[#3F6253] text-white font-bold' : 'bg-stone-200/50 text-stone-450'}`}>
                    {st.label}
                  </span>
                  {i < 4 && <ArrowRight className="w-2.5 h-2.5 text-stone-300" />}
                </div>
              );
            })}
          </div>
        </div>

        {/* Change History logs ledger */}
        <div className="mt-4">
          <span className="text-[10px] font-mono font-bold text-stone-400 uppercase block tracking-wider mb-2 select-none">
            生態觀測日誌
          </span>
          <div className="space-y-2 max-h-[140px] overflow-y-auto pr-1">
            {envLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between text-xs py-1 border-b border-stone-100 hover:bg-stone-50/50 px-1 rounded transition-colors select-none">
                <span className="text-stone-400 font-mono text-[10px] whitespace-nowrap">{log.time}</span>
                <span className="text-stone-600 font-medium truncate flex-1 text-right pl-3">{log.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
