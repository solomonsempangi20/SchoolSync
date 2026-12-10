export type SchoolDay = 1 | 2 | 3 | 4 | 5;

export interface TimeSlot {
  /** Monday is 1 and Friday is 5. */
  day: SchoolDay;
  /** One-based period number within the school day. */
  period: number;
}

export interface TimetableTeacher {
  id: string;
  name: string;
  unavailableSlots?: TimeSlot[];
}

export interface TimetableRoom {
  id: string;
  name: string;
  capacity?: number;
  type?: string;
}

export interface TimetableClass {
  id: string;
  name: string;
  studentCount?: number;
}

export interface TimetableSubject {
  id: string;
  name: string;
  requiredRoomType?: string;
}

/** A weekly teaching requirement the scheduler must place. */
export interface LessonRequirement {
  id: string;
  classId: string;
  subjectId: string;
  teacherId: string;
  lessonsPerWeek: number;
  /** If present, each lesson occupies this many consecutive periods. Defaults to 1. */
  periodsPerLesson?: number;
  /** Rooms that are permitted for this lesson. Omit to allow any suitable room. */
  allowedRoomIds?: string[];
}

export interface TimetableDefinition {
  teachers: TimetableTeacher[];
  rooms: TimetableRoom[];
  classes: TimetableClass[];
  subjects: TimetableSubject[];
  requirements: LessonRequirement[];
  periodsPerDay: number;
  daysPerWeek?: number;
}

/** One placed lesson. Multi-period lessons occupy consecutive slots from `period`. */
export interface TimetableSession {
  id: string;
  subject: string;
  subjectId?: string;
  teacherId: string;
  roomId: string;
  classId: string;
  day: SchoolDay;
  period: number;
  periods?: number;
}

export type TimetableViolationCode =
  | 'duplicate-id'
  | 'invalid-configuration'
  | 'invalid-session'
  | 'unknown-teacher'
  | 'unknown-room'
  | 'unknown-class'
  | 'unknown-subject'
  | 'teacher-clash'
  | 'room-clash'
  | 'class-clash'
  | 'teacher-unavailable'
  | 'room-capacity'
  | 'room-type'
  | 'room-not-allowed';

export interface TimetableViolation {
  code: TimetableViolationCode;
  message: string;
  sessionIds: string[];
  slot?: TimeSlot;
}

/**
 * Check schedule configuration and assignments without mutating either argument.
 * Collision checks account for every occupied period in a multi-period lesson.
 */
export function validateTimetable(
  definition: TimetableDefinition,
  sessions: TimetableSession[],
): TimetableViolation[] {
  const violations: TimetableViolation[] = [];
  const daysPerWeek = definition.daysPerWeek ?? 5;

  if (
    !Number.isInteger(definition.periodsPerDay) ||
    definition.periodsPerDay < 1 ||
    !Number.isInteger(daysPerWeek) ||
    daysPerWeek < 1 ||
    daysPerWeek > 5
  ) {
    violations.push({
      code: 'invalid-configuration',
      message: 'periodsPerDay must be positive and daysPerWeek must be between 1 and 5.',
      sessionIds: [],
    });
    return violations;
  }

  const uniqueIds = (kind: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) {
        violations.push({
          code: 'duplicate-id',
          message: `Duplicate ${kind} id: ${id}.`,
          sessionIds: [],
        });
      }
      seen.add(id);
    }
  };

  uniqueIds('teacher', definition.teachers.map(({ id }) => id));
  uniqueIds('room', definition.rooms.map(({ id }) => id));
  uniqueIds('class', definition.classes.map(({ id }) => id));
  uniqueIds('subject', definition.subjects.map(({ id }) => id));
  uniqueIds('requirement', definition.requirements.map(({ id }) => id));

  for (const requirement of definition.requirements) {
    if (!definition.classes.some(({ id }) => id === requirement.classId)) {
      violations.push({ code: 'unknown-class', message: `Requirement ${requirement.id} references unknown class ${requirement.classId}.`, sessionIds: [] });
    }
    if (!definition.teachers.some(({ id }) => id === requirement.teacherId)) {
      violations.push({ code: 'unknown-teacher', message: `Requirement ${requirement.id} references unknown teacher ${requirement.teacherId}.`, sessionIds: [] });
    }
    if (!definition.subjects.some(({ id }) => id === requirement.subjectId)) {
      violations.push({ code: 'unknown-subject', message: `Requirement ${requirement.id} references unknown subject ${requirement.subjectId}.`, sessionIds: [] });
    }
    if (!Number.isInteger(requirement.lessonsPerWeek) || requirement.lessonsPerWeek < 1) {
      violations.push({ code: 'invalid-configuration', message: `Requirement ${requirement.id} must have at least one lesson per week.`, sessionIds: [] });
    }
    if (requirement.periodsPerLesson !== undefined && (!Number.isInteger(requirement.periodsPerLesson) || requirement.periodsPerLesson < 1)) {
      violations.push({ code: 'invalid-configuration', message: `Requirement ${requirement.id} periodsPerLesson must be a positive integer.`, sessionIds: [] });
    }
  }

  const teachers = new Map(definition.teachers.map((teacher) => [teacher.id, teacher]));
  const rooms = new Map(definition.rooms.map((room) => [room.id, room]));
  const classes = new Map(definition.classes.map((schoolClass) => [schoolClass.id, schoolClass]));
  const subjects = new Map(definition.subjects.map((subject) => [subject.id, subject]));
  const requirements = new Map(definition.requirements.map((requirement) => [requirement.id, requirement]));
  const occupied = new Map<string, TimetableSession>();

  for (const session of sessions) {
    const periods = session.periods ?? 1;
    if (
      !Number.isInteger(session.day) || session.day < 1 || session.day > daysPerWeek ||
      !Number.isInteger(session.period) || session.period < 1 ||
      !Number.isInteger(periods) || periods < 1 || session.period + periods - 1 > definition.periodsPerDay
    ) {
      violations.push({
        code: 'invalid-session',
        message: `Session ${session.id} has a day or period range outside the configured school week.`,
        sessionIds: [session.id],
      });
      continue;
    }

    const schoolClass = classes.get(session.classId);
    const teacher = teachers.get(session.teacherId);
    const room = rooms.get(session.roomId);
    const subject = session.subjectId ? subjects.get(session.subjectId) : undefined;
    const requirement = requirements.get(session.id);

    if (!schoolClass) violations.push({ code: 'unknown-class', message: `Session ${session.id} references unknown class ${session.classId}.`, sessionIds: [session.id] });
    if (!teacher) violations.push({ code: 'unknown-teacher', message: `Session ${session.id} references unknown teacher ${session.teacherId}.`, sessionIds: [session.id] });
    if (!room) violations.push({ code: 'unknown-room', message: `Session ${session.id} references unknown room ${session.roomId}.`, sessionIds: [session.id] });
    if (session.subjectId && !subject) violations.push({ code: 'unknown-subject', message: `Session ${session.id} references unknown subject ${session.subjectId}.`, sessionIds: [session.id] });

    if (room && schoolClass?.studentCount !== undefined && room.capacity !== undefined && room.capacity < schoolClass.studentCount) {
      violations.push({ code: 'room-capacity', message: `Room ${room.id} is too small for class ${schoolClass.id}.`, sessionIds: [session.id] });
    }
    if (room && subject?.requiredRoomType && room.type !== subject.requiredRoomType) {
      violations.push({ code: 'room-type', message: `Room ${room.id} does not meet the room type required by ${subject.name}.`, sessionIds: [session.id] });
    }
    if (requirement?.allowedRoomIds && !requirement.allowedRoomIds.includes(session.roomId)) {
      violations.push({ code: 'room-not-allowed', message: `Room ${room?.name ?? session.roomId} is not allowed for requirement ${requirement.id}.`, sessionIds: [session.id] });
    }

    for (let offset = 0; offset < periods; offset += 1) {
      const slot = { day: session.day, period: session.period + offset } as TimeSlot;
      if (teacher?.unavailableSlots?.some((unavailable) => unavailable.day === slot.day && unavailable.period === slot.period)) {
        violations.push({ code: 'teacher-unavailable', message: `Teacher ${teacher.name} is unavailable at day ${slot.day}, period ${slot.period}.`, sessionIds: [session.id], slot });
      }

      const resources = [
        { key: `teacher:${session.teacherId}`, code: 'teacher-clash' as const, label: 'Teacher' },
        { key: `room:${session.roomId}`, code: 'room-clash' as const, label: 'Room' },
        { key: `class:${session.classId}`, code: 'class-clash' as const, label: 'Class' },
      ];
      for (const resource of resources) {
        const key = `${resource.key}:${slot.day}:${slot.period}`;
        const prior = occupied.get(key);
        if (prior) {
          violations.push({
            code: resource.code,
            message: `${resource.label} is assigned to overlapping sessions at day ${slot.day}, period ${slot.period}.`,
            sessionIds: [prior.id, session.id],
            slot,
          });
        } else {
          occupied.set(key, session);
        }
      }
    }
  }

  return violations;
}
