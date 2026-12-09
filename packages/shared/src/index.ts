export type Role = 'admin' | 'teacher' | 'parent' | 'student';

export interface User {
  id: string;
  name: string;
  role: Role;
}

export interface TimetableSession {
  id: string;
  subject: string;
  teacherId: string;
  roomId: string;
  classId: string;
  day: number;
  period: number;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
}
