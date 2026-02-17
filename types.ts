
export type Role = 'user' | 'model';

export interface Message {
  id: string;
  role: Role;
  text: string;
  timestamp: Date;
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  isSidebarOpen: boolean;
}

export interface ZaraNotification {
  id: string;
  message: string;
  type: 'check-in' | 'encouragement' | 'thought';
}

export interface MoodOption {
  emoji: string;
  label: string;
  color: string;
}
