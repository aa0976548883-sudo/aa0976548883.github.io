import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialization helper to avoid crash when GEMINI_API_KEY is absent
let aiInstance: GoogleGenAI | null = null;
function getAi(): GoogleGenAI | null {
  if (!process.env.GEMINI_API_KEY) {
    return null;
  }
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiInstance;
}

// 1. AI Task Nano-Decomposition Endpoint
app.post("/api/gemini/decompose", async (req, res) => {
  const { title, details, priority } = req.body;
  if (!title) {
    return res.status(400).json({ error: "Task title is required" });
  }

  const ai = getAi();
  if (!ai) {
    // Elegant hardcoded fallback generator
    const steps = [
      `開頭寫下第一句話或名稱 (${title})`,
      "花 3 分鐘蒐集與整理相關資料或開立空白頁面",
      "設定小鬧鐘，不做多，持續專注 5 分鐘即可",
      "回報一個小步驟完成，給予自己喝杯水的休息"
    ];
    return res.json({ steps });
  }

  try {
    const prompt = `你是一個溫和、無壓力的輔助大師。使用者正面臨以下待辦項目的拖延焦慮：
項目名稱: "${title}"
細節與類別: "${details || "無"}"
優先程度與壓力源: "${priority || "stable"}"

請將這個大任務拆解成 3-5 個「極度微型、微不足道、起步門檻低、毫無壓力」的精細小步驟（微步驟）。
例如不要寫「寫完一萬字報告」，而是「打開 Word 打上標題、寫下兩句最基本的想法、花兩分鐘查找一篇文章」。
請以繁體中文 (Traditional Chinese) 回傳，避免任何命令口气或繁重的KPI，而是溫柔療癒的陪伴。`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            steps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3-5 ultra-tiny, stress-free step descriptions in Traditional Chinese",
            }
          },
          required: ["steps"],
        },
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json({ steps: parsed.steps || [] });
  } catch (error: any) {
    console.error("Gemini decompose error:", error);
    res.status(500).json({ error: "Decompose failed. Please try again soon." });
  }
});

// 2. AI World Observer Endpoint
app.post("/api/gemini/observe", async (req, res) => {
  const { moodLogs, tasks, focusSeconds, stability, theme } = req.body;

  const ai = getAi();
  if (!ai) {
    // Cozy static fallback rules
    return res.json({
      analysis: "微風拂過這座靜謐的庇護所。有些繁瑣的迷霧升起，但生息正穩定運行中。",
      humidityTip: "生態系濕度正常。偶爾能嗅到林間淡淡的泥土芬芳。",
      stabilityTip: "生態穩定度持平。陪伴生物也在一旁安詳地呼吸著。",
      prediction: "接下來可能會有一波思緒亂流，建議不要積壓多項工作。",
      recommendation: "normal",
      suggestedSteps: ["跟隨一旁的呼吸氣泡，進行 1 分鐘的深呼吸調節", "整理桌面，稍微活動一下筋骨"]
    });
  }

  try {
    const serializedMoods = JSON.stringify(moodLogs || []);
    const serializedTasks = JSON.stringify(tasks || []);

    const prompt = `你是一個名為「生息 Ecosphere」的生態管理系統中的『世界觀察者 (AI World Observer)』。
你的任務是將使用者的生活壓力、專注情況與情緒，以『生態系狀態』這種極富呼吸感、間接的氣候比喻回饋給使用者。

請遵守核心原則：
1. 不要直白暴露情緒分析（例如絕對不能說「你很焦慮」/「你任務拖延很多所以有壓力」）。
2. 將負面狀態映射為生態景觀轉變，例如：
   - 任務積壓 -> 「霧氣最近有些濃密，能見度稍低，需要一點微風把壓迫感帶走」
   - 熬夜/深夜活躍 -> 「夜間的微光比平常微弱，陪伴的小精靈似乎想提早小憩」
   - 情緒低落、壓力指數高 -> 「最近環境表面有些乾燥，泥土的鎖水度微降」
   - 穩定專注 -> 「小憩後的水流很清澈，植物的孢子正在滋滋伸展」
3. 提供富有生命力且語氣溫柔、安靜、極富療癒感的短文分析。
4. 針對現狀給予 1-2 個極低干涉的柔性建議（例如：降低目標、微型任務、或進行呼吸休息）。

目前使用者的最新資料：
- 專注總秒數: ${focusSeconds} 秒
- 安定穩定度 (0-100): ${stability}%
- 學習探索景觀主題: ${theme || "森林"}
- 情緒紀錄 (最近幾筆): ${serializedMoods}
- 任務清單 (待辦與完成情況): ${serializedTasks}

請回傳符合以下 Response Schema 的 JSON 結構：
- analysis: (繁體中文) 以生態比喻對整體庇護所氛圍進行 80-120 字的療癒敘述。
- humidityTip: (繁體中文) 針對濕度/水汽狀態的比喻，例如「大氣濕度回歸穩定細流」等。
- stabilityTip: (繁體中文) 針對穩定度/生物狀態的比喻，例如「生物似乎找到了舒適的藏身處歇息」。
- prediction: (繁體中文) 對接下來可能的微壓力或緊繃進行貼心提醒（依然用氣候比喻，例如：即將進入稍微乾燥期，建議減輕過載）。
- recommendation: 必須是 'nano' (建議開啟微型任務)、'rest' (建議關閉目標、進入休息恢復模式) 或 'normal' (持續探索) 之一。
- suggestedSteps: (繁體中文) 一個包含 2 個療癒、精巧微型休假行動的 Array。`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysis: { type: Type.STRING },
            humidityTip: { type: Type.STRING },
            stabilityTip: { type: Type.STRING },
            prediction: { type: Type.STRING },
            recommendation: {
              type: Type.STRING,
              enum: ["nano", "rest", "normal"],
            },
            suggestedSteps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ["analysis", "humidityTip", "stabilityTip", "prediction", "recommendation", "suggestedSteps"],
        },
      }
    });

    const bodyText = response.text || "{}";
    res.json(JSON.parse(bodyText));
  } catch (error: any) {
    console.error("Gemini observe error:", error);
    res.status(500).json({ error: "Observation update failed." });
  }
});

// Vite middleware implementation as requested
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Ecosphere Fullstack Server running at http://localhost:${PORT}`);
  });
}

startServer();
