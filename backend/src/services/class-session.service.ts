import { Prisma } from "@prisma/client";

import { prisma } from "../prisma/prisma";

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

export interface ClassSessionInput {
  assignmentId: string;
  sessionDate: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  topic?: string;
}

export interface ClassSessionFilters {
  assignmentId?: string;
  academicYearId?: string;
  createdById?: string;
}

// ---------------------------------------------------------------------------
// Custom Errors
// ---------------------------------------------------------------------------

export class ClassSessionNotFoundError extends Error {
  constructor() {
    super("Class session not found");
  }
}

export class InvalidClassSessionReferenceError extends Error {
  constructor() {
    super("Teaching assignment does not exist");
  }
}

export class AssignmentOwnershipError extends Error {
  constructor() {
    super("You are not authorized to create sessions for this teaching assignment");
  }
}

export class InactiveOfferingError extends Error {
  constructor() {
    super("Cannot create a class session for a teaching assignment with an inactive semester offering");
  }
}

export class FutureDateError extends Error {
  constructor() {
    super("Class session date cannot be in the future");
  }
}

export class InvalidTimeRangeError extends Error {
  constructor() {
    super("End time must be after start time");
  }
}

export class OverlappingSessionError extends Error {
  constructor() {
    super(
      "A class session already exists for this assignment with an overlapping time range on the same date",
    );
  }
}

// ---------------------------------------------------------------------------
// Prisma Include Shape
// ---------------------------------------------------------------------------

const classSessionInclude = {
  assignment: {
    include: {
      teacher: {
        select: {
          id: true,
          employeeId: true,
          departmentId: true,
          user: { select: { id: true, name: true, email: true } },
          department: true,
        },
      },
      offering: {
        include: {
          deptSubject: {
            include: { subject: true, department: true },
          },
          academicYear: true,
        },
      },
      section: {
        include: { department: true, academicYear: true },
      },
    },
  },
  createdBy: {
    select: {
      id: true,
      employeeId: true,
      user: { select: { id: true, name: true, email: true } },
    },
  },
  academicYear: true,
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Parses "HH:MM" into a Date anchored on the Unix epoch (1970-01-01 UTC).
 * Prisma stores @db.Time as epoch-anchored DateTime values.
 */
function parseTimeToDate(time: string): Date {
  const [hh, mm] = time.split(":");
  return new Date(
    `1970-01-01T${hh.padStart(2, "0")}:${mm.padStart(2, "0")}:00.000Z`,
  );
}

/**
 * Parses "YYYY-MM-DD" to a Date at midnight UTC.
 * Prisma stores @db.Date as midnight-UTC DateTime values.
 */
function parseDateToDate(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

/** Returns today's date as a YYYY-MM-DD string in UTC. */
function getTodayDateString(): string {
  return new Date().toISOString().split("T")[0];
}

// ---------------------------------------------------------------------------
// Service Functions
// ---------------------------------------------------------------------------

export async function createClassSession(input: ClassSessionInput, teacherId: string) {
  // 1. Reject future dates
  if (input.sessionDate > getTodayDateString()) {
    throw new FutureDateError();
  }

  // 2. Parse and validate time range
  const startTimeDt = parseTimeToDate(input.startTime);
  const endTimeDt = parseTimeToDate(input.endTime);

  if (endTimeDt <= startTimeDt) {
    throw new InvalidTimeRangeError();
  }

  // 3. Fetch assignment with offering active status
  const assignment = await prisma.teachingAssignment.findUnique({
    where: { id: input.assignmentId },
    select: {
      id: true,
      teacherId: true,
      academicYearId: true,
      offering: { select: { isActive: true } },
    },
  });

  if (!assignment) {
    throw new InvalidClassSessionReferenceError();
  }

  // 4. Ownership: only the assigned teacher may create sessions
  if (assignment.teacherId !== teacherId) {
    throw new AssignmentOwnershipError();
  }

  // 5. Offering must be active
  if (!assignment.offering.isActive) {
    throw new InactiveOfferingError();
  }

  // 6. Overlap check: same assignment + date + overlapping time window
  const sessionDateDt = parseDateToDate(input.sessionDate);

  const overlapping = await prisma.classSession.findFirst({
    where: {
      assignmentId: input.assignmentId,
      sessionDate: sessionDateDt,
      // Two intervals [A, B] and [C, D] overlap when A < D AND B > C
      startTime: { lt: endTimeDt },
      endTime: { gt: startTimeDt },
    },
    select: { id: true },
  });

  if (overlapping) {
    throw new OverlappingSessionError();
  }

  // 7. Create — academicYearId auto-resolved from assignment
  return prisma.classSession.create({
    data: {
      assignmentId: input.assignmentId,
      academicYearId: assignment.academicYearId,
      sessionDate: sessionDateDt,
      startTime: startTimeDt,
      endTime: endTimeDt,
      topic: input.topic?.trim() || null,
      createdById: teacherId,
    },
    include: classSessionInclude,
  });
}

export async function getClassSessions(filters: ClassSessionFilters = {}) {
  return prisma.classSession.findMany({
    where: {
      ...(filters.assignmentId ? { assignmentId: filters.assignmentId } : {}),
      ...(filters.academicYearId ? { academicYearId: filters.academicYearId } : {}),
      ...(filters.createdById ? { createdById: filters.createdById } : {}),
    },
    include: classSessionInclude,
    orderBy: [{ sessionDate: "desc" }, { startTime: "asc" }],
  });
}

export async function getClassSessionById(id: string) {
  const session = await prisma.classSession.findUnique({
    where: { id },
    include: classSessionInclude,
  });

  if (!session) {
    throw new ClassSessionNotFoundError();
  }

  return session;
}
