import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Volume2, Sparkles, VolumeX, Flame } from 'lucide-react';

interface FocusTimerProps {
  onFocusCompleted: (minutes: number) => void;
  onFocusTick: () => void;
  activeTheme: string;
  presetMinutes?: number;
}

export default function FocusTimer({
  onFocusCompleted,
  onFocusTick,
  activeTheme,
  presetMinutes = 25,
}: FocusTimerProps) {
  const [preset, setPreset] = useState<number>(presetMinutes);
  const [timeRemaining, setTimeRemaining] = useState<number>(presetMinutes * 60);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [customMinutes, setCustomMinutes] = useState<string>('5');
  const [noiseType, setNoiseType] = useState<'none' | 'rain' | 'waves' | 'cosmic'>('none');
  const [volume, setVolume] = useState<number>(0.15);

  // Sync with incoming preset focus triggers (e.g. clicking 90 mins from task detail inspector)
  useEffect(() => {
    if (presetMinutes) {
      setIsActive(false);
      setPreset(presetMinutes);
      setTimeRemaining(presetMinutes * 60);
    }
  }, [presetMinutes]);

  // Web Audio Context Reference for Synthesizer
  const audioContextRef = useRef<AudioContext | null>(null);
  const soundNodesRef = useRef<{
    noiseNode?: AudioWorkletNode | ScriptProcessorNode;
    gainNode?: GainNode;
    lfoNode?: OscillatorNode;
    filterRef?: BiquadFilterNode;
  }>({});

  // Countdown clock tick
  useEffect(() => {
    let interval: any = null;
    if (isActive && timeRemaining > 0) {
      interval = setInterval(() => {
        setTimeRemaining((prev) => prev - 1);
        onFocusTick(); // Triggers parent ecological update periodically
      }, 1000);
    } else if (timeRemaining === 0 && isActive) {
      setIsActive(false);
      onFocusCompleted(preset); // Adds growth parameters and logs focus time
      setTimeRemaining(preset * 60);
      alert('叮咚！專注時光圓滿結束。庇護所的綠意正悄悄綻放，獲得 5 個昆蟲糧食獎勵！');
    }
    return () => clearInterval(interval);
  }, [isActive, timeRemaining]);

  // Preset selectors
  const handlePresetSelect = (mins: number) => {
    setIsActive(false);
    setPreset(mins);
    setTimeRemaining(mins * 60);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = parseInt(customMinutes);
    if (!isNaN(mins) && mins > 0 && mins <= 180) {
      setIsActive(false);
      setPreset(mins);
      setTimeRemaining(mins * 60);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // WEB AUDIO API - Cozy White/Pink Noise Synthesizer implementation
  const initAudio = () => {
    if (!audioContextRef.current) {
      const AudioCtxConstructor = window.AudioContext || (window as any).webkitAudioContext;
      audioContextRef.current = new AudioCtxConstructor();
    }
  };

  const stopSynthesizer = () => {
    if (soundNodesRef.current.noiseNode) {
      try {
        soundNodesRef.current.noiseNode.disconnect();
      } catch (e) {}
      soundNodesRef.current.noiseNode = undefined;
    }
    if (soundNodesRef.current.lfoNode) {
      try {
        soundNodesRef.current.lfoNode.stop();
        soundNodesRef.current.lfoNode.disconnect();
      } catch (e) {}
      soundNodesRef.current.lfoNode = undefined;
    }
  };

  const startSynthesizer = (type: 'rain' | 'waves' | 'cosmic') => {
    stopSynthesizer();
    initAudio();

    const ctx = audioContextRef.current;
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    // Creating a procedural pinkish noise buffer
    const bufferSize = ctx.sampleRate * 2; // 2 seconds
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    // Generate Pink-leaning cozy noise
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      output[i] *= 0.11; // normalise volume
      b6 = white * 0.115926;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const filter = ctx.createBiquadFilter();
    const mainGain = ctx.createGain();
    mainGain.gain.setValueAtTime(volume, ctx.currentTime);

    if (type === 'rain') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, ctx.currentTime);
      noiseSource.connect(filter);
      filter.connect(mainGain);
    } else if (type === 'waves') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(450, ctx.currentTime);

      const waveGain = ctx.createGain();
      waveGain.gain.setValueAtTime(0.1, ctx.currentTime);

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.15, ctx.currentTime);

      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(valueToRange(volume), ctx.currentTime);

      lfo.connect(lfoGain);
      lfoGain.connect(waveGain.gain);

      noiseSource.connect(filter);
      filter.connect(waveGain);
      waveGain.connect(mainGain);

      lfo.start();
      soundNodesRef.current.lfoNode = lfo;
    } else if (type === 'cosmic') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(250, ctx.currentTime);
      filter.Q.setValueAtTime(6.0, ctx.currentTime);

      const sweepOsc = ctx.createOscillator();
      sweepOsc.type = 'triangle';
      sweepOsc.frequency.setValueAtTime(0.08, ctx.currentTime);

      const sweepGain = ctx.createGain();
      sweepGain.gain.setValueAtTime(180, ctx.currentTime);

      sweepOsc.connect(sweepGain);
      sweepGain.connect(filter.frequency);

      noiseSource.connect(filter);
      filter.connect(mainGain);

      sweepOsc.start();
      soundNodesRef.current.lfoNode = sweepOsc;
    }

    mainGain.connect(ctx.destination);
    noiseSource.start();

    soundNodesRef.current.noiseNode = noiseSource as any;
    soundNodesRef.current.gainNode = mainGain;
  };

  const valueToRange = (val: number): number => {
    return val * 0.65;
  };

  useEffect(() => {
    if (soundNodesRef.current.gainNode && audioContextRef.current) {
      soundNodesRef.current.gainNode.gain.setValueAtTime(volume, audioContextRef.current.currentTime);
    }
  }, [volume]);

  const handleNoiseToggle = (choice: 'none' | 'rain' | 'waves' | 'cosmic') => {
    setNoiseType(choice);
    if (choice === 'none') {
      stopSynthesizer();
    } else {
      startSynthesizer(choice);
    }
  };

  useEffect(() => {
    return () => {
      stopSynthesizer();
    };
  }, []);

  const progressPercentage = ((preset * 60 - timeRemaining) / (preset * 60)) * 100;

  // --- Calculate accurate Crawford crawl-rotation for crawling gecko item ---
  // Angle starts from -90 degrees (top vertical), sweeps a full 360 degrees circle
  const radius = 68;
  const cx = 90;
  const cy = 90;
  const angle = (progressPercentage / 100) * 360 - 90;
  const geckoX = cx + radius * Math.cos((angle * Math.PI) / 180);
  const geckoY = cy + radius * Math.sin((angle * Math.PI) / 180);

  // --- Core Weekly Focus Records mock dataset represented as stylized bar plots ---
  const weeklyFocusRecords = [
    { day: '日', hr: 1.5, active: false },
    { day: '一', hr: 3.2, active: false },
    { day: '二', hr: 4.5, active: false },
    { day: '三', hr: 5.0, active: true }, // Highlight Today
    { day: '四', hr: 2.1, active: false },
    { day: '五', hr: 3.8, active: false },
    { day: '六', hr: 1.0, active: false },
  ];

  return (
    <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between h-full">
      
      {/* Visual Header */}
      <div className="border-b border-stone-100 pb-3 mb-5 select-none text-left">
        <h3 className="text-sm font-bold text-stone-850 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-700 animate-pulse" />
          呼吸專注島 (Focus Tomato)
        </h3>
        <p className="text-[10px] text-stone-400 mt-1 leading-normal">
          閉上雙眼、收理意念。在規律的呼吸聲中，悄悄長大綠洲。
        </p>
      </div>

      {/* The Breathing Progress ring with Crawling Gecko on circle */}
      <div className="flex flex-col items-center justify-center my-3 relative">
        
        {/* Breathing aura feedback backdrop */}
        <div className={`absolute w-[145px] aspect-square rounded-full bg-emerald-700/5 duration-[4000ms] ease-in-out ${isActive ? 'scale-110 opacity-100 animate-pulse' : 'opacity-0 scale-95'}`}></div>

        {/* Circular Clock Frame */}
        <div className="relative w-[180px] aspect-square rounded-full border border-stone-200 flex items-center justify-center bg-stone-50/45 shadow-inner">
          <svg className="absolute inset-0 w-full h-full">
            {/* Background trace ring */}
            <circle
              cx="90"
              cy="90"
              r={radius}
              fill="transparent"
              stroke="#F3F4F6"
              strokeWidth="5.5"
            />
            {/* Active progress feedback */}
            <circle
              cx="90"
              cy="90"
              r={radius}
              fill="transparent"
              stroke="#047857"
              strokeWidth="5.5"
              strokeDasharray={2 * Math.PI * radius}
              strokeDashoffset={2 * Math.PI * radius * (1 - progressPercentage / 100)}
              strokeLinecap="round"
              className="transition-all duration-500 origin-center -rotate-90"
            />

            {/* Crawling Gecko indicator pin calculated dynamically */}
            <g transform={`translate(${geckoX - 8}, ${geckoY - 8}) rotate(${angle + 90})`} className="cursor-pointer transition-all duration-500">
              {/* Cute mini gecko shape */}
              <path d="M8,1 Q4,5 8,11 Q12,5 8,1" fill="#FBBF24" />
              <circle cx="6" cy="3" r="1" fill="#1E293B" />
              <circle cx="10" cy="3" r="1" fill="#1E293B" />
              {/* tail */}
              <path d="M8,11 Q10,15 8,17" stroke="#FBBF24" strokeWidth="1.5" fill="none" />
            </g>
          </svg>

          {/* Core Numerical timer digits */}
          <div className="flex flex-col items-center z-10 select-none">
            <span className="text-3xl font-light font-mono text-stone-850 tracking-wider">
              {formatTime(timeRemaining)}
            </span>
            <span className="text-[8.5px] font-mono text-stone-400 uppercase tracking-widest mt-1">
              {isActive ? '呼吸沉浸中' : '靜止預備'}
            </span>
          </div>
        </div>
      </div>

      {/* Preset time selectors */}
      <div className="flex justify-center gap-1.5 mb-4 select-none">
        {[25, 45, 90].map((mins) => (
          <button
            key={mins}
            type="button"
            onClick={() => handlePresetSelect(mins)}
            className={`px-3 py-1 rounded-xl text-[11px] font-medium border transition-all ${
              preset === mins && !isActive
                ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold'
                : 'bg-stone-50 border-stone-200 text-stone-500 hover:text-stone-700 hover:bg-stone-100'
            }`}
          >
            {mins} 分鐘
          </button>
        ))}

        {/* Custom input builder form */}
        <form onSubmit={handleCustomSubmit} className="flex gap-1">
          <input
            type="number"
            value={customMinutes}
            onChange={(e) => setCustomMinutes(e.target.value)}
            className="w-11 bg-stone-50 border border-stone-200 text-stone-700 text-xs rounded text-center font-mono focus:outline-none focus:border-stone-400"
            placeholder="自訂"
            min="1"
            max="180"
          />
          <button
            type="submit"
            className="px-2 py-0.5 bg-[#3F6253] text-white text-[10px] font-bold rounded-lg transition"
          >
            設定
          </button>
        </form>
      </div>

      {/* procedurally Synthesized noise list */}
      <div className="bg-stone-50/50 border border-stone-200 p-3 rounded-xl mb-4 text-left">
        <label className="text-[9px] font-mono font-bold text-stone-400 uppercase tracking-wider block mb-2">
          自產自生舒適生物音 (Binaural Beats)
        </label>
        <div className="grid grid-cols-4 gap-1.5 select-none mb-2.5">
          {[
            { id: 'none', label: '安靜' },
            { id: 'rain', label: '林雨 🌧️' },
            { id: 'waves', label: '潮汐 🌊' },
            { id: 'cosmic', label: '微光 ✨' },
          ].map((no) => (
            <button
              key={no.id}
              onClick={() => handleNoiseToggle(no.id as any)}
              className={`py-1 rounded-lg text-[10.5px] font-medium border transition-all ${
                noiseType === no.id
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold'
                  : 'bg-white border-stone-200 text-stone-500 hover:text-stone-700'
              }`}
            >
              {no.label.substring(0, 3)}
            </button>
          ))}
        </div>

        {/* volume slider */}
        <div className="flex items-center gap-2">
          {volume === 0 ? <VolumeX className="w-3.5 h-3.5 text-stone-400" /> : <Volume2 className="w-3.5 h-3.5 text-stone-550" />}
          <input
            type="range"
            min="0"
            max="0.4"
            step="0.05"
            value={volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            className="flex-1 accent-emerald-700 h-1 bg-stone-200 rounded appearance-none cursor-pointer"
          />
          <span className="text-[8px] font-mono text-stone-400 w-5 text-right">
            {Math.floor(volume * 250)}%
          </span>
        </div>
      </div>

      {/* Controls Actions Button panel */}
      <div className="flex gap-2 mb-4.5">
        <button
          onClick={() => setIsActive(!isActive)}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
            isActive
              ? 'bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-800'
              : 'bg-[#3F6253] hover:bg-[#2d463b] text-white shadow shadow-emerald-900/10'
          }`}
        >
          {isActive ? (
            <>
              <Pause className="w-3.5 h-3.5" /> 暫停調息
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" /> 沉浸專注
            </>
          )}
        </button>

        <button
          onClick={() => {
            setIsActive(false);
            setTimeRemaining(preset * 60);
          }}
          className="p-2.5 bg-stone-50 hover:bg-stone-100 border border-stone-200 text-stone-500 hover:text-stone-700 rounded-xl transition"
          title="重置"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* TODAY FOCUS STATISTICS GRAPH ("今日專注概觀紀錄") */}
      <div className="border-t border-stone-100 pt-3 select-none text-left">
        <span className="text-[10px] font-mono font-bold text-stone-400 uppercase tracking-wider block mb-2.5">
          本週專注落點分佈 (Weekly focus minutes)
        </span>
        <div className="flex items-end justify-between h-14 px-1.5 pt-1">
          {weeklyFocusRecords.map((item) => {
            const hPercent = (item.hr / 5) * 100;
            return (
              <div key={item.day} className="flex flex-col items-center flex-1 group">
                {/* Bar */}
                <div className="w-4 bg-stone-100 rounded-sm h-11 flex flex-col justify-end relative">
                  <div
                    className={`w-full rounded-sm transition-all duration-500 duration-1000 ${
                      item.active ? 'bg-emerald-700' : 'bg-[#729B79]/55 group-hover:bg-[#729B79]'
                    }`}
                    style={{ height: `${hPercent}%` }}
                  ></div>
                  
                  {/* Tooltip detail */}
                  <div className="absolute bottom-12 scale-0 group-hover:scale-100 bg-stone-900 text-white text-[8px] px-1.5 py-0.5 rounded shadow z-50 transition-all font-mono whitespace-nowrap">
                    {item.hr}h
                  </div>
                </div>
                <span className={`text-[10px] mt-1.5 font-bold ${item.active ? 'text-emerald-700' : 'text-stone-400'}`}>
                  {item.day}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
