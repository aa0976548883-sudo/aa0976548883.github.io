export interface SubTask {
  id: string;
  text: string;
  completed: boolean;
}

export type TaskPriority = 'high' | 'medium' | 'stable';

export interface Task {
  id: string;
  title: string;
  dueDate?: string;
  priority: TaskPriority; // 'high' (Red), 'medium' (Yellow), 'stable' (Green)
  subTasks: SubTask[];
  category: string;
  completed: boolean;
  createdAt: string;
}

export interface MoodLog {
  id: string;
  emoji: '😊' | '😌' | '😐' | '🥺' | '😫';
  label: string;
  stressLevel: number; // 1-10
  note: string;
  timestamp: string;
}

export type EcosphereScene = 'forest' | 'rainforest' | 'desert' | 'ocean' | 'snowy' | 'night';

export type CompanionCreature = 'gecko' | 'fox' | 'jellyfish' | 'treefrog' | 'capybara' | 'cat';

export type EvolutionStage = 'wasteland' | 'recovery' | 'lush' | 'symbiosis';

export type AdventureTheme = 'history' | 'english' | 'science' | 'art';

export interface EcosphereState {
  scene: EcosphereScene;
  companion: CompanionCreature;
  stage: EvolutionStage;
  stability: number; // 0-100
  plantGrowth: number; // 0-100
  humidity: number; // 0-100
  activeTheme: AdventureTheme;
  unlockedCreatures: CompanionCreature[];
  unlockedScenes: EcosphereScene[];
}

export interface AiSuggestion {
  analysis: string;
  humidityTip: string;
  stabilityTip: string;
  prediction: string;
  recommendation: 'nano' | 'rest' | 'normal';
  suggestedSteps: string[];
}
