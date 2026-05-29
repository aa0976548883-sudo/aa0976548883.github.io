import React, { useState } from 'react';
import { Send, Sparkles, Loader2, MessageSquare } from 'lucide-react';

interface Message {
  sender: 'ai' | 'user';
  text: string;
  time: string;
}

interface AiChatProps {
  onSuggestAction: (action: string) => void;
}

export default function AiChat({ onSuggestAction }: AiChatProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'ai',
      text: '看起來你今天有點累了呢，要不要先休息一下，喝杯溫水再繼續？',
      time: '14:20',
    },
    {
      sender: 'user',
      text: '我今天效率好差，覺得壓力好大...',
      time: '14:21',
    },
    {
      sender: 'ai',
      text: '沒關係的，生態偶爾也會失去平衡，我也會陪你一起調整的！要不要先做一件微小的事情來建立你的小成就感？例如先寫一個標題，或者是閉眼深呼吸幾秒鐘？',
      time: '14:22',
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const predefinedReplies = [
    "任何焦慮在我們守宮慢條斯理的擺尾前，都會悄悄被微風吹散的喔。慢下來吧。",
    "聽到了你內心的落葉聲，今天我們就將難度調低，只看眼前這一小步就好了唷。",
    "你做得很棒了。別忘了生態缸裡的綠葉與我都在看著你前進！喝口水，我一直陪著你。",
    "專注就像呼吸，吸氣時吸入能量，呼氣時放掉期望。我們現在只專注五分鐘好嗎？"
  ];

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isLoading) return;

    const userMsg: Message = {
      sender: 'user',
      text: inputText.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    const prompt = inputText.trim();
    setInputText('');
    setIsLoading(true);

    // Call server-side Gemini to formulate a cute stress-free gecko response!
    try {
      const response = await fetch('/api/gemini/decompose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `解憂對話: ${prompt}`,
          details: "使用者與陪伴小守宮聊聊生活學業上的沉重感，守宮用溫潤、去焦慮的生物擬人語氣開導他",
          priority: 'stable',
        }),
      });
      const data = await response.json();
      
      let aiText = "";
      if (data.steps && data.steps.length > 0) {
        aiText = `你可以試著做這些無痛的小小起步：${data.steps.slice(0, 2).join('，')}。慢慢來，我在這陪你。`;
      } else {
        // Fallback predefine
        aiText = predefinedReplies[Math.floor(Math.random() * predefinedReplies.length)];
      }

      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: aiText,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }
      ]);
    } catch (err) {
      console.error("AI companion chat error, using cozy fallback", err);
      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          {
            sender: 'ai',
            text: predefinedReplies[Math.floor(Math.random() * predefinedReplies.length)],
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          }
        ]);
      }, 800);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShortcutClick = (text: string) => {
    setInputText(text);
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm flex flex-col h-full hover:shadow-md transition-all duration-300">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-stone-100 pb-3 mb-4 select-none">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-stone-100 flex items-center justify-center text-xl shadow-inner select-none">
            🦎
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-semibold text-stone-850">AI 蜥寶</h3>
              <span className="text-[9px] font-mono bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-100 font-bold">
                信賴度 86%
              </span>
            </div>
            <p className="text-[10px] text-stone-400">心靈陪伴守護中...</p>
          </div>
        </div>
        <button className="text-stone-400 hover:text-stone-600 transition-colors p-1">
          <MessageSquare className="w-4 h-4" />
        </button>
      </div>

      {/* Messages Window */}
      <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 max-h-[320px] min-h-[220px] pb-3 text-xs leading-relaxed transition-all">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div className="flex items-center gap-1 mb-1">
              <span className="text-[9px] text-stone-400 font-mono">{msg.time}</span>
              <span className="text-[9px] font-semibold text-stone-500">
                {msg.sender === 'user' ? '雨愚' : 'AI 蜥寶'}
              </span>
            </div>
            <div
              className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl shadow-sm ${
                msg.sender === 'user'
                  ? 'bg-emerald-700 text-white rounded-tr-none'
                  : 'bg-stone-50 text-stone-700 border border-stone-200/50 rounded-tl-none'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 text-stone-450 italic pl-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
            <span>蜥寶咬尾沉思中...</span>
          </div>
        )}
      </div>

      {/* Shortcuts helper */}
      <div className="flex gap-1.5 overflow-x-auto py-2 mb-2 pointer-events-auto">
        <button
          onClick={() => handleShortcutClick('我今天效率好差...')}
          className="text-[10px] text-stone-500 bg-stone-100 hover:bg-stone-200 border border-stone-200 px-2 py-1 rounded-full transition whitespace-nowrap cursor-pointer"
        >
          我今天效率好差
        </button>
        <button
          onClick={() => handleShortcutClick('好不容易讀完一個段落了！')}
          className="text-[10px] text-stone-500 bg-stone-100 hover:bg-stone-200 border border-stone-200 px-2 py-1 rounded-full transition whitespace-nowrap cursor-pointer"
        >
          我讀完了！
        </button>
        <button
          onClick={() => handleShortcutClick('我覺得快被壓垮了...')}
          className="text-[10px] text-stone-500 bg-stone-100 hover:bg-stone-200 border border-stone-200 px-2 py-1 rounded-full transition whitespace-nowrap cursor-pointer"
        >
          快被壓垮了
        </button>
      </div>

      {/* Input controls form */}
      <form onSubmit={handleSendMessage} className="flex gap-2 relative mt-1">
        <input
          type="text"
          placeholder="輸入想對蜥寶說的話..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          className="flex-1 bg-stone-50 border border-stone-200 text-stone-850 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-stone-400 placeholder:text-stone-400"
        />
        <button
          type="submit"
          disabled={!inputText.trim() || isLoading}
          className="bg-emerald-700 hover:bg-emerald-800 disabled:bg-stone-200 text-white p-2 rounded-xl border border-emerald-800/20 flex items-center justify-center transition-all cursor-pointer shadow"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
