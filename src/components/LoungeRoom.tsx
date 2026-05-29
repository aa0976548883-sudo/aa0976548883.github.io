import React from 'react';
import { Users, Info } from 'lucide-react';

export default function LoungeRoom() {
  // Hardcoded co-focus companions to provide a warm sense of passive company
  const companionsList = [
    {
      id: 'co_1',
      name: '水豚君 Capy',
      status: '溫泉專注中 ♨️',
      task: '微積分習題 2 題',
      scene: '大海島',
      avatar: '🦦',
      progress: 68
    },
    {
      id: 'co_2',
      name: '小狐狸 Foxy',
      status: '蜷縮看書中 📚',
      task: '背誦英文單字 15 個',
      scene: '黃昏林野',
      avatar: '🦊',
      progress: 42
    },
    {
      id: 'co_3',
      name: '樹蛙弗洛伊 Froggy',
      status: '安靜冥想中 🧘',
      task: '整理水彩畫紙',
      scene: '苔原沼澤',
      avatar: '🐸',
      progress: 88
    },
    {
      id: 'co_4',
      name: '小魚兒',
      status: '吐泡泡發呆中 🫧',
      task: '寫作文大綱',
      scene: '深海珊瑚',
      avatar: '🐟',
      progress: 15
    }
  ];

  return (
    <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between h-full">
      {/* Title */}
      <div className="border-b border-stone-105 pb-3 mb-4 select-none text-left">
        <h3 className="text-sm font-bold text-stone-850 flex items-center gap-2">
          <Users className="w-4 h-4 text-emerald-700" />
          無重力共學自習室 (Co-Focus Lounge)
        </h3>
        <p className="text-[10px] text-stone-400 mt-1 leading-normal">
          沒有排他的社交指標，只有可愛夥伴在各自的小盆栽世界裡默默努力。
        </p>
      </div>

      {/* Companions listing space */}
      <div className="space-y-2.5 flex-1 max-h-[220px] overflow-y-auto pr-1">
        {companionsList.map((comp) => (
          <div key={comp.id} className="bg-stone-50/50 border border-stone-150 p-2.5 rounded-xl flex items-center gap-3 transition-colors hover:bg-stone-50 select-none text-left">
            {/* Avatar block */}
            <div className="w-8.5 h-8.5 rounded-full bg-white border border-stone-250 flex items-center justify-center text-xl shadow-xs">
              {comp.avatar}
            </div>

            {/* Infoblock */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] font-bold text-stone-800">{comp.name}</span>
                <span className="text-[9px] text-stone-400 font-mono">所在場景: {comp.scene}</span>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5 text-[10.5px] text-stone-500">
                <span className="text-emerald-700 font-medium">{comp.status}</span>
                <span className="text-stone-300">|</span>
                <span className="truncate text-stone-450">{comp.task}</span>
              </div>

              {/* Incremental progress line */}
              <div className="w-full bg-stone-200/50 h-1 rounded-full mt-1.5 overflow-hidden">
                <div className="bg-[#729B79] h-full rounded-full transition-all duration-1000" style={{ width: `${comp.progress}%` }}></div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Subtext info tip regarding single user safety */}
      <div className="mt-4 pt-3 border-t border-stone-105 flex items-start gap-2 text-[9.5px] text-stone-400 italic pl-0.5 select-none leading-relaxed text-left">
        <Info className="w-3.5 h-3.5 text-stone-350 mt-0.5 flex-shrink-0" />
        <span>共學島已開啟離線去中心化對稱，零社交干擾，零打卡壓力，不提供實時發送對話功能，避免社交過載與訊息焦慮。</span>
      </div>
    </div>
  );
}
