import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, Loader2, Check, ArrowRight, ExternalLink, CalendarPlus, Clock, ShieldAlert, Sparkles } from 'lucide-react';
import { Task } from '../types';

interface GoogleCalendarProps {
  accessToken: string | null;
  onSetAccessToken: (token: string | null) => void;
  onTriggerAuth: () => Promise<void>;
  onAddTask: (task: Task) => void;
}

interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  start: {
    dateTime?: string;
    date?: string;
  };
  end: {
    dateTime?: string;
    date?: string;
  };
  htmlLink?: string;
}

export default function GoogleCalendar({
  accessToken,
  onSetAccessToken,
  onTriggerAuth,
  onAddTask
}: GoogleCalendarProps) {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [importedEventIds, setImportedEventIds] = useState<Set<string>>(new Set());
  
  // Create quick schedule form
  const [newSummary, setNewSummary] = useState('');
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [newTime, setNewTime] = useState('09:00');
  const [newDuration, setNewDuration] = useState(25); // 25 min default pomodoro
  const [isCreatingEvent, setIsCreatingEvent] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Fetch Calendar Events
  const fetchUpcomingEvents = async () => {
    if (!accessToken) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const timeMin = new Date().toISOString();
      const response = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${timeMin}&maxResults=10&singleEvents=true&orderBy=startTime`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      if (response.status === 401) {
        // Token expired
        onSetAccessToken(null);
        throw new Error('Google 登入權限已失效，請重新按鈕進行安全授權。');
      }

      if (!response.ok) {
        throw new Error(`無法獲取日曆數據: ${response.statusText}`);
      }

      const data = await response.json();
      setEvents(data.items || []);
    } catch (err: any) {
      console.error('Error fetching calendar', err);
      setErrorMsg(err.message || '獲取 Google 日曆失敗，請檢測網路或重新授權');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (accessToken) {
      fetchUpcomingEvents();
    }
  }, [accessToken]);

  // Import event as Island Task
  const handleImportToTask = (event: CalendarEvent) => {
    const dueDate = event.start.dateTime ? event.start.dateTime.split('T')[0] : event.start.date;
    const newTask: Task = {
      id: `gcal_${event.id}_${Date.now()}`,
      title: `📅日曆日程: ${event.summary}`,
      dueDate: dueDate || undefined,
      priority: 'medium',
      subTasks: [],
      category: '學習',
      completed: false,
      createdAt: new Date().toISOString(),
    };

    onAddTask(newTask);
    setImportedEventIds((prev) => {
      const next = new Set(prev);
      next.add(event.id);
      return next;
    });
  };

  // Mutating Action: Add Event to Google Calendar (Insert)
  const handleCreateCalendarEvent = async () => {
    if (!accessToken || !newSummary.trim()) return;
    
    setIsCreatingEvent(true);
    setErrorMsg(null);
    
    try {
      const startDateTimeStr = `${newDate}T${newTime}:00`;
      const startDate = new Date(startDateTimeStr);
      const endDate = new Date(startDate.getTime() + newDuration * 60000);
      
      const payload = {
        summary: newSummary.trim(),
        description: '同步自蜥間島生態專注系統，一場自省修身之旅 🌿',
        start: {
          dateTime: startDate.toISOString(),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Taipei',
        },
        end: {
          dateTime: endDate.toISOString(),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Taipei',
        },
      };

      const response = await fetch(
        'https://www.googleapis.com/calendar/v3/calendars/primary/events',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        }
      );

      if (response.status === 401) {
        onSetAccessToken(null);
        throw new Error('Google 登入權限已失效，請重新連結。');
      }

      if (!response.ok) {
        throw new Error('無法插入 Google 日曆，請稍後重試。');
      }

      setNewSummary('');
      setShowConfirmModal(false);
      await fetchUpcomingEvents(); // reload list
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || '新增日曆事件失敗');
    } finally {
      setIsCreatingEvent(false);
    }
  };

  // Triggers explicit confirmation modal before posting to Google API
  const triggerCreateEventWithConfirmation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSummary.trim()) return;
    setShowConfirmModal(true);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto text-left animate-fade-in">
      
      {/* 1. Header with dynamic auth state */}
      <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-2xl shadow-inner border border-amber-100">
            🗓️
          </div>
          <div>
            <h3 className="text-base font-extrabold text-stone-850">日曆綠洲 - Google Calendar 互聯服務</h3>
            <p className="text-xs text-stone-500 mt-1 select-none">
              將真實世界的日程事件導入蜥間島，轉生為生態養分；你也可以將深呼吸的專注紀錄一鍵同步到真實行事曆。
            </p>
          </div>
        </div>

        <div>
          {accessToken ? (
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl px-4 py-2 text-xs font-bold leading-none select-none">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Google 帳號已成功安全連結 🌿
            </div>
          ) : (
            <button
              onClick={onTriggerAuth}
              className="flex items-center gap-2 bg-[#3F6253] hover:bg-[#2d473c] text-white rounded-2xl px-4 py-2.5 text-xs font-bold shadow transition cursor-pointer"
            >
              <CalendarIcon className="w-4 h-4" />
              連結並啟用 Google 工作日曆
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex gap-3 text-xs text-red-700 font-medium">
          <ShieldAlert className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Content Layout */}
      {!accessToken ? (
        <div className="bg-white rounded-3xl p-10 border border-stone-200 text-center space-y-4 max-w-2xl mx-auto flex flex-col items-center shadow-sm select-none">
          <div className="text-5xl animate-gentle-bob mt-4">🪐</div>
          <h4 className="text-base font-bold text-stone-850">日曆綠洲尚未啟航</h4>
          <p className="text-xs text-stone-500 max-w-md leading-relaxed">
            我們將在您許可的授權下，透過安全端點（Fetch Bearer Protocol）獲取您行事曆上的學習、工作或備忘日程。
            這些資訊僅在您的瀏覽器與 API 網關端直接調用，絕不會錄入第三方伺服器，讓專注變得更乾淨。
          </p>
          <button
            onClick={onTriggerAuth}
            className="flex items-center gap-2.5 bg-[#3F6253] hover:bg-[#2e473c] transition text-white rounded-2xl px-6 py-3 text-xs font-bold shadow-md cursor-pointer mb-4"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            授權導入 Google 今天的日程
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT: Google Calendar Upcoming Agenda */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-stone-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h4 className="text-sm font-bold text-stone-850 flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-700" />
                本日/近期 Google 日曆日程列表
              </h4>
              <button
                onClick={fetchUpcomingEvents}
                disabled={isLoading}
                className="text-[10px] text-stone-450 hover:text-[#3F6253] font-bold font-mono transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                {isLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : '🔄 重新載入日程'}
              </button>
            </div>

            {isLoading ? (
              <div className="py-20 text-center select-none flex flex-col items-center justify-center gap-2 text-stone-400">
                <Loader2 className="w-6 h-6 animate-spin text-emerald-700" />
                <span className="text-[11px] font-medium font-mono">同步雲端 Google 專屬行事曆中...</span>
              </div>
            ) : events.length === 0 ? (
              <div className="py-16 text-center select-none text-stone-400 text-xs flex flex-col items-center justify-center gap-2">
                <span>🍃 近期無任何已排定的日曆事件</span>
                <span className="text-[10px] text-stone-400">您可以在右側為自己的今天或明天，增加新的專注大計！</span>
              </div>
            ) : (
              <div className="space-y-3">
                {events.map((evt) => {
                  const evStart = evt.start.dateTime || evt.start.date || '';
                  const evEnd = evt.end.dateTime || evt.end.date || '';
                  const hasImported = importedEventIds.has(evt.id);

                  // Formatting simple dates
                  const dateObj = new Date(evStart);
                  const formattedTime = evt.start.dateTime 
                    ? dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : '全天日程';
                  const formattedDate = dateObj.toLocaleDateString([], { month: 'short', day: 'numeric' });

                  return (
                    <div
                      key={evt.id}
                      className="group border border-stone-150 rounded-2xl p-4 hover:bg-stone-50/50 transition-all flex items-center justify-between gap-4 text-xs font-semibold"
                    >
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className="h-10 w-10 shrink-0 rounded-xl bg-orange-50 border border-orange-100 text-[#EA4335] flex flex-col items-center justify-center text-[10px] font-bold select-none leading-none">
                          <span className="text-[7px] text-orange-600 uppercase tracking-widest block mb-0.5">Start</span>
                          <span>{formattedTime}</span>
                        </div>
                        <div className="min-w-0">
                          <h5 className="font-extrabold text-stone-850 truncate group-hover:text-[#3F6253] transition">
                            {evt.summary}
                          </h5>
                          <div className="flex items-center gap-2 mt-1 text-[10px] text-stone-450 font-medium">
                            <span>📅 {formattedDate}</span>
                            {evt.location && <span className="truncate max-w-[150px]">📍 {evt.location}</span>}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {hasImported ? (
                          <span className="bg-emerald-50 text-emerald-700 border border-emerald-150 px-2.5 py-1 rounded-xl text-[10px] font-bold flex items-center gap-1 select-none">
                            <Check className="w-3 h-3" />
                            已匯入島嶼
                          </span>
                        ) : (
                          <button
                            onClick={() => handleImportToTask(evt)}
                            className="bg-stone-50 hover:bg-emerald-55 hover:text-white border border-stone-200 hover:border-emerald-600 text-stone-700 px-3 py-1.5 rounded-xl text-[10px] font-extrabold transition cursor-pointer shadow-sm"
                          >
                            🌱 匯入至任務
                          </button>
                        )}
                        {evt.htmlLink && (
                          <a
                            href={evt.htmlLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 text-stone-400 hover:text-stone-750 transition"
                            title="在大視窗中開啟 Google 原始日曆網頁"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT: Quick Event Schedulers / Focus Planners */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-sm space-y-4">
              <h4 className="text-sm font-bold text-stone-850 flex items-center gap-1.5">
                <CalendarPlus className="w-4 h-4 text-[#4285F4]" />
                快速安排專注計畫
              </h4>
              <p className="text-[10.5px] text-stone-450">
                提早在實體 Google 日曆內進行時段卡位，這是一套對抗分心的高效儀式。
              </p>

              <form onSubmit={triggerCreateEventWithConfirmation} className="space-y-3.5 text-xs">
                <div>
                  <label className="text-[9.5px] font-bold text-stone-450 font-mono block mb-1">
                    計畫目標 (例如：讀三章英文教材、重構 TypeScript 程式...)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="請輸入計畫目標"
                    value={newSummary}
                    onChange={(e) => setNewSummary(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-850 focus:outline-none focus:bg-white focus:border-stone-400 font-semibold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9.5px] font-bold text-stone-450 font-mono block mb-1">日期</label>
                    <input
                      type="date"
                      required
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-1.5 focus:outline-none font-mono font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-[9.5px] font-bold text-stone-450 font-mono block mb-1">開始時間</label>
                    <input
                      type="time"
                      required
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-1.5 focus:outline-none font-mono font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[9.5px] font-bold text-stone-450 font-mono block mb-1">
                    預定持續時間: <span className="font-extrabold text-[#3F6253]">{newDuration} 分鐘</span>
                  </label>
                  <input
                    type="range"
                    min="10"
                    max="180"
                    step="5"
                    value={newDuration}
                    onChange={(e) => setNewDuration(Number(e.target.value))}
                    className="w-full accent-[#3F6253] cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] text-stone-400 font-mono font-bold mt-1">
                    <span>10 mins</span>
                    <span>25 mins (Pomodoro)</span>
                    <span>60 mins</span>
                    <span>180 mins</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isCreatingEvent || !newSummary.trim()}
                  className="w-full bg-[#3F6253] hover:bg-[#2e473c] text-white py-2 rounded-xl text-xs font-bold shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  排入我的 Google 行事曆
                </button>
              </form>
            </div>
            
            {/* Aesthetic Guideline Tip Box */}
            <div className="bg-[#F5EFEB] border border-stone-200 rounded-3xl p-5 text-left text-stone-650">
              <span className="text-sm block">💡</span>
              <h5 className="text-[11px] font-bold text-stone-800 mt-1.5">什麼是「日曆互聯轉換」？</h5>
              <p className="text-[10px] text-stone-500 mt-1 leading-relaxed">
                島民可以利用此卡片將在辦公室或學校預定的 Google 學習會議導回島嶼，專注時系統能將該事項與植物水分、濕度以及守宮的日常繁育綁定；真正做到把生命過程寫意地呈現在生態玻璃瓶中。
              </p>
            </div>
          </div>

        </div>
      )}

      {/* Explicit Mutating Confirmation Modal (MANDATORY Guideline Check) */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 select-none">
          <div className="bg-white border border-stone-250 rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-xl animate-fade-in text-left">
            <div className="text-3xl">⚠️</div>
            <div>
              <h4 className="text-sm font-extrabold text-stone-850">連動寫入確認 / Write Permission</h4>
              <p className="text-xs text-stone-500 leading-relaxed mt-1.5">
                您正授權系統將計畫事件名為<b>「{newSummary}」</b>，排寫至您的真實 Google 日曆帳號中（行事曆：primary）。對此操作有信心嗎？
              </p>
            </div>
            <div className="flex justify-end gap-2 text-xs pt-1">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="bg-stone-100 hover:bg-stone-200 text-stone-700 px-4 py-2 rounded-xl font-bold transition cursor-pointer"
              >
                取消 Cancel
              </button>
              <button
                onClick={handleCreateCalendarEvent}
                disabled={isCreatingEvent}
                className="bg-[#3F6253] hover:bg-[#2a4539] text-white px-4 py-2 rounded-xl font-bold transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                {isCreatingEvent ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                確定同步
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
