import React, { useState, useEffect } from 'react';
import { Task, MoodLog, EcosphereState, EcosphereScene, CompanionCreature, AdventureTheme } from './types';
import EcosphereDisplay from './components/EcosphereDisplay';
import TaskManager from './components/TaskManager';
import FocusTimer from './components/FocusTimer';
import MoodLogger from './components/MoodLogger';
import AiObserver from './components/AiObserver';
import LoungeRoom from './components/LoungeRoom';
import AiChat from './components/AiChat';
import { Sparkles, Compass, AlertCircle, RefreshCw, Star, Info, LayoutDashboard, ListChecks, Timer, Heart, MessagesSquare, Smile, Users, BookOpen, Settings, Trophy, AlertTriangle, Calendar } from 'lucide-react';
import { auth, db, signOut, GoogleAuthProvider, googleProvider, signInWithPopup, onAuthStateChanged, handleFirestoreError, OperationType } from './firebase';
import { doc, setDoc, updateDoc, deleteDoc, collection, onSnapshot, getDoc } from 'firebase/firestore';
import GoogleCalendar from './components/GoogleCalendar';

export default function App() {
  // --- Firebase User Sessions ---
  const [user, setUser] = useState<any | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [userProfile, setUserProfile] = useState<any | null>(null);

  // --- Real-time Collections synced to DB ---
  const [tasks, setTasks] = useState<Task[]>([]);
  const [moodLogs, setMoodLogs] = useState<MoodLog[]>([]);
  const [focusSeconds, setFocusSeconds] = useState<number>(0);
  const [isRestMode, setIsRestMode] = useState<boolean>(false);
  const [ecosphere, setEcosphere] = useState<EcosphereState>({
    scene: 'forest',
    companion: 'gecko',
    stage: 'recovery',
    stability: 78,
    plantGrowth: 40,
    humidity: 60,
    activeTheme: 'art',
    unlockedCreatures: ['gecko', 'treefrog'],
    unlockedScenes: ['forest', 'rainforest', 'desert', 'night']
  });


  // --- Active Tab for Left Sidebar ---
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  // Google Calendar access token cached in-memory
  const [calendarToken, setCalendarToken] = useState<string | null>(null);

  // Cross-component synchronizer: when task details launch customizable focus (e.g. 90 minutes)
  const [presetFocusMins, setPresetFocusMins] = useState<number>(25);

  // Speech bubble
  const [critterSpeech, setCritterSpeech] = useState<string>('守宮正靠在溫暖的暖石上曬微光。輕戳我來看看今天我對你的心靈反饋。');
  const [unlockNotification, setUnlockNotification] = useState<string | null>(null);

  // --- Firebase User Profile & Real-time Listeners ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        const userRef = doc(db, 'users', currentUser.uid);
        try {
          const snapshot = await getDoc(userRef);
          const expectedRole = currentUser.email === 'aa0976548883@gmail.com' ? 'admin' : 'user';
          
          if (!snapshot.exists()) {
            const initialProfile = {
              uid: currentUser.uid,
              displayName: currentUser.displayName || '生態島民',
              email: currentUser.email || '',
              role: expectedRole,
              focusSeconds: 0,
              isRestMode: false,
              ecosphere: {
                scene: 'forest',
                companion: 'gecko',
                stage: 'recovery',
                stability: 78,
                plantGrowth: 40,
                humidity: 60,
                activeTheme: 'art',
                unlockedCreatures: ['gecko', 'treefrog'],
                unlockedScenes: ['forest', 'rainforest', 'desert', 'night']
              },
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            };
            await setDoc(userRef, initialProfile);
            setUserProfile(initialProfile);
          } else {
            const currentData = snapshot.data();
            if (currentData && currentData.role !== expectedRole) {
              await updateDoc(userRef, { 
                role: expectedRole, 
                updatedAt: new Date().toISOString() 
              });
              currentData.role = expectedRole;
            }
            setUserProfile(currentData);
          }
        } catch (error) {
          const expectedRole = currentUser.email === 'aa0976548883@gmail.com' ? 'admin' : 'user';
          if (error instanceof Error && error.message.toLowerCase().includes('offline')) {
            console.warn("Firestore is offline. Loading cached offline profile...", error);
          } else {
            console.warn("Error creating or updating profile, falling back to local storage:", error);
          }
          
          let profile = null;
          try {
            const localProfileStr = localStorage.getItem(`profile_${currentUser.uid}`);
            if (localProfileStr) {
              profile = JSON.parse(localProfileStr);
            }
          } catch (e) {
            console.warn("Failed to parse cached profile", e);
          }

          if (!profile) {
            profile = {
              uid: currentUser.uid,
              displayName: currentUser.displayName || '生態島民',
              email: currentUser.email || '',
              role: expectedRole,
              focusSeconds: 0,
              isRestMode: false,
              ecosphere: {
                scene: 'forest',
                companion: 'gecko',
                stage: 'recovery',
                stability: 78,
                plantGrowth: 40,
                humidity: 60,
                activeTheme: 'art',
                unlockedCreatures: ['gecko', 'treefrog'],
                unlockedScenes: ['forest', 'rainforest', 'desert', 'night']
              },
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            };
          } else {
            profile.role = expectedRole;
          }
          setUserProfile(profile);
          if (profile.ecosphere) {
            setEcosphere(profile.ecosphere);
          }
          if (typeof profile.focusSeconds === 'number') {
            setFocusSeconds(profile.focusSeconds);
          }
          if (typeof profile.isRestMode === 'boolean') {
            setIsRestMode(profile.isRestMode);
          }
        }
        setAuthLoading(false);
      } else {
        setUser(null);
        setUserProfile(null);
        setAuthLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    // 1. Listen to Profile document
    const userRef = doc(db, 'users', user.uid);
    const unsubProfile = onSnapshot(userRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setUserProfile(data);
        localStorage.setItem(`profile_${user.uid}`, JSON.stringify(data));
        if (data.ecosphere) {
          setEcosphere(data.ecosphere);
        }
        if (typeof data.focusSeconds === 'number') {
          setFocusSeconds(data.focusSeconds);
        }
        if (typeof data.isRestMode === 'boolean') {
          setIsRestMode(data.isRestMode);
        }
      }
    }, (error) => {
      console.warn("Profile sync warning (likely offline):", error);
    });

    // 2. Listen to Tasks Subcollection
    const tasksRef = collection(db, 'users', user.uid, 'tasks');
    const unsubTasks = onSnapshot(tasksRef, (snapshot) => {
      const list = snapshot.docs.map(doc => doc.data() as Task);
      list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      
      if (list.length === 0) {
        // Seed initial onboarding tasks
        const init1: Task = {
          id: 'task_init_1',
          title: '整理桌上的雜物，給杯子添滿暖暖溫水 💧',
          category: '學習',
          priority: 'stable',
          subTasks: [
            { id: 'sub_t1_1', text: '倒一杯 300ml 溫熱開水', completed: true },
            { id: 'sub_t1_2', text: '將手機覆蓋或鎖屏放在合適位置', completed: false }
          ],
          completed: false,
          createdAt: new Date().toISOString()
        };
        const init2: Task = {
          id: 'task_init_2',
          title: '期末考試複習計畫 — 高數微積分 📚',
          category: '學習',
          priority: 'high',
          subTasks: [
            { id: 'sub_t2_1', text: '背誦與推導微分中值定理公式', completed: true },
            { id: 'sub_t2_2', text: '完成高數課後第三章第 10 題', completed: false },
            { id: 'sub_t2_3', text: '在錯題本中複習牛頓萊布尼茲公式', completed: false }
          ],
          completed: false,
          createdAt: new Date().toISOString()
        };
        const init3: Task = {
          id: 'task_init_3',
          title: '運動 30 分鐘，舒展緊繃的肩頸 🌿',
          category: '重啟',
          priority: 'medium',
          subTasks: [],
          completed: false,
          createdAt: new Date().toISOString()
        };
        setDoc(doc(db, 'users', user.uid, 'tasks', init1.id), init1).catch(() => {});
        setDoc(doc(db, 'users', user.uid, 'tasks', init2.id), init2).catch(() => {});
        setDoc(doc(db, 'users', user.uid, 'tasks', init3.id), init3).catch(() => {});

        const initialTasks = [init1, init2, init3];
        setTasks(initialTasks);
        localStorage.setItem(`tasks_${user.uid}`, JSON.stringify(initialTasks));
      } else {
        setTasks(list);
        localStorage.setItem(`tasks_${user.uid}`, JSON.stringify(list));
      }
    }, (error) => {
      console.warn("Tasks sync warning (likely offline or loading fallback):", error);
      const cached = localStorage.getItem(`tasks_${user.uid}`);
      if (cached) {
        try {
          setTasks(JSON.parse(cached));
        } catch (e) {}
      }
    });

    // 3. Listen to Mood Logs Subcollection
    const moodsRef = collection(db, 'users', user.uid, 'moodLogs');
    const unsubMoods = onSnapshot(moodsRef, (snapshot) => {
      const list = snapshot.docs.map(doc => doc.data() as MoodLog);
      list.sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime());
      
      if (list.length === 0) {
        const initMood: MoodLog = {
          id: 'mood_init_1',
          emoji: '😌',
          label: '安詳平靜',
          stressLevel: 3,
          note: '今天踏入「蜥間」生態觀察島，感覺與生命產生了慢節奏的連結。',
          timestamp: new Date().toISOString()
        };
        setDoc(doc(db, 'users', user.uid, 'moodLogs', initMood.id), initMood).catch(() => {});

        const initialMoods = [initMood];
        setMoodLogs(initialMoods);
        localStorage.setItem(`moods_${user.uid}`, JSON.stringify(initialMoods));
      } else {
        setMoodLogs(list);
        localStorage.setItem(`moods_${user.uid}`, JSON.stringify(list));
      }
    }, (error) => {
      console.warn("Mood logs sync warning (likely offline or loading fallback):", error);
      const cached = localStorage.getItem(`moods_${user.uid}`);
      if (cached) {
        try {
          setMoodLogs(JSON.parse(cached));
        } catch (e) {}
      }
    });

    return () => {
      unsubProfile();
      unsubTasks();
      unsubMoods();
    };
  }, [user]);

  // Sync admin users if user role is admin
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [adminActiveUserId, setAdminActiveUserId] = useState<string | null>(null);
  const [adminMsgInput, setAdminMsgInput] = useState<string>('');

  useEffect(() => {
    if (userProfile?.role === 'admin') {
      const q = collection(db, 'users');
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const list = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setAllUsers(list);
      }, (error) => {
        console.error("Admin user sync failed:", error);
      });
      return unsubscribe;
    }
  }, [userProfile]);

  // --- Dynamic calculation for plantGrowth ---
  useEffect(() => {
    if (!user) return;
    const stageValue =
      ecosphere.plantGrowth > 75 ? 'symbiosis' :
      ecosphere.plantGrowth > 45 ? 'lush' :
      ecosphere.plantGrowth > 20 ? 'recovery' : 'wasteland';

    if (ecosphere.stage !== stageValue) {
      writeEcosphere({ stage: stageValue });
    }
  }, [ecosphere.plantGrowth, user]);

  // --- Write Helpers ---
  const writeUserProfile = async (updatedFields: Partial<any>) => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    try {
      await updateDoc(userRef, {
        ...updatedFields,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const writeEcosphere = async (updatedEco: Partial<EcosphereState>) => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    try {
      const freshEco = { ...ecosphere, ...updatedEco };
      await updateDoc(userRef, {
        ecosphere: freshEco,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  // --- Core Handlers ---
  const handleAddTask = async (newTask: Task) => {
    if (!user) return;
    const taskRef = doc(db, 'users', user.uid, 'tasks', newTask.id);
    try {
      await setDoc(taskRef, newTask);
      const nextEco = {
        ...ecosphere,
        plantGrowth: Math.min(100, ecosphere.plantGrowth + 2),
        stability: Math.min(100, ecosphere.stability + 3)
      };
      await writeUserProfile({
        ecosphere: nextEco
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/tasks/${newTask.id}`);
    }
  };

  const handleToggleTask = async (taskId: string) => {
    if (!user) return;
    const task = tasks.find(t => t.id === taskId);
    if (task) {
      const nextCompleted = !task.completed;
      const taskRef = doc(db, 'users', user.uid, 'tasks', taskId);
      try {
        await updateDoc(taskRef, { completed: nextCompleted });
        if (nextCompleted) {
          const bonusGrowth = task.priority === 'high' ? 10 : task.priority === 'medium' ? 6 : 4;
          const nextEco = {
            ...ecosphere,
            plantGrowth: Math.min(100, ecosphere.plantGrowth + bonusGrowth),
            stability: Math.min(100, ecosphere.stability + 7)
          };
          await writeUserProfile({
            ecosphere: nextEco
          });
          setCritterSpeech("任務完成了！化作泥土裡的微型肥料，生態缸的植物生長得更加繁茂了！");
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/tasks/${taskId}`);
      }
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!user) return;
    const taskRef = doc(db, 'users', user.uid, 'tasks', taskId);
    try {
      await deleteDoc(taskRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/tasks/${taskId}`);
    }
  };

  const handleToggleSubTask = async (taskId: string, subTaskId: string) => {
    if (!user) return;
    const task = tasks.find(t => t.id === taskId);
    if (task) {
      const nextSubs = task.subTasks.map(sub => {
        if (sub.id === subTaskId) {
          return { ...sub, completed: !sub.completed };
        }
        return sub;
      });
      const justCompleted = !task.subTasks.find(sub => sub.id === subTaskId)?.completed;
      
      const taskRef = doc(db, 'users', user.uid, 'tasks', taskId);
      try {
        await updateDoc(taskRef, { subTasks: nextSubs });
        if (justCompleted) {
          const nextEco = {
            ...ecosphere,
            plantGrowth: Math.min(100, ecosphere.plantGrowth + 2.5)
          };
          await writeUserProfile({
            ecosphere: nextEco
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/tasks/${taskId}`);
      }
    }
  };

  const handleInjectSubTasks = async (taskId: string, steps: string[]) => {
    if (!user) return;
    const task = tasks.find(t => t.id === taskId);
    if (task) {
      const currentMilli = Date.now();
      const formattedSubs = steps.map((s, i) => ({
        id: `sub_injected_${currentMilli}_${i}`,
        text: s,
        completed: false
      }));
      const nextSubs = [...task.subTasks, ...formattedSubs];
      const taskRef = doc(db, 'users', user.uid, 'tasks', taskId);
      try {
        await updateDoc(taskRef, { subTasks: nextSubs });
        setCritterSpeech("高難度的任務已被 AI 拆解為無痛的微弱短程步驟！你可以一個個點擊踏實前行！");
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/tasks/${taskId}`);
      }
    }
  };

  const handleFocusCompleted = async (minutes: number) => {
    if (!user) return;
    const nextSecs = focusSeconds + minutes * 60;
    
    let nextEco = {
      ...ecosphere,
      plantGrowth: Math.min(100, ecosphere.plantGrowth + 12),
      stability: Math.min(100, ecosphere.stability + 15),
      humidity: Math.min(100, ecosphere.humidity + 10)
    };

    if (nextSecs >= 900 && !nextEco.unlockedCreatures.includes('capybara')) {
      nextEco.unlockedCreatures = [...nextEco.unlockedCreatures, 'capybara'];
      nextEco.unlockedScenes = [...nextEco.unlockedScenes, 'ocean'];
      setUnlockNotification("🏆 綻放解鎖：你已累計專注達 15 分鐘！「深海潮汐港灣」場景與「泡湯水豚 Capy」已自動解鎖！");
    }

    if (nextSecs >= 1800 && !nextEco.unlockedCreatures.includes('cat')) {
      nextEco.unlockedCreatures = [...nextEco.unlockedCreatures, 'cat'];
      nextEco.unlockedScenes = [...nextEco.unlockedScenes, 'snowy'];
      setUnlockNotification("🏆 綻放解鎖：你已累計專注達 30 分鐘！「清透雪原霜境」場景與「傲嬌貓咪 Cat」已在圖鑑中解鎖！");
    }

    await writeUserProfile({
      focusSeconds: nextSecs,
      ecosphere: nextEco
    });
    setCritterSpeech("專注時間累計圓滿！水分蒸騰融入生態氣候，獲得了富庶的昆蟲食物！");
  };

  const handleFocusTick = async () => {
    if (Math.random() > 0.8 && user) {
      const nextEco = {
        ...ecosphere,
        plantGrowth: Math.min(100, ecosphere.plantGrowth + 1)
      };
      await writeUserProfile({
        ecosphere: nextEco
      });
    }
  };

  const handleAddMoodLog = async (newLog: MoodLog) => {
    if (!user) return;
    const logRef = doc(db, 'users', user.uid, 'moodLogs', newLog.id);
    try {
      await setDoc(logRef, newLog);
      
      let humidityOffset = 0;
      let stabilityOffset = 0;

      if (newLog.emoji === '😫' || newLog.stressLevel > 7) {
        humidityOffset = -10;
        stabilityOffset = -8;
        setCritterSpeech("察覺到周圍的氣壓有些沉重呢。沒關係的，我們一起在葉子下躲躲雨。");
      } else if (newLog.emoji === '😌' || newLog.emoji === '😊') {
        humidityOffset = 8;
        stabilityOffset = 12;
        setCritterSpeech("溫和的陽光灑進來了！你投遞的心情化作一場甘霖，守宮舒服極了。");
      }

      const nextEco = {
        ...ecosphere,
        humidity: Math.min(100, Math.max(15, ecosphere.humidity + humidityOffset)),
        stability: Math.min(100, Math.max(10, ecosphere.stability + stabilityOffset))
      };

      await writeUserProfile({
        ecosphere: nextEco
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/moodLogs/${newLog.id}`);
    }
  };

  const handleReduceStressGlobally = async () => {
    if (!user) return;
    const nextEco = {
      ...ecosphere,
      humidity: Math.min(100, ecosphere.humidity + 9),
      stability: Math.min(100, ecosphere.stability + 11)
    };
    await writeUserProfile({
      ecosphere: nextEco
    });
    setCritterSpeech("長吸、長呼、安定內心。守宮感知到了你的柔和專注，對你變得更加親密。");
  };

  const handleSceneChange = async (sc: EcosphereScene) => {
    if (!user) return;
    const nextEco = { ...ecosphere, scene: sc };
    await writeUserProfile({
      ecosphere: nextEco
    });
    setCritterSpeech(`瓶中景象悄悄轉換為「${sc === 'forest' ? '深林' : sc === 'rainforest' ? '雨林' : '新景觀'}」，空氣溫度變得非常溫柔。`);
  };

  const handleCompanionChange = async (cc: CompanionCreature) => {
    if (!user) return;
    const nextEco = { ...ecosphere, companion: cc };
    await writeUserProfile({
      ecosphere: nextEco
    });
    setCritterSpeech(`新的伴行寵物已入瓶！輕戳瓶中央，就可以聆聽隨行伴護溫和的身心反饋。`);
  };

  const handleSystemRestore = async () => {
    if (!user) return;
    if (window.confirm("是否確定重置所有數據、使生態恢復到最出廠的初始狀態？這將清空所有的自訂任務與心情。")) {
      try {
        for (const task of tasks) {
          await deleteDoc(doc(db, 'users', user.uid, 'tasks', task.id));
        }
        for (const log of moodLogs) {
          await deleteDoc(doc(db, 'users', user.uid, 'moodLogs', log.id));
        }
        const userRef = doc(db, 'users', user.uid);
        await updateDoc(userRef, {
          focusSeconds: 0,
          isRestMode: false,
          ecosphere: {
            scene: 'forest',
            companion: 'gecko',
            stage: 'recovery',
            stability: 78,
            plantGrowth: 40,
            humidity: 60,
            activeTheme: 'art',
            unlockedCreatures: ['gecko', 'treefrog'],
            unlockedScenes: ['forest', 'rainforest', 'desert', 'night']
          },
          updatedAt: new Date().toISOString()
        });
        setCritterSpeech("數據重置圓滿！讓我們為你的新生態瓶翻新土壤、重新專注呼吸 🌿");
      } catch (err) {
        console.error("Restore error:", err);
      }
    }
  };

  // --- Mock items details for Handbook ---
  const handbookList = [
    { id: 'gecko', name: '豹紋守宮 Basking Gecko', icon: '🦎', desc: '原生活於半潮濕砂岩，喜歡在微溫的石板上趴曬。生性慢條斯理、眨眼安定，能有效拂去主人的急性焦慮。', status: '已覺醒 (Lv.12)' },
    { id: 'treefrog', name: '南美苔原綠樹蛙', icon: '🐸', desc: '喜歡高純淨度的植物露水。叫聲輕吟清亮，陪伴進行深度高純度思考的守護物種。', status: '已覺醒 (Lv.2)' },
    { id: 'capybara', name: '熱氣溫泉水豚 Capy', icon: '🦦', desc: '在熱湯霧氣中頂著綠葉閉目養神。能瓦解一切社會功利考核焦慮，給予你完美的自我喘息。', status: focusSeconds >= 900 ? '已覺醒' : '累計專注達 15 分鐘覺醒 (🔒)' },
    { id: 'cat', name: '傲嬌貓咪 Sun Cat', icon: '🐈', desc: '在柔軟毛毯上伸懶腰，喉嚨發出呼嚕聲。偶爾撥弄一片落葉，帶來專注且舒緩的家庭安全溫火。', status: focusSeconds >= 1800 ? '已覺醒' : '累計專注達 30 分鐘覺醒 (🔒)' },
    { id: 'jellyfish', name: '靜水深海自律水母', icon: '🫧', desc: '在深海冰藍中進行優美的規律縮放。其波動頻率與大腦α波（阿爾法波）相互和諧呼應，帶走繁雜雜念。', status: '已解鎖' }
  ];

  // Render Login screens or Loading screen prior to standard rendering layout
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FAF7F0] flex flex-col items-center justify-center font-sans select-none text-stone-600 gap-4">
        <div className="text-4xl animate-bounce">🦎</div>
         <p className="text-xs font-bold tracking-widest font-mono uppercase text-[#3F6253] animate-pulse">
           島中氣候生態引導中... Loading Terrarium
         </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAF7F0] text-[#3F6253] font-sans flex flex-col items-center justify-center p-6 relative select-none">
        <div className="absolute top-10 left-10 text-9xl text-stone-200/40 pointer-events-none">🌲</div>
        <div className="absolute bottom-10 right-10 text-9xl text-stone-200/40 pointer-events-none">🌧️</div>

        <div className="w-full max-w-md bg-white border border-stone-200 p-8 rounded-3xl shadow-xl flex flex-col items-center gap-6 text-center animate-fade-in">
          <div className="w-20 h-20 rounded-full bg-[#3F6253] text-white flex items-center justify-center font-bold text-4xl shadow-md border-4 border-stone-100">
            🦎
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-stone-850 tracking-tight">蜥間島 🌿 Terrarium</h1>
            <p className="text-xs text-stone-500 font-medium leading-relaxed max-w-sm text-left">
              把生命活成一個精緻的小生態瓶。透過每日自律學習、調息呼吸、回望心靈，為你的瓶中綠洲注入源源不斷的生命養分。
            </p>
          </div>

          <div className="w-full h-[1px] bg-stone-100 my-2"></div>

          <div className="space-y-4 w-full">
            <button
              onClick={async () => {
                try {
                  const result = await signInWithPopup(auth, googleProvider);
                  const credential = GoogleAuthProvider.credentialFromResult(result);
                  if (credential?.accessToken) {
                    setCalendarToken(credential.accessToken);
                  }
                } catch (err) {
                  console.error("Sign in error: ", err);
                }
              }}
              className="w-full flex items-center justify-center gap-3 py-3 border border-stone-250 rounded-2xl text-xs font-bold text-stone-700 bg-white hover:bg-stone-50 transition-all cursor-pointer shadow-sm active:scale-[0.98]"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#EA4335"
                  d="M12 5.04c1.7 0 3.24.59 4.45 1.74l3.32-3.32C17.75 1.58 15.06 1 12 1 7.24 1 3.21 3.73 1.34 7.73l3.88 3.01C6.18 7.39 8.87 5.04 12 5.04z"
                />
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.81-.07-1.59-.2-2.34H12v4.43h6.45c-.28 1.47-1.11 2.71-2.36 3.55v2.95h3.81c2.23-2.05 3.59-5.07 3.59-8.59z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.22 14.73C4.98 14.02 4.85 13.27 4.85 12.5c0-.77.13-1.52.37-2.23L1.34 7.26C.49 8.96 0 10.68 0 12.5c0 1.82.49 3.54 1.34 5.24l3.88-3.01z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c3.24 0 5.97-1.07 7.96-2.91l-3.81-2.95c-1.06.71-2.42 1.13-4.15 1.13-3.13 0-5.82-2.35-6.77-5.46l-3.88 3.01C3.21 20.27 7.24 23 12 23z"
                />
              </svg>
              <span>使用 Google 帳號安全登入</span>
            </button>
            
            <div className="flex flex-col gap-1 text-[10px] text-stone-400 text-left bg-stone-50 p-2.5 rounded-xl border border-stone-150 font-medium">
              <span>• 首次登入將自動開闢個人的雲端生態島嶼</span>
              <span>• 管理員：aa0976548883@gmail.com 將在後台伴行輔導</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-[#FAF7F0] text-stone-800 font-sans relative antialiased selection:bg-emerald-100 selection:text-emerald-900 pb-12">
      
      {/* 1. LEFT SIDEBAR NAVIGATION PANEL */}
      <aside className="w-full md:w-64 bg-[#F5EFEB] border-b md:border-b-0 md:border-r border-stone-200 p-5 flex flex-col justify-between select-none shrink-0">
        <div className="space-y-6">
          
          {/* Logo Brand Frame */}
          <div className="flex items-center gap-3 pb-4 border-b border-stone-205">
            <div className="w-9 h-9 rounded-xl bg-[#3F6253] text-white flex items-center justify-center font-bold text-lg shadow-sm">
              🦎
            </div>
            <div className="text-left">
              <h1 className="text-base font-extrabold text-stone-850 tracking-tight leading-none">蜥間</h1>
              <span className="text-[9.5px] text-[#5F6B62] block mt-1 tracking-wider">把人生養成生態瓶一樣</span>
            </div>
          </div>

          {/* Navigation Links list */}
          <nav className="space-y-1.5">
            {[
              { id: 'dashboard', label: '首頁總覽 Layout', icon: <LayoutDashboard className="w-4 h-4" /> },
              { id: 'tasks', label: '任務列表 Tasks', icon: <ListChecks className="w-4 h-4" /> },
              { id: 'timer', label: '呼吸專注 Tomato', icon: <Timer className="w-4 h-4" /> },
              { id: 'ecosystem', label: '探索生態瓶 Terrarium', icon: <Heart className="w-4 h-4" /> },
              { id: 'chat', label: 'AI 解憂聊天 Chat', icon: <MessagesSquare className="w-4 h-4" /> },
              { id: 'mood', label: '心情新芽 Mood Log', icon: <Smile className="w-4 h-4" /> },
              { id: 'lounge', label: '共學自修 Study Lounge', icon: <Users className="w-4 h-4" /> },
              { id: 'handbook', label: '蜥個體圖鑑 Library', icon: <BookOpen className="w-4 h-4" /> },
              { id: 'calendar', label: '日曆綠洲 Google Cal', icon: <Calendar className="w-4 h-4 text-[#4285F4]" /> },
              ...(userProfile?.role === 'admin'
                ? [{ id: 'admin', label: '🔒 管理控制台 Admin', icon: <Users className="w-4 h-4 text-amber-600 font-bold" /> }]
                : []),
              { id: 'settings', label: '設置重置 Restore', icon: <Settings className="w-4 h-4" /> }
            ].map((link) => (
              <button
                key={link.id}
                onClick={() => setActiveTab(link.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-left transition-all cursor-pointer ${
                  activeTab === link.id
                    ? 'bg-[#3F6253] text-white shadow-sm shadow-emerald-950/15'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/50'
                }`}
              >
                {link.icon}
                <span>{link.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Profile Card Bottom component similar to the mockup */}
        <div className="pt-4 border-t border-stone-205 mt-6">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3 p-2 bg-[#FAF7F0] rounded-xl border border-stone-200">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Avatar'}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-full border border-stone-300 shadow-sm"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-emerald-50 border border-emerald-250 flex items-center justify-center text-xl select-none text-shadow-glow">
                  🌳
                </div>
              )}
              <div className="flex-1 min-w-0 text-left">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-stone-850 truncate max-w-[80px]">
                    {user.displayName || '島民'}
                  </span>
                  <span className="text-[9px] bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded-full border border-emerald-100 font-extrabold font-mono">
                    {userProfile?.role === 'admin' ? '管理者 👑' : `Lv.${Math.floor(focusSeconds / 3600) + 1}`}
                  </span>
                </div>
                <div className="text-[8px] text-stone-400 font-semibold truncate leading-none mt-1">
                  {user.email}
                </div>
              </div>
            </div>

            <button
              onClick={() => signOut(auth)}
              className="w-full py-1.5 rounded-xl text-[10px] bg-white hover:bg-stone-50 border border-stone-250 text-stone-600 font-bold hover:text-stone-900 transition active:scale-[0.98] cursor-pointer"
            >
              🚀 登出系統 LOGOUT
            </button>
          </div>
        </div>
      </aside>

      {/* 2. MAIN VIEW AREA */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Academic status Top bar */}
        <header className="bg-white border-b border-stone-200 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 select-none z-10 shadow-xs">
          <div className="text-left">
            <span className="text-[9.5px] uppercase font-mono tracking-widest text-[#5F6B62] font-bold">STYLISH ECO COMPANION</span>
            <div className="flex items-center gap-2 mt-0.5">
              <h2 className="text-base font-extrabold text-stone-850">生息 Ecosphere · 蜥間島</h2>
              {isRestMode && (
                <span className="bg-indigo-50 border border-indigo-150 text-indigo-700 text-[10px] px-2 py-0.5 rounded-full font-bold animate-pulse">
                  🐢 守宮沉眠休息中
                </span>
              )}
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="flex items-center gap-5">
            <div className="text-left font-mono text-xs">
              <span className="text-stone-400 block text-[9px] uppercase tracking-wider font-bold text-left">累計專注秒數</span>
              <span className="font-bold text-stone-700">
                {Math.floor(focusSeconds / 3600)}h {Math.floor((focusSeconds % 3600) / 60)}m {focusSeconds % 60}s
              </span>
            </div>
            <div className="h-6 w-[1px] bg-stone-200"></div>
            <div className="text-left font-mono text-xs">
              <span className="text-stone-400 block text-[9px] uppercase tracking-wider font-bold text-left">當前生態景觀</span>
              <span className="font-bold text-stone-700 uppercase">
                {ecosphere.scene === 'forest' ? '深林晨曦 🌲' : ecosphere.scene === 'rainforest' ? '霧谷雨林 🌧️' : ecosphere.scene === 'desert' ? '靜謐沙漠 🏜️' : '星垂林野 🌌'}
              </span>
            </div>
          </div>
        </header>

        {/* Global unlock achievements message banner */}
        {unlockNotification && (
          <div className="mx-6 mt-4 relative z-40 bg-[#3F6253] text-[#FAF7F0] text-xs px-5 py-3 rounded-xl flex items-center justify-between text-left font-medium animate-fade-in shadow-md">
            <span className="flex items-center gap-2.5">
              <Star className="w-4 h-4 text-amber-300 animate-pulse shrink-0" />
              {unlockNotification}
            </span>
            <button
              onClick={() => setUnlockNotification(null)}
              className="text-amber-200 hover:text-white font-bold px-2 py-1 outline-none text-xs ml-3"
            >
              [ 瞭解 / OK ]
            </button>
          </div>
        )}

        {/* 3. DYNAMIC CONTENT WORKSPACE SWITCHER */}
        <div className="p-6 flex-1 min-h-[500px]">
          
          {/* Admin message notifications inside the workspace layout */}
          {userProfile?.adminMessage && (
            <div className="max-w-4xl mx-auto mb-6 relative z-40 bg-zinc-900 border border-neutral-800 text-[#FAF7F0] text-xs px-5 py-3 rounded-2xl flex items-center justify-between text-left font-medium shadow-md">
              <span className="flex items-center gap-2.5">
                <span className="text-sm shrink-0">📨</span>
                <span>
                  <b className="text-amber-400">系統管理員來信：</b>「{userProfile.adminMessage}」
                </span>
              </span>
              <button
                onClick={() => writeUserProfile({ adminMessage: null })}
                className="text-amber-300 hover:text-white font-bold px-3 py-1 bg-neutral-800 rounded-lg outline-none text-xs ml-3 cursor-pointer shrink-0"
              >
                [ 簽收 / ACK ]
              </button>
            </div>
          )}

          {/* TAB 1: DASHBOARD / OVERVIEW (The high density grand bento-grid matching screenshot) */}
          {activeTab === 'dashboard' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Left Column (Grid 4) - Dome, Interactions, & Environmental Explanations */}
              <section className="lg:col-span-4 space-y-6">
                <EcosphereDisplay
                  scene={ecosphere.scene}
                  companion={ecosphere.companion}
                  stage={ecosphere.stage}
                  stability={ecosphere.stability}
                  plantGrowth={ecosphere.plantGrowth}
                  humidity={ecosphere.humidity}
                  onInteractedCreature={(message) => setCritterSpeech(message)}
                  onFeedSuccess={(stab, hum) => {
                    setEcosphere(prev => ({
                      ...prev,
                      stability: Math.min(100, prev.stability + stab),
                      humidity: Math.min(100, prev.humidity + hum)
                    }));
                  }}
                />

                {/* Critter Speech Bubble */}
                <div className="bg-white border border-stone-200 p-4 rounded-2xl flex items-start gap-3 shadow-xs select-none text-left">
                  <div className="text-2xl animate-gentle-bob shrink-0">🦎</div>
                  <div className="min-w-0">
                    <span className="text-[9px] font-mono font-bold text-stone-400 uppercase tracking-widest block mb-0.5">伴護語 Wave</span>
                    <p className="text-xs text-stone-605 italic leading-relaxed font-semibold">
                      {critterSpeech}
                    </p>
                  </div>
                </div>

                {/* Compact Google Calendar integration widget on Dashboard */}
                <div className="bg-white border border-stone-200 p-4 rounded-2xl shadow-xs text-left select-none space-y-3 animation-fade-in">
                  <div className="flex items-center justify-between border-b border-stone-150 pb-2">
                    <span className="text-xs font-extrabold text-stone-800 flex items-center gap-1.5">
                      <span className="text-sm">🗓️</span>
                      日曆互聯
                    </span>
                    <button
                      onClick={() => setActiveTab('calendar')}
                      className="text-[9.5px] text-[#3F6253] hover:underline font-bold cursor-pointer"
                    >
                      前往管理 →
                    </button>
                  </div>
                  {calendarToken ? (
                    <div className="text-[10.5px] text-stone-605 leading-snug font-semibold space-y-1">
                      <span className="text-emerald-700 flex items-center gap-1 text-[10px] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        已同步 Google 日曆
                      </span>
                      <p className="text-stone-450 text-[9.5px] mt-0.5">您已可以在待辦新芽中連結、匯入或自選日曆日程進行卡位專注了！</p>
                    </div>
                  ) : (
                    <div className="space-y-2 select-none">
                      <p className="text-[10px] text-stone-500 leading-snug">
                        尚未授權連結 Google 行事曆。點擊下方安全授權，即可在首頁和任務中獲取日程安排！
                      </p>
                      <button
                        onClick={async () => {
                          try {
                            const result = await signInWithPopup(auth, googleProvider);
                            const credential = GoogleAuthProvider.credentialFromResult(result);
                            if (credential?.accessToken) {
                              setCalendarToken(credential.accessToken);
                              setCritterSpeech("Google 日曆協定串接成功！今天安排了什麼島嶼日程呀？🌿");
                            }
                          } catch (err) {
                            console.error("Google Calendar Auth error: ", err);
                          }
                        }}
                        className="w-full bg-stone-50 hover:bg-[#F5EFEB] border border-stone-200 px-3 py-1.5 rounded-xl text-[9.5px] font-bold text-stone-750 flex items-center justify-center gap-1 transition cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5 text-[#4285F4]" />
                        安全授權連結行事曆
                      </button>
                    </div>
                  )}
                </div>
              </section>

              {/* Middle Column (Grid 4) - Task Ledger Priori-lanes & In-depth Inspector */}
              <section className="lg:col-span-4">
                <TaskManager
                  tasks={tasks}
                  onAddTask={handleAddTask}
                  onToggleTask={handleToggleTask}
                  onDeleteTask={handleDeleteTask}
                  onToggleSubTask={handleToggleSubTask}
                  onInjectSubTasks={handleInjectSubTasks}
                  compact={true}
                  onCustomFocusRequest={(mins) => {
                    setPresetFocusMins(mins);
                    setActiveTab('timer'); // Jump user over to the Focus timer tab immediately for an immersive pomodoro!
                    setCritterSpeech(`專注任務已與番茄鐘同步：鎖定 ${mins} 分鐘！快來右邊開啟呼吸調息吧！`);
                  }}
                />
              </section>

              {/* Right Column (Grid 4) - Focus Tomato Ring, Mood flora sprigs, and Co-focus classmate lists */}
              <section className="lg:col-span-4 space-y-6">
                <FocusTimer
                  onFocusCompleted={handleFocusCompleted}
                  onFocusTick={handleFocusTick}
                  activeTheme={ecosphere.activeTheme}
                  presetMinutes={presetFocusMins}
                />

                <AiChat
                  onSuggestAction={(act) => setCritterSpeech(`建議行動：${act}`)}
                />

                <MoodLogger
                  logs={moodLogs}
                  onAddLog={handleAddMoodLog}
                />

                <LoungeRoom />

                <AiObserver
                  moodLogs={moodLogs}
                  tasks={tasks}
                  focusSeconds={focusSeconds}
                  stability={ecosphere.stability}
                  onEnterRestMode={setIsRestMode}
                  isRestMode={isRestMode}
                  onReduceStressGlobally={handleReduceStressGlobally}
                />
              </section>
            </div>
          )}

          {/* TAB 2: TASKS TAB ONLY */}
          {activeTab === 'tasks' && (
            <div className="max-w-4xl mx-auto">
              <TaskManager
                tasks={tasks}
                onAddTask={handleAddTask}
                onToggleTask={handleToggleTask}
                onDeleteTask={handleDeleteTask}
                onToggleSubTask={handleToggleSubTask}
                onInjectSubTasks={handleInjectSubTasks}
                onCustomFocusRequest={(mins) => {
                  setPresetFocusMins(mins);
                  setActiveTab('timer');
                }}
              />
            </div>
          )}

          {/* TAB 3: FOCUS TIMER INDEX */}
          {activeTab === 'timer' && (
            <div className="max-w-3xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <FocusTimer
                onFocusCompleted={handleFocusCompleted}
                onFocusTick={handleFocusTick}
                activeTheme={ecosphere.activeTheme}
                presetMinutes={presetFocusMins}
              />
              <div className="space-y-6">
                <AiObserver
                  moodLogs={moodLogs}
                  tasks={tasks}
                  focusSeconds={focusSeconds}
                  stability={ecosphere.stability}
                  onEnterRestMode={setIsRestMode}
                  isRestMode={isRestMode}
                  onReduceStressGlobally={handleReduceStressGlobally}
                />
                <div className="bg-white rounded-2xl p-4 border border-stone-200 text-xs text-left leading-relaxed">
                  <span className="font-bold text-stone-700 block mb-1">⏱️ 專注引導常識小百科</span>
                  呼吸調息法（例如 4-4-4 屏息調息）能有效降低交感神經過度興奮，調諧心率變異度 (HRV)，為主動認知前腦額葉注入新鮮氧氣，這也是「蜥間」生態良性回推的奧秘唷。
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: EXPLORE ECOSPHERE */}
          {activeTab === 'ecosystem' && (
            <div className="max-w-4xl mx-auto space-y-6">
              <EcosphereDisplay
                scene={ecosphere.scene}
                companion={ecosphere.companion}
                stage={ecosphere.stage}
                stability={ecosphere.stability}
                plantGrowth={ecosphere.plantGrowth}
                humidity={ecosphere.humidity}
                onInteractedCreature={(message) => setCritterSpeech(message)}
                onFeedSuccess={(stab, hum) => {
                  setEcosphere(prev => ({
                    ...prev,
                    stability: Math.min(100, prev.stability + stab),
                    humidity: Math.min(100, prev.humidity + hum)
                  }));
                }}
              />

              {/* Advanced Controls Scenery & Companions panels */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                
                {/* Scenes customizer */}
                <div className="bg-white rounded-2xl p-5 border border-stone-200">
                  <h4 className="text-sm font-bold text-stone-800 mb-3 flex items-center gap-1.5 select-none">
                    <Compass className="w-4 h-4 text-emerald-700" />
                    調整生態氣候景象 / Scenes Switcher
                  </h4>
                  <p className="text-xs text-stone-500 mb-4 leading-relaxed">更換景象會對瓶中的氣溫、底砂以及小守宮的躲避空間產生影響。解鎖新場景需要完成對應時間的專注累積。</p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'forest', label: '深林晨曦 🌲' },
                      { id: 'rainforest', label: '霧谷雨林 🌧️' },
                      { id: 'desert', label: '靜謐沙漠 🏜️' },
                      { id: 'night', label: '星垂林野 🌌' },
                      { id: 'ocean', label: '蔚藍港灣 🌊', locked: !ecosphere.unlockedScenes.includes('ocean') },
                      { id: 'snowy', label: '雪原霜境 ❄️', locked: !ecosphere.unlockedScenes.includes('snowy') },
                    ].map((sc) => (
                      <button
                        key={sc.id}
                        onClick={() => !sc.locked && handleSceneChange(sc.id as EcosphereScene)}
                        disabled={sc.locked}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          sc.locked
                            ? 'opacity-40 cursor-not-allowed bg-stone-100 border-stone-200 text-stone-400'
                            : ecosphere.scene === sc.id
                            ? 'bg-[#3F6253] text-[#FAF7F0] border-[#3F6253] font-bold'
                            : 'bg-stone-50 border-stone-200 text-stone-605 hover:bg-stone-100'
                        }`}
                      >
                        {sc.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Companions switch */}
                <div className="bg-white rounded-2xl p-5 border border-stone-200">
                  <h4 className="text-sm font-bold text-stone-800 mb-3 flex items-center gap-1.5 select-none">
                    <Star className="w-4 h-4 text-emerald-700" />
                    召喚不同的世界隨行生靈 / Companion Customizer
                  </h4>
                  <p className="text-xs text-stone-500 mb-4 leading-relaxed">召喚小同伴降臨生態瓶。不同的生靈擁有專屬的心靈回饋對白、以及大眼晃尾動畫。</p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'gecko', label: '黃斑守宮 🦎' },
                      { id: 'treefrog', label: '露水綠樹蛙 🐸' },
                      { id: 'jellyfish', label: '自律小水母 🫧' },
                      { id: 'capybara', label: '溫泉水豚 🦦', locked: !ecosphere.unlockedCreatures.includes('capybara') },
                      { id: 'cat', label: '傲嬌橘貓 🐈', locked: !ecosphere.unlockedCreatures.includes('cat') },
                      { id: 'fox', label: '野外小狐狸 🦊', locked: !ecosphere.unlockedCreatures.includes('fox') }
                    ].map((cc) => (
                      <button
                        key={cc.id}
                        onClick={() => !cc.locked && handleCompanionChange(cc.id as CompanionCreature)}
                        disabled={cc.locked}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          cc.locked
                            ? 'opacity-40 cursor-not-allowed bg-stone-100 border-stone-200 text-stone-400'
                            : ecosphere.companion === cc.id
                            ? 'bg-[#3F6253] text-[#FAF7F0] border-[#3F6253] font-bold'
                            : 'bg-stone-50 border-stone-200 text-stone-605 hover:bg-stone-100'
                        }`}
                      >
                        {cc.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: AI COMPANION CHAT */}
          {activeTab === 'chat' && (
            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <AiChat onSuggestAction={(act) => setCritterSpeech(`建議行動：${act}`)} />
              <LoungeRoom />
            </div>
          )}

          {/* TAB 6: MOOD HISTORIC timeline */}
          {activeTab === 'mood' && (
            <div className="max-w-3xl mx-auto">
              <MoodLogger logs={moodLogs} onAddLog={handleAddMoodLog} />
            </div>
          )}

          {/* TAB 7: LOUNGE CO-FOCUS */}
          {activeTab === 'lounge' && (
            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <LoungeRoom />
              <AiObserver
                moodLogs={moodLogs}
                tasks={tasks}
                focusSeconds={focusSeconds}
                stability={ecosphere.stability}
                onEnterRestMode={setIsRestMode}
                isRestMode={isRestMode}
                onReduceStressGlobally={handleReduceStressGlobally}
              />
            </div>
          )}

          {/* TAB 8: GECKO HANDBOOK (圖鑑 & 成就) */}
          {activeTab === 'handbook' && (
            <div className="max-w-4xl mx-auto space-y-6 text-left">
              
              {/* Unlocked lists */}
              <div className="bg-white rounded-2xl p-5 border border-stone-200">
                <div className="flex items-center gap-2 border-b border-stone-100 pb-3 mb-4 select-none">
                  <BookOpen className="w-5 h-5 text-emerald-700" />
                  <h3 className="text-sm font-bold text-stone-850">蜥寶個體圖鑑 (Husbandry Collections Handbook)</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {handbookList.map((cb) => (
                    <div key={cb.id} className="bg-stone-50/50 p-4 border border-stone-150 rounded-2xl flex gap-3.5 hover:bg-stone-50 transition-colors">
                      <div className="w-11 h-11 bg-white border border-stone-200 rounded-full flex items-center justify-center text-2xl shadow-inner select-none shrink-0">
                        {cb.icon}
                      </div>
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-bold text-stone-800">{cb.name}</h4>
                          <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100 font-mono whitespace-nowrap">
                            {cb.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-500 mt-2 leading-relaxed font-semibold">{cb.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Achievement display medals */}
              <div className="bg-white rounded-2xl p-5 border border-stone-200 select-none">
                <div className="flex items-center gap-2 border-b border-stone-100 pb-3 mb-4">
                  <Trophy className="w-5 h-5 text-emerald-700" />
                  <h3 className="text-sm font-bold text-stone-850">心靈花園成就徽章 (Medals & Accolades)</h3>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5 text-center text-xs">
                  {[
                    { id: 'm_1', name: '初來乍到 🌲', desc: '首次步入蜥間', unlocked: true },
                    { id: 'm_2', name: '專注新手 ⏱️', desc: '累計專注 15 分鐘', unlocked: focusSeconds >= 900 },
                    { id: 'm_3', name: '健康常駐 🏥', desc: '健康度達到 90% 以上', unlocked: ecosphere.stability >= 90 },
                    { id: 'm_4', name: '自律達人 🧘', desc: '累計專注 30 分鐘', unlocked: focusSeconds >= 1800 },
                    { id: 'm_5', name: '生態守護者 👑', desc: '植被擴張 50%', unlocked: ecosphere.plantGrowth >= 50 }
                  ].map((medal) => (
                    <div key={medal.id} className={`p-4 border rounded-2xl flex flex-col items-center justify-between gap-2.5 transition-all ${
                      medal.unlocked
                        ? 'bg-amber-50/40 border-amber-300 text-stone-800'
                        : 'bg-stone-50 border-stone-200 text-stone-400 opacity-60'
                    }`}>
                      <div className="text-3xl filter drop-shadow">
                        {medal.unlocked ? '🏆' : '🔒'}
                      </div>
                      <div>
                        <p className="font-bold text-[11.5px] tracking-tight">{medal.name}</p>
                        <p className="text-[9.5px] text-stone-405 mt-1 leading-snug">{medal.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB: ADMIN (🔒 Administrator Control Console) */}
          {activeTab === 'admin' && userProfile?.role === 'admin' && (
            <div className="max-w-5xl mx-auto space-y-6 text-left">
              <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-sm animate-fade-in">
                
                {/* Admin header */}
                <div className="border-b border-stone-100 pb-4 mb-6">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">🔒</span>
                    <div>
                      <h3 className="text-base font-extrabold text-stone-850">生息系統 - 雲端管理控制台 (Admin Console)</h3>
                      <p className="text-xs text-stone-450 mt-1">您好 <b>{user?.email || 'aa0976548883@gmail.com'}</b>！以下為登記在雲端資料庫的所有蜥間島嶼使用者進度，您可以即時監控並送出鼓勵肥料。</p>
                    </div>
                  </div>
                </div>

                {/* Users List Table */}
                <div className="overflow-x-auto rounded-2xl border border-stone-200">
                  <table className="min-w-full divide-y divide-stone-200 text-xs">
                    <thead className="bg-stone-50 select-none font-bold text-stone-500 uppercase font-mono">
                      <tr>
                        <th className="px-5 py-3 text-left">基本資訊 Member</th>
                        <th className="px-5 py-3 text-left">當前生態島狀態 Companion</th>
                        <th className="px-5 py-3 text-center">專注總時數 Focus</th>
                        <th className="px-5 py-3 text-left">生態健康植被 / Humidity</th>
                        <th className="px-5 py-3 text-center">系統權限 Role</th>
                        <th className="px-5 py-3 text-right">管理員手動干預 Ops</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200 bg-white font-medium text-stone-605">
                      {allUsers.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center py-10 font-mono text-stone-400">
                            正在獲取雲端生態島民數據中... No active subscribers
                          </td>
                        </tr>
                      ) : (
                        allUsers.map((u) => {
                          const eco = u.ecosphere || {};
                          const isMessagingThisUser = adminActiveUserId === u.id;
                          return (
                            <React.Fragment key={u.id}>
                              <tr className="hover:bg-stone-50/50 transition">
                                
                                {/* Name / Email */}
                                <td className="px-5 py-4">
                                  <div className="font-extrabold text-stone-850 truncate max-w-[150px]">{u.displayName || '島民'}</div>
                                  <div className="text-[10px] text-stone-400 font-mono mt-0.5 max-w-[180px] truncate">{u.email}</div>
                                </td>

                                {/* Companion */}
                                <td className="px-5 py-4 select-none">
                                  <div className="flex items-center gap-2">
                                    <span className="text-xl">
                                      {eco.companion === 'gecko' ? '🦎' : eco.companion === 'treefrog' ? '🐸' : eco.companion === 'capybara' ? '🦦' : eco.companion === 'cat' ? '🐈' : eco.companion === 'jellyfish' ? '🫧' : eco.companion === 'fox' ? '🦊' : '🌳'}
                                    </span>
                                    <div>
                                      <div className="font-bold text-[11px] text-stone-700 capitalize">{eco.companion || '守宮'}</div>
                                      <div className="text-[9px] text-[#5F6B62] uppercase font-mono tracking-wider">{eco.scene || '深林'}</div>
                                    </div>
                                  </div>
                                </td>

                                {/* Focus Time */}
                                <td className="px-5 py-4 text-center font-mono font-bold text-stone-700">
                                  {Math.floor((u.focusSeconds || 0) / 3600)} 小時 {Math.floor(((u.focusSeconds || 0) % 3600) / 60)} 分
                                </td>

                                {/* Eco values */}
                                <td className="px-5 py-4">
                                  <div className="flex flex-col gap-1 font-mono text-[10px]">
                                    <div className="flex justify-between w-32">
                                      <span className="text-stone-450 text-[9px]">植物植被</span>
                                      <span className="font-bold text-emerald-700">{eco.plantGrowth ?? 40}%</span>
                                    </div>
                                    <div className="w-32 bg-stone-100 h-1 rounded-full overflow-hidden">
                                      <div className="bg-emerald-600 h-full" style={{ width: `${eco.plantGrowth ?? 40}%` }}></div>
                                    </div>
                                    <div className="flex justify-between w-32 mt-1">
                                      <span className="text-stone-450 text-[9px]">穩定 / 濕度</span>
                                      <span className="font-bold text-indigo-700">{eco.stability ?? 78}% / {eco.humidity ?? 60}%</span>
                                    </div>
                                  </div>
                                </td>

                                {/* Role */}
                                <td className="px-5 py-4 text-center select-none">
                                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold ${
                                    u.role === 'admin'
                                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                      : 'bg-emerald-50 text-emerald-800 border border-emerald-150'
                                  }`}>
                                    {u.role === 'admin' ? '管理者 ADM' : '使用者 USR'}
                                  </span>
                                </td>

                                {/* Admin Operations */}
                                <td className="px-5 py-4 text-right">
                                  <div className="flex flex-col sm:flex-row gap-1.5 justify-end">
                                    <button
                                      onClick={() => {
                                        setAdminActiveUserId(isMessagingThisUser ? null : u.id);
                                        setAdminMsgInput(u.adminMessage || '');
                                      }}
                                      className="bg-white hover:bg-stone-50 text-stone-700 border border-stone-250 py-1 px-2.5 rounded-lg font-bold text-[10px] shadow-sm transition-all cursor-pointer"
                                    >
                                      {isMessagingThisUser ? '❌ 取消' : '📨 關懷來信'}
                                    </button>
                                    <button
                                      onClick={async () => {
                                        const currGrowth = eco.plantGrowth ?? 40;
                                        const nextGrowth = Math.min(100, currGrowth + 10);
                                        const currStability = eco.stability ?? 78;
                                        const nextStability = Math.min(100, currStability + 8);
                                        try {
                                          await updateDoc(doc(db, 'users', u.id), {
                                            "ecosphere.plantGrowth": nextGrowth,
                                            "ecosphere.stability": nextStability
                                          });
                                          setCritterSpeech(`已為大師 ${u.displayName} 恩賜了神聖肥料！`);
                                        } catch (e) {
                                          console.error("Failed to gift fertilizer:", e);
                                        }
                                      }}
                                      className="bg-[#3F6253] hover:bg-[#2d473c] text-white py-1 px-2.5 rounded-lg font-bold text-[10px] shadow-sm transition-all cursor-pointer"
                                    >
                                      🎁 恩賜肥料
                                    </button>
                                  </div>
                                </td>

                              </tr>
                              {isMessagingThisUser && (
                                <tr>
                                  <td colSpan={6} className="bg-stone-50 p-4 border border-stone-200">
                                    <div className="flex flex-col gap-2 max-w-lg text-left">
                                      <span className="text-[10px] font-bold text-stone-500">關懷語句寫入 / Message input:</span>
                                      <div className="flex gap-2">
                                        <input
                                          type="text"
                                          value={adminMsgInput}
                                          onChange={(e) => setAdminMsgInput(e.target.value)}
                                          placeholder="在此寫一句鼓勵：例如，專注的靈魂最芬芳 🌿"
                                          className="flex-1 bg-white border border-stone-300 rounded-xl px-3 py-1.5 text-xs font-semibold focus:outline-emerald-600"
                                        />
                                        <button
                                          onClick={async () => {
                                            try {
                                              await updateDoc(doc(db, 'users', u.id), { adminMessage: adminMsgInput || null });
                                              setAdminActiveUserId(null);
                                            } catch (e) {
                                              console.error("Failed to update user adminMessage: ", e);
                                            }
                                          }}
                                          className="bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl px-4 py-1.5 text-xs font-bold transition shadow cursor-pointer"
                                        >
                                          送出關懷
                                        </button>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

              </div>
            </div>
          )}

          {/* TAB: CALENDAR (🗓️ Google Calendar Oasis) */}
          {activeTab === 'calendar' && (
            <GoogleCalendar
              accessToken={calendarToken}
              onSetAccessToken={setCalendarToken}
              onTriggerAuth={async () => {
                try {
                  const result = await signInWithPopup(auth, googleProvider);
                  const credential = GoogleAuthProvider.credentialFromResult(result);
                  if (credential?.accessToken) {
                    setCalendarToken(credential.accessToken);
                    setCritterSpeech("Google 日曆協定串接成功！今天安排了什麼島嶼日程呀？🌿");
                  }
                } catch (err) {
                  console.error("Google Calendar Auth error: ", err);
                }
              }}
              onAddTask={async (newTask) => {
                if (!user) return;
                const taskRef = doc(db, 'users', user.uid, 'tasks', newTask.id);
                try {
                  await setDoc(taskRef, newTask);
                  setCritterSpeech("日曆日程成功遷徙入島嶼！去待辦新芽列表裡看看吧 🪴");
                } catch (e) {
                  console.error("Failed to add imported task to Firestore", e);
                }
              }}
            />
          )}

          {/* TAB 9: SETTINGS TAB */}
          {activeTab === 'settings' && (
            <div className="max-w-2xl mx-auto bg-white rounded-2xl p-6 border border-stone-200 select-none text-left space-y-6">
              <div className="border-b border-stone-100 pb-3">
                <h3 className="text-sm font-bold text-stone-850 flex items-center gap-2">
                  <Settings className="w-5 h-5 text-stone-500" />
                  蜥間系統設置 (System Settings)
                </h3>
                <p className="text-xs text-stone-450 mt-1">管理你的個人島與本地快取紀錄資源</p>
              </div>

              {/* Database reset */}
              <div className="space-y-3 bg-rose-50/30 border border-rose-200 p-4 rounded-xl">
                <h4 className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-700" />
                  危險操作區域
                </h4>
                <p className="text-xs text-stone-600 leading-relaxed">重置此系統，將徹底清空你的本地進度，包含所有心情日誌 Timeline、子任務列表、以及累計專注時間（秒）。</p>
                <button
                  type="button"
                  onClick={handleSystemRestore}
                  className="bg-rose-600 hover:bg-rose-750 text-white text-xs px-4 py-2 rounded-xl font-bold transition shadow cursor-pointer"
                >
                  數據重置 RESTORE DATA
                </button>
              </div>

              {/* Developer specifications */}
              <div className="text-xs text-stone-405 space-y-1.5 border-t border-stone-100 pt-5">
                <p className="font-semibold block text-stone-605">📄 蜥間 - 生態陪伴專注系統規格說明書</p>
                <p>• 架構底座：React 19 + TypeScript 5.8 + Tailwind CSS 4.0</p>
                <p>• 去中心化快取：本地儲存 (Local Storage)</p>
                <p>• 陪伴音波技術：HTML Web Audio API 電路式 procedural 波形合成器(非MP3，完全無網路請求)</p>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Floating alert/instruction tip */}
      <footer className="h-8 bg-white border-t border-stone-200 px-6 flex items-center justify-between text-[10px] font-mono text-stone-450 fixed bottom-0 left-0 right-0 z-50">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-emerald-700 font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> SYSTEM IN FLOW
          </span>
          <span className="hidden md:inline text-stone-300">|</span>
          <span className="hidden md:inline">蜥間個體: 守宮 (已就緒)</span>
        </div>
        <div className="flex items-center gap-3">
          <span>SERVER CODE: CJS_NODE</span>
          <span className="text-stone-300">|</span>
          <span className="text-[#3F6253] font-bold uppercase">Sync Local: 100%</span>
        </div>
      </footer>
    </div>
  );
}
