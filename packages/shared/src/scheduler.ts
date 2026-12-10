import type { LessonRequirement, SchoolDay, TimeSlot, TimetableDefinition, TimetableSession, TimetableViolation, TimetableViolationCode } from './timetable';

export interface SchedulerOptions {
  /** Maximum recursive search nodes before returning a search-limit result. Defaults to 100,000. */
  maxSearchNodes?: number;
}

export type ScheduleResult =
  | { success: true; sessions: TimetableSession[]; exploredNodes: number }
  | {
      success: false;
      reason: 'invalid-definition' | 'no-solution' | 'search-limit';
      exploredNodes: number;
      violations?: TimetableViolation[];
      message: string;
    };

export function generateTimetable(definition: TimetableDefinition, options?: SchedulerOptions): ScheduleResult;
export * from './scheduler';