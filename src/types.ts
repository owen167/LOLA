export interface User {
  id: number;
  uid: string;
  email: string;
  name: string | null;
  role: string | null;
  createdAt?: string;
}

export interface ChatSession {
  id: number;
  userId: number;
  title: string;
  createdAt: string;
}

export interface ChatMessage {
  id: number;
  sessionId: number;
  role: 'user' | 'assistant';
  content: string;
  reasoning: string | null;
  searchResults: string | null; // JSON encoded string array of matches
  createdAt: string;
}

export interface MemoryStack {
  id: number;
  userId: number;
  content: string;
  category: 'fact' | 'preference' | 'behavior' | 'summary';
  createdAt: string;
}

export interface ExperientialLearning {
  id: number;
  userId: number;
  insight: string;
  experienceSource: string;
  createdAt: string;
}

export interface LolaSettings {
  id: number;
  ownerName: string;
  customDirectives: string;
  activeModel: string;
  discordBotToken: string | null;
  discordStatus: 'online' | 'offline';
  discordPrefix: string;
  discordWebhook: string | null;
}

export interface SystemAnalytics {
  lolaMetadata: {
    name: string;
    version: string;
    compiledLanguage: string;
    engineType: string;
    deviceHost: string;
    averageInferenceSpeed: string;
  };
  metrics: {
    totalConversations: number;
    totalMessages: number;
    totalUsers: number;
    totalMemories: number;
    totalLearnings: number;
    allocatedSystemRAM: string;
    availableGGUFCache: string;
    cpuLoad: string;
  };
}
