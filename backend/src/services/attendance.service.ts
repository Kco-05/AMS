import type { AttendanceStatus } from "@prisma/client";

import { prisma } from "../prisma/prisma";

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

export interface AttendanceRecord {
  studentId: string;
  status: AttendanceStatus;
  remarks?: string;
}

export interface AttendanceBulkInput {
  sessionId: string;
  records: AttendanceRecord[];
}

export interface AttendancePatchInput {
  status?: AttendanceStatus;
  remarks?: string;
  reason?: string;
}

export interface AttendanceFilters {
  sessionId?: string;
  studentId?: string;
}

// ---------------------------------------------------------------------------
// Custom Errors
// ---------------------------------------------------------------------------

export class AttendanceNotFoundError extends Error {
  constructor() {
    super("Attendance record not found");
  }
}

export class SessionNotFoundError extends Error {
  constructor() {
    super("Class session not found");
  }
}

export class DuplicateAttendanceError extends Error {
  constructor() {
    super("Attendance has already been marked for one or more students in this session");
  }
}

export class AttendanceOwnershipError extends Error {
  constructor() {
    super("You are not authorized to manage attendance for this session");
  }
}

export class StudentSectionMismatchError extends Error {
  constructor() {
    super("One or more students do not belong to the section for this teaching assignment");
  }
}

export class MissingReasonError extends Error {
  constructor() {
    super("A reason must be provided when changing attendance status");
  }
}

// ---------------------------------------------------------------------------
// Prisma Include Shape
// ---------------------------------------------------------------------------

const attendanceInclude = {
  session: {
    include: {
      assignment: {
        include: {
          teacher: {
            select: {
              id: true,
              employeeId: true,
              user: { select: { id: true, name: true } },
            },
          },
          offering: {
            include: {
              deptSubject: {
                include: { subject: true, department: true },
              },
            },
          },
          section: true,
        },
      },
    },
  },
  student: {
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  },
  modifiedBy: {
    select: {
      id: true,
      employeeId: true,
      user: { select: { name: true } },
    },
  },
};

// ---------------------------------------------------------------------------
// Extensibility Hook: Attendance Freeze Window
// ---------------------------------------------------------------------------

/**
 * Guards attendance updates against a potential future freeze window.
 *
 * Currently always allows updates. To add a freeze policy without changing
 * any other files, implement the check here:
 *
 * @example
 * // Freeze after N days from session date:
 * const FREEZE_DAYS = Number(process.env.ATTENDANCE_FREEZE_DAYS ?? 0);
 * if (FREEZE_DAYS > 0) {
 *   const cutoff = new Date();
 *   cutoff.setUTCDate(cutoff.getUTCDate() - FREEZE_DAYS);
 *   if (sessionDate < cutoff) throw new AttendanceFrozenError();
 * }
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
async function assertAttendanceIsEditable(_attendanceId: string): Promise<void> {
  // Hook intentionally empty — freeze logic added here in future
}

// ---------------------------------------------------------------------------
// Service Functions
// ---------------------------------------------------------------------------

export async function markAttendance(input: AttendanceBulkInput, teacherId: string) {
  if (!input.records || input.records.length === 0) {
    throw new Error("At least one attendance record is required");
  }

  // 1. Fetch and validate the session
  const session = await prisma.classSession.findUnique({
    where: { id: input.sessionId },
    include: {
      assignment: {
        select: { teacherId: true, sectionId: true },
      },
    },
  });

  if (!session) {
    throw new SessionNotFoundError();
  }

  // 2. Ownership: only the teacher who owns the assignment can mark attendance
  if (session.assignment.teacherId !== teacherId) {
    throw new AttendanceOwnershipError();
  }

  const studentIds = input.records.map((r) => r.studentId);
  const { sectionId } = session.assignment;

  // 3. Validate all students belong to the assignment's section and are active
  const validStudents = await prisma.student.findMany({
    where: { sectionId, isActive: true, id: { in: studentIds } },
    select: { id: true },
  });

  const validStudentIds = new Set(validStudents.map((s) => s.id));
  const invalidStudents = studentIds.filter((id) => !validStudentIds.has(id));

  if (invalidStudents.length > 0) {
    throw new StudentSectionMismatchError();
  }

  return prisma.$transaction(async (tx) => {
    // 4. Duplicate check inside the transaction for atomicity
    const existing = await tx.attendance.findFirst({
      where: {
        sessionId: input.sessionId,
        studentId: { in: studentIds },
      },
      select: { studentId: true },
    });

    if (existing) {
      throw new DuplicateAttendanceError();
    }

    // 5. Bulk insert
    await tx.attendance.createMany({
      data: input.records.map((r) => ({
        sessionId: input.sessionId,
        studentId: r.studentId,
        status: r.status,
        remarks: r.remarks?.trim() || null,
      })),
    });

    // 6. Return created records with full relations
    const records = await tx.attendance.findMany({
      where: { sessionId: input.sessionId },
      include: attendanceInclude,
      orderBy: { createdAt: "asc" },
    });

    return { count: records.length, records };
  });
}

export async function updateAttendance(
  id: string,
  patch: AttendancePatchInput,
  teacherId: string,
) {
  // Fetch existing record with session ownership info
  const existing = await prisma.attendance.findUnique({
    where: { id },
    include: {
      session: {
        include: {
          assignment: { select: { teacherId: true } },
        },
      },
    },
  });

  if (!existing) {
    throw new AttendanceNotFoundError();
  }

  // Ownership: teacher must own the session's assignment
  if (existing.session.assignment.teacherId !== teacherId) {
    throw new AttendanceOwnershipError();
  }

  // Check freeze window (extensibility hook — currently a no-op)
  await assertAttendanceIsEditable(id);

  // Require reason when status changes
  const statusChanging = patch.status !== undefined && patch.status !== existing.status;

  if (statusChanging && !patch.reason?.trim()) {
    throw new MissingReasonError();
  }

  return prisma.$transaction(async (tx) => {
    // Write audit trail only when status actually changes
    if (statusChanging) {
      await tx.attendanceAudit.create({
        data: {
          attendanceId: id,
          oldStatus: existing.status,
          newStatus: patch.status!,
          changedById: teacherId,
          reason: patch.reason!.trim(),
        },
      });
    }

    return tx.attendance.update({
      where: { id },
      data: {
        ...(patch.status !== undefined ? { status: patch.status } : {}),
        ...(patch.remarks !== undefined ? { remarks: patch.remarks?.trim() || null } : {}),
        modifiedById: teacherId,
        modifiedAt: new Date(),
      },
      include: attendanceInclude,
    });
  });
}

export async function getAttendanceForSession(sessionId: string) {
  return prisma.attendance.findMany({
    where: { sessionId },
    include: attendanceInclude,
    orderBy: { createdAt: "asc" },
  });
}

export async function getAttendanceById(id: string) {
  const record = await prisma.attendance.findUnique({
    where: { id },
    include: attendanceInclude,
  });

  if (!record) {
    throw new AttendanceNotFoundError();
  }

  return record;
}

export async function getAttendanceForStudent(studentId: string) {
  return prisma.attendance.findMany({
    where: { studentId },
    include: attendanceInclude,
    orderBy: { session: { sessionDate: "desc" } },
  });
}

/**
 * Computes a live per-subject attendance summary for a student.
 * Designed to be replaced by a pre-aggregated AttendanceSummary table query
 * in the future without changing the controller interface.
 */
export async function getAttendanceSummaryForStudent(studentId: string) {
  const records = await prisma.attendance.findMany({
    where: { studentId },
    include: {
      session: {
        include: {
          assignment: {
            include: {
              offering: {
                include: {
                  deptSubject: {
                    include: { subject: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  // Group by subject
  const summaryMap = new Map<
    string,
    {
      subject: { id: string; code: string; name: string; credits: number };
      present: number;
      absent: number;
    }
  >();

  for (const record of records) {
    const { subject } = record.session.assignment.offering.deptSubject;

    if (!summaryMap.has(subject.id)) {
      summaryMap.set(subject.id, { subject, present: 0, absent: 0 });
    }

    const entry = summaryMap.get(subject.id)!;
    if (record.status === "PRESENT") {
      entry.present++;
    } else {
      entry.absent++;
    }
  }

  return Array.from(summaryMap.values())
    .map(({ subject, present, absent }) => {
      const classesConducted = present + absent;
      const percentage =
        classesConducted > 0
          ? Math.round((present / classesConducted) * 10000) / 100
          : 0;

      return {
        subject,
        classesConducted,
        classesAttended: present,
        classesAbsent: absent,
        percentage,
      };
    })
    .sort((a, b) => a.subject.code.localeCompare(b.subject.code));
}

export async function getTeacherAttendanceAudits(teacherId: string) {
  return prisma.attendanceAudit.findMany({
    where: {
      attendance: {
        session: {
          assignment: {
            teacherId
          }
        }
      }
    },
    include: {
      attendance: {
        include: {
          session: true,
          student: {
            include: {
              user: { select: { name: true } }
            }
          }
        }
      }
    },
    orderBy: { changedAt: "desc" }
  });
}

