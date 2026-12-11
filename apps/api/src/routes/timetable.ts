import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  generateTimetable,
  validateTimetable,
  type TimetableDefinition,
  type TimetableSession,
} from '@schoolsync/shared';

const timeSlotSchema = z.object({
  day: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  period: z.number().int().positive(),
});

const timetableDefinitionSchema = z.object({
  teachers: z.array(z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    unavailableSlots: z.array(timeSlotSchema).optional(),
  })).min(1),
  rooms: z.array(z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    capacity: z.number().int().positive().optional(),
    type: z.string().min(1).optional(),
  })).min(1),
  classes: z.array(z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    studentCount: z.number().int().positive().optional(),
  })).min(1),
  subjects: z.array(z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    requiredRoomType: z.string().min(1).optional(),
  })).min(1),
  requirements: z.array(z.object({
    id: z.string().min(1),
    classId: z.string().min(1),
    subjectId: z.string().min(1),
    teacherId: z.string().min(1),
    lessonsPerWeek: z.number().int().positive(),
    periodsPerLesson: z.number().int().positive().optional(),
    allowedRoomIds: z.array(z.string().min(1)).optional(),
  })).min(1),
  periodsPerDay: z.number().int().positive(),
  daysPerWeek: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]).optional(),
});

const timetableSessionSchema = z.object({
  id: z.string().min(1),
  subject: z.string().min(1),
  subjectId: z.string().min(1).optional(),
  teacherId: z.string().min(1),
  roomId: z.string().min(1),
  classId: z.string().min(1),
  day: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  period: z.number().int().positive(),
  periods: z.number().int().positive().optional(),
});

export const timetableRouter = Router();

// POST /api/timetable/generate
// Generate a clash-free timetable from a complete timetable definition.
timetableRouter.post('/generate', (request: Request, response: Response) => {
  const parsed = timetableDefinitionSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      error: 'Invalid timetable definition',
      issues: parsed.error.issues,
    });
    return;
  }

  const definition = parsed.data as TimetableDefinition;
  const maxSearchNodes = typeof request.query.maxSearchNodes === 'string'
    ? Number(request.query.maxSearchNodes)
    : undefined;

  const result = generateTimetable(definition, {
    maxSearchNodes:
      maxSearchNodes !== undefined && Number.isInteger(maxSearchNodes) && maxSearchNodes > 0
        ? maxSearchNodes
        : undefined,
  });

  if (!result.success) {
    const status = result.reason === 'invalid-definition' ? 400 : 422;
    response.status(status).json(result);
    return;
  }

  response.status(200).json(result);
});

// POST /api/timetable/validate
// Validate submitted timetable sessions against the supplied definition.
timetableRouter.post('/validate', (request: Request, response: Response) => {
  const requestSchema = z.object({
    definition: timetableDefinitionSchema,
    sessions: z.array(timetableSessionSchema),
  });

  const parsed = requestSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      error: 'Invalid timetable validation request',
      issues: parsed.error.issues,
    });
    return;
  }

  const violations = validateTimetable(
    parsed.data.definition as TimetableDefinition,
    parsed.data.sessions as TimetableSession[],
  );

  response.status(200).json({
    valid: violations.length === 0,
    violations,
  });
});
