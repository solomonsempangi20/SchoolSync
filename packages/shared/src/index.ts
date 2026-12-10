export type Role = 'admin' | 'teacher' | 'parent' | 'student';

export interface User {
  id: string;
  name: string;
  role: Role;
}

export * from './timetable';

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
}
