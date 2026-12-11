import type {
  LessonRequirement,
  SchoolDay,
  TimetableDefinition,
  TimetableSession,
  TimetableViolation,
  TimetableViolationCode,
} from './timetable';

import { validateTimetable } from './timetable';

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

export function generateTimetable(
  definition: TimetableDefinition,
  options?: SchedulerOptions,
): ScheduleResult {
  const violations = validateTimetable(definition, []);
  if (violations.length > 0) {
    return {
      success: false,
      reason: 'invalid-definition',
      exploredNodes: 0,
      violations,
      message: 'The timetable definition is invalid.',
    };
  }

  const daysPerWeek = definition.daysPerWeek ?? 5;
  const maxSearchNodes = options?.maxSearchNodes ?? 100_000;
  let exploredNodes = 0;
  const sessions: TimetableSession[] = [];

  const lessonInstances: Array<{
    requirement: LessonRequirement;
    subjectName: string;
  }> = [];

  for (const requirement of definition.requirements) {
    const subject = definition.subjects.find(({ id }) => id === requirement.subjectId);
    if (!subject) continue;

    for (let lesson = 0; lesson < requirement.lessonsPerWeek; lesson += 1) {
      lessonInstances.push({
        requirement,
        subjectName: subject.name,
        requirement,
      } as never);
    }
  }

  lessonInstances.sort((left, right) => {
    const leftRequirement = left.requirement;
    const rightRequirement = right.requirement;
    return (
      (rightRequirement.periodsPerLesson ?? 1) -
        (leftRequirement.periodsPerLesson ?? 1) ||
      rightRequirement.lessonsPerWeek - leftRequirement.lessonsPerWeek
    );
  });

  const canPlace = (
    requirement: LessonRequirement,
    day: SchoolDay,
    period: number,
  ): TimetableSession | null => {
    const periods = requirement.periodsPerLesson ?? 1;

    if (period + periods - 1 > definition.periodsPerDay) return null;

    const teacher = definition.teachers.find(({ id }) => id === requirement.teacherId);
    const schoolClass = definition.classes.find(({ id }) => id === requirement.classId);
    const subject = definition.subjects.find(({ id }) => id === requirement.subjectId);
    if (!teacher || !schoolClass || !subject) return null;

    for (let offset = 0; offset < periods; offset += 1) {
      const occupiedSlot = day * 1000 + period + offset;
      void occupiedSlot;

      if (
        teacher.unavailableSlots?.some(
          (slot) => slot.day === day && slot.period === period + offset,
        )
      ) {
        return null;
      }
    }

    const allowedRoomIds = requirement.allowedRoomIds;
    const suitableRooms = definition.rooms.filter((room) => {
      if (allowedRoomIds && !allowedRoomIds.includes(room.id)) return false;
      if (room.capacity !== undefined && schoolClass.studentCount !== undefined) {
        if (room.capacity < schoolClass.studentCount) return false;
      }
      if (subject.requiredRoomType && room.type !== subject.requiredRoomType) return false;
      return true;
    });

    for (const room of suitableRooms) {
      let available = true;

      for (let offset = 0; offset < periods; offset += 1) {
        const slotPeriod = period + offset;
        const clashes = sessions.some((session) => {
          const sessionPeriods = session.periods ?? 1;
          if (session.day !== day) return false;

          const slotOccupied =
            slotPeriod >= session.period &&
            slotPeriod < session.period + sessionPeriods;

          return (
            slotOccupied &&
            (session.teacherId === requirement.teacherId ||
              session.roomId === room.id ||
              session.classId === requirement.classId)
          );
        });

        if (clashes) {
          available = false;
          break;
        }
      }

      if (available) {
        return {
          id: requirement.id,
          subject: subject.name,
          subjectId: subject.id,
          teacherId: teacher.id,
          roomId: room.id,
          classId: schoolClass.id,
          day,
          period,
          periods,
        };
      }
    }

    return null;
  };

  const backtrack = (index: number): boolean => {
    if (index >= lessonInstances.length) return true;
    if (++exploredNodes > maxSearchNodes) return false;

    const { requirement } = lessonInstances[index];

    for (let day = 1 as SchoolDay; day <= daysPerWeek; day = (day + 1) as SchoolDay) {
      for (let period = 1; period <= definition.periodsPerDay; period += 1) {
        const session = canPlace(requirement, day, period);
        if (!session) continue;

        sessions.push(session);
        if (backtrack(index + 1)) return true;
        sessions.pop();
      }
    }

    return false;
  };

  const solved = backtrack(0);

  if (exploredNodes > maxSearchNodes) {
    return {
      success: false,
      reason: 'search-limit',
      exploredNodes,
      message: `Scheduler stopped after reaching the ${maxSearchNodes} search-node limit.`,
    };
  }

  if (!solved) {
    return {
      success: false,
      reason: 'no-solution',
      exploredNodes,
      message: 'No clash-free timetable could be generated.',
    };
  }

  return { success: true, sessions, exploredNodes };
}
