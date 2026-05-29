import React, { useState } from 'react';
import { Task, TaskPriority, SubTask } from '../types';
import { Plus, Trash2, CheckCircle2, Sparkles, Loader2, ListChecks, Calendar, AlertTriangle, ArrowRight, Clock } from 'lucide-react';

interface TaskManagerProps {
  tasks: Task[];
  onAddTask: (task: Task) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onToggleSubTask: (taskId: string, subTaskId: string) => void;
  onInjectSubTasks: (taskId: string, steps: string[]) => void;
  onCustomFocusRequest?: (minutes: number) => void;
  compact?: boolean;
}

export default function TaskManager({
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onToggleSubTask,
  onInjectSubTasks,
  onCustomFocusRequest,
  compact = false,
}: TaskManagerProps) {
  // --- Standard Task Creators ---
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('stable');
  const [category, setCategory] = useState('學習');
  const [subTaskText, setSubTaskText] = useState('');
  const [tempSubtasks, setTempSubtasks] = useState<string[]>([]);
  
  // --- Selected Task details inspector ---
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(tasks[0]?.id || null);

  // --- States for AI decomposition ---
  const [decomposingTaskId, setDecomposingTaskId] = useState<string | null>(null);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [activeSuggestionTask, setActiveSuggestionTask] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  const activeTask = tasks.find(t => t.id === selectedTaskId) || tasks[0] || null;

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const newTask: Task = {
      id: 'task_' + Date.now(),
      title: title.trim(),
      dueDate: dueDate || undefined,
      priority,
      category,
      subTasks: tempSubtasks.map((text, idx) => ({
        id: `sub_${Date.now()}_${idx}`,
        text,
        completed: false,
      })),
      completed: false,
      createdAt: new Date().toISOString(),
    };

    onAddTask(newTask);
    setSelectedTaskId(newTask.id); // Inspector auto-selects newly created task
    setTitle('');
    setDueDate('');
    setPriority('stable');
    setTempSubtasks([]);
  };

  const handleAddTempSubtask = () => {
    if (!subTaskText.trim()) return;
    setTempSubtasks([...tempSubtasks, subTaskText.trim()]);
    setSubTaskText('');
  };

  // Trigger sever-side Gemini decomposition
  const handleAiDecompose = async (taskTitle: string, taskCategory: string, taskId?: string) => {
    setIsAiLoading(true);
    if (taskId) {
      setDecomposingTaskId(taskId);
    } else {
      setDecomposingTaskId('new_task');
    }

    try {
      const response = await fetch('/api/gemini/decompose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: taskTitle,
          details: `Category: ${taskCategory}`,
          priority: priority,
        }),
      });
      const data = await response.json();
      if (data.steps && data.steps.length > 0) {
        setAiSuggestions(data.steps);
        if (taskId) {
          setActiveSuggestionTask(taskId);
        } else {
          setActiveSuggestionTask('new_task');
        }
      } else {
        throw new Error("No steps received");
      }
    } catch (err) {
      console.error('AI decompose failed, falling back', err);
      // Fallback
      setAiSuggestions([
        '開頭寫第一個字或名稱',
        '花 3 分鐘蒐集與整理相關資料',
        '設定小鬧鐘，不做多，持續專專做 5 分鐘'
      ]);
      if (taskId) {
        setActiveSuggestionTask(taskId);
      } else {
        setActiveSuggestionTask('new_task');
      }
    } finally {
      setIsAiLoading(false);
    }
  };

  const applySuggestionsToTask = (taskId: string) => {
    if (taskId === 'new_task') {
      setTempSubtasks([...tempSubtasks, ...aiSuggestions]);
    } else {
      onInjectSubTasks(taskId, aiSuggestions);
    }
    setAiSuggestions([]);
    setActiveSuggestionTask(null);
    setDecomposingTaskId(null);
  };

  const handleFocusClick = (timeMins: number) => {
    if (onCustomFocusRequest) {
      onCustomFocusRequest(timeMins);
    } else {
      alert(`以專注模式鎖定此項任務： ${timeMins}分鐘！可在右側專注鐘中啟動。`);
    }
  };

  // Grouping tasks for Priority Urgent Lanes
  const highPriorityTasks = tasks.filter(t => t.priority === 'high');
  const mediumPriorityTasks = tasks.filter(t => t.priority === 'medium');
  const stablePriorityTasks = tasks.filter(t => t.priority === 'stable');

  return (
    <div className={`grid grid-cols-1 ${compact ? '' : 'xl:grid-cols-2'} gap-6 w-full`}>
      
      {/* COLUMN 1: Urgency sorted buckets ("任務列表 - 依緊急程度") */}
      <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between">
        <div className="select-none">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3 mb-4">
            <h3 className="text-sm font-bold text-stone-850 flex items-center gap-2">
              <ListChecks className="w-4 h-4 text-emerald-700" />
              任務列表 (依緊迫程度)
            </h3>
            <span className="text-[10px] bg-stone-50 border border-stone-250 px-2 py-0.5 rounded-full text-stone-500 font-mono font-semibold">
              未完成: {tasks.filter(t => !t.completed).length} 件
            </span>
          </div>

          {/* Quick inline task creator */}
          <form onSubmit={handleCreateTask} className="space-y-3 bg-stone-50/50 p-3.5 border border-stone-200 rounded-xl mb-4 text-xs">
            <div>
              <span className="text-[9px] font-mono font-bold text-stone-400 block mb-1">任務名稱 (讓你想拖延的事情)</span>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="例如：寫專題報告初稿..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="flex-1 bg-white border border-stone-200 text-stone-850 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-stone-450"
                />
                {title.trim().length > 2 && (
                  <button
                    type="button"
                    onClick={() => handleAiDecompose(title, category)}
                    disabled={isAiLoading}
                    className="bg-emerald-50 hover:bg-emerald-100/80 text-emerald-700 text-[10px] font-semibold px-2 rounded-lg border border-emerald-150 flex items-center gap-1 transition"
                  >
                    {isAiLoading && decomposingTaskId === 'new_task' ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3 text-emerald-600" />
                    )}
                    AI 拆解
                  </button>
                )}
              </div>
            </div>

            {/* Configs */}
            <div className={`grid ${compact ? 'grid-cols-1 gap-2' : 'grid-cols-3 gap-1.5'}`}>
              <div>
                <span className="text-[9px] font-mono font-bold text-stone-400 block mb-1">壓力程度</span>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="w-full bg-white border border-stone-200 text-stone-605 text-[10px] rounded px-1.5 py-1 focus:outline-none"
                >
                  <option value="stable">安定 (舒緩微風)</option>
                  <option value="medium">中等 (日常前進)</option>
                  <option value="high">高壓 (挑戰等級)</option>
                </select>
              </div>
              <div>
                <span className="text-[9px] font-mono font-bold text-stone-400 block mb-1">主題領域</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-white border border-stone-200 text-stone-605 text-[10px] rounded px-1.5 py-1 focus:outline-none"
                >
                  <option value="學習">學習</option>
                  <option value="家務">家務</option>
                  <option value="重啟">身心放假</option>
                  <option value="社交">社交</option>
                  <option value="其他">其他</option>
                </select>
              </div>
              <div>
                <span className="text-[9px] font-mono font-bold text-stone-400 block mb-1">截止日期</span>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full bg-white border border-stone-200 text-stone-605 text-[10px] rounded px-1.5 py-0.5 focus:outline-none font-mono"
                />
              </div>
            </div>

            {/* Temporary quick step additions */}
            <div>
              <span className="text-[9px] font-mono font-bold text-stone-400 block mb-1">自訂子步驟 ({tempSubtasks.length})</span>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="添加具體的一步..."
                  value={subTaskText}
                  onChange={(e) => setSubTaskText(e.target.value)}
                  className="flex-1 bg-white border border-stone-200 text-stone-850 text-[10.5px] rounded px-2 py-1 focus:outline-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTempSubtask();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={handleAddTempSubtask}
                  className="bg-stone-200 hover:bg-stone-300 text-stone-650 font-semibold text-[10px] px-2.5 rounded-lg border border-stone-300 transition"
                >
                  添加
                </button>
              </div>

              {/* Temp Subtask checklist renderer */}
              {tempSubtasks.length > 0 && (
                <div className="mt-1.5 space-y-1.5 max-h-[85px] overflow-y-auto pr-1">
                  {tempSubtasks.map((step, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-white px-2 py-0.5 rounded border border-stone-200 text-[10.5px] text-stone-600">
                      <span className="truncate">{idx + 1}. {step}</span>
                      <button
                        type="button"
                        onClick={() => setTempSubtasks(tempSubtasks.filter((_, i) => i !== idx))}
                        className="text-stone-400 hover:text-rose-600 transition"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Injected steps inside builder view */}
            {activeSuggestionTask === 'new_task' && aiSuggestions.length > 0 && (
              <div className="bg-emerald-50/50 border border-emerald-150 p-2.5 rounded-xl space-y-1.5 mt-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-emerald-800 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    AI 拆解極簡無痛微步驟：
                  </span>
                  <button
                    type="button"
                    onClick={() => applySuggestionsToTask('new_task')}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-[9px] px-2 py-0.5 rounded-lg font-bold"
                  >
                    直接引用
                  </button>
                </div>
                <div className="space-y-1 text-[10px] text-stone-605 italic">
                  {aiSuggestions.map((st, idx) => (
                    <p key={idx}>0{idx+1}. {st}</p>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={!title.trim()}
              className="w-full bg-emerald-700 hover:bg-emerald-800 disabled:bg-stone-200 disabled:text-stone-400 text-white text-xs py-2 rounded-xl font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              寫入生活印記 (增添代辦)
            </button>
          </form>

          {/* Core Urgency Categorized lanes */}
          <div className="space-y-4 max-h-[340px] overflow-y-auto pr-1">
            {[
              { id: 'high', title: '高優先度 — 挑戰等級 🔥', list: highPriorityTasks, style: 'border-l-4 border-l-rose-500 bg-rose-50/10' },
              { id: 'medium', title: '中優先度 — 日常前進 ⚡', list: mediumPriorityTasks, style: 'border-l-4 border-l-amber-500 bg-amber-50/10' },
              { id: 'stable', title: '低優先度 — 舒緩微風 🌿', list: stablePriorityTasks, style: 'border-l-4 border-l-emerald-500 bg-emerald-50/10' }
            ].map((lane) => (
              <div key={lane.id} className={`rounded-xl border border-stone-200/80 p-3 ${lane.style}`}>
                <span className="text-[10px] font-bold text-stone-500 uppercase tracking-widest">{lane.title}</span>
                {lane.list.length === 0 ? (
                  <p className="text-[11px] text-stone-400 italic mt-1.5 pl-1.5">此優先級無事項，身心清幽狀態中。</p>
                ) : (
                  <div className="space-y-2 mt-2">
                    {lane.list.map((task) => (
                      <div
                        key={task.id}
                        onClick={() => setSelectedTaskId(task.id)}
                        className={`flex items-start justify-between gap-3 p-2 rounded-lg border transition ${
                          selectedTaskId === task.id
                            ? 'bg-stone-100 border-stone-400 shadow-sm'
                            : 'bg-white border-stone-150 hover:border-stone-300'
                        } cursor-pointer`}
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleTask(task.id);
                            }}
                            className="p-0.5 text-stone-400 hover:text-emerald-700 transition"
                          >
                            <CheckCircle2 className={`w-4 h-4 ${task.completed ? 'text-emerald-600 fill-emerald-100' : 'text-stone-300'}`} />
                          </button>
                          <div className="min-w-0">
                            <p className={`text-xs font-semibold ${task.completed ? 'line-through text-stone-400' : 'text-stone-850'}`}>
                              {task.title}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1 font-mono text-[9px] text-stone-400">
                              <span className="bg-stone-50 border border-stone-200 px-1 py-0.5 rounded font-sans text-[8px]">
                                {task.category}
                              </span>
                              {task.dueDate && <span>⏱️ 截止: {task.dueDate}</span>}
                            </div>
                          </div>
                        </div>

                        {/* Fast delete */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteTask(task.id);
                          }}
                          className="text-stone-400 hover:text-rose-600 transition p-0.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* COLUMN 2: Task detail pane inspector ("任務詳情") */}
      <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between">
        {activeTask ? (
          <div className="select-none flex flex-col h-full justify-between">
            <div>
              <div className="flex items-center gap-2 border-b border-stone-100 pb-3 mb-4">
                <span className="bg-stone-100 border border-stone-200/80 px-2 py-0.5 rounded-full text-[10px] text-stone-505 font-medium">
                  任務細節
                </span>
                <span className="text-stone-300">|</span>
                <span className="text-[10px] text-stone-404">Task Ledger Inspector</span>
              </div>

              {/* Title Section */}
              <div className="space-y-2 mb-4.5">
                <h4 className="text-sm font-bold text-stone-850 leading-relaxed bg-stone-50 p-3 rounded-xl border border-stone-150">
                  {activeTask.title}
                </h4>
                <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-mono text-stone-405">
                  <span className="bg-[#3F6253] text-white px-2 py-0.5 rounded font-sans font-bold">
                    類別: {activeTask.category}
                  </span>
                  {activeTask.dueDate && (
                    <span className="flex items-center gap-1 text-rose-600 font-semibold bg-rose-50 px-2 py-0.5 rounded">
                      <Calendar className="w-3 h-3" /> {activeTask.dueDate} 截止
                    </span>
                  )}
                  <span className={`px-2 py-0.5 rounded border ${
                    activeTask.priority === 'high' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                    activeTask.priority === 'medium' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                    'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}>
                    壓力: {activeTask.priority === 'high' ? '高壓' : activeTask.priority === 'medium' ? '中等' : '安定'}
                  </span>
                </div>
              </div>

              {/* Injected checklist / subtasks progress */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                    子任務進度 ({activeTask.subTasks.filter(s => s.completed).length} / {activeTask.subTasks.length})
                  </span>
                  {!activeTask.completed && (
                    <button
                      type="button"
                      onClick={() => handleAiDecompose(activeTask.title, activeTask.category, activeTask.id)}
                      disabled={isAiLoading}
                      className="text-[10.5px] text-emerald-700 border border-emerald-200 hover:bg-emerald-50 font-semibold px-2 py-0.5 rounded-lg flex items-center gap-1 transition-all cursor-pointer"
                    >
                      {isAiLoading && decomposingTaskId === activeTask.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Sparkles className="w-3 h-3" />
                      )}
                      無痛微步驟拆解 
                    </button>
                  )}
                </div>

                {/* Subtask checkboxes list */}
                {activeTask.subTasks.length === 0 ? (
                  <div className="text-center py-7 border border-dashed border-stone-250 rounded-xl select-none">
                    <span className="text-[10.5px] text-stone-400 block mb-0.5">尚未拆解子任務</span>
                    <span className="text-xs text-stone-355 italic">可以點選「AI 無痛微步驟拆解」進行極精緻的小落底</span>
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                    {activeTask.subTasks.map((sub) => (
                      <div
                        key={sub.id}
                        onClick={() => onToggleSubTask(activeTask.id, sub.id)}
                        className="flex items-center justify-between bg-stone-50/50 p-2 rounded-lg border border-stone-150 hover:bg-stone-50 cursor-pointer text-xs"
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <div className={`w-4 h-4 rounded border flex items-center justify-center ${sub.completed ? 'bg-emerald-700 border-emerald-700 text-white font-bold' : 'border-stone-300'}`}>
                            {sub.completed && '✓'}
                          </div>
                          <span className={`truncate leading-snug font-medium ${sub.completed ? 'line-through text-stone-400' : 'text-stone-650'}`}>
                            {sub.text}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* AI Suggestion box during interaction with active target */}
              {activeSuggestionTask === activeTask.id && aiSuggestions.length > 0 && (
                <div className="mt-4 bg-emerald-50 border border-emerald-150 p-3 rounded-xl space-y-2 animate-fade-in text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-800 flex items-center gap-1 select-none">
                      <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                      這件事情沒有想像中的困難，我們可以這樣無痛開始：
                    </span>
                    <button
                      onClick={() => applySuggestionsToTask(activeTask.id)}
                      className="bg-[#3F6253] hover:bg-emerald-805 text-white text-[10px] px-2 py-0.5 rounded font-bold"
                    >
                      採納入子任務
                    </button>
                  </div>
                  <div className="space-y-1 text-stone-605 italic pl-1 leading-snug">
                    {aiSuggestions.map((st, idx) => (
                      <p key={idx}>0{idx+1}. {st}</p>
                    ))}
                  </div>
                </div>
              )}

              {/* Static customized smart feedback */}
              <div className="mt-4 p-3 bg-stone-50 border border-stone-200 rounded-xl select-none leading-relaxed text-[11px] text-stone-500">
                <span className="font-bold text-stone-700 block mb-0.5">💡 護理與壓力提示：</span>
                過重的事務是大海，我們不是游一次就能過去，而是享受每一次的划水。請優先鎖定一個最迷你的子步驟。這項任務需要約 90 分鐘的時間，可以分 3 次專注段落。
              </div>
            </div>

            <div className={`pt-4 border-t border-stone-100 flex ${compact ? 'flex-col gap-2' : 'flex-row gap-2'} w-full mt-4 select-none`}>
              <button
                type="button"
                onClick={() => handleFocusClick(25)}
                className="flex-1 bg-stone-100 hover:bg-stone-200 text-stone-700 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5 text-stone-500" />
                25分番茄
              </button>
              <button
                type="button"
                onClick={() => handleFocusClick(90)}
                className="flex-[2] bg-[#3F6253] hover:bg-[#2d463b] text-white py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow"
              >
                <Sparkles className="w-3.5 h-3.5" />
                開始專注 (90分鐘)
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center py-20 select-none">
            <span className="text-xs text-stone-400 block mb-1">未選中目標項目</span>
            <span className="text-sm italic text-stone-355 font-light">世間紛擾，此刻心靈歸於安祥</span>
          </div>
        )}
      </div>
    </div>
  );
}
