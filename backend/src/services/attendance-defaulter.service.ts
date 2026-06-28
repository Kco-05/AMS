import { prisma } from "../prisma/prisma";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const DEFAULT_THRESHOLD = 75;

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

export interface DefaulterRecord {
  student: {
    id: string;
    usn: string;
    name: string;
  };
  section: {
    id: string;
    name: string;
    semester: number;
  };
  subject: {
    id: string;
    code: string;
    name: string;
  };
  classesConducted: number;
  classesAttended: number;
  classesAbsent: number;
  percentage: number;
}

export interface DefaulterResult {
  threshold: number;
  count: number;
  students: DefaulterRecord[];
}

// ---------------------------------------------------------------------------
// Service Function
// ---------------------------------------------------------------------------

/**
 * Returns all (student, subject) pairs below the attendance threshold for
 * the given department.
 *
 * Strategy — single query, zero N+1:
 *   1. Fetch every attendance row for the department in one findMany with
 *      nested includes for student, section, and subject.
 *   2. Group by (studentId, subjectId) in-memory.
 *   3. Compute percentage; keep only those below the threshold.
 *   4. Sort deterministically: subject code ASC, then student USN ASC.
 */
export async function getAttendanceDefaulters(
  departmentId: string,
  threshold: number,
): Promise<DefaulterResult> {
  // -------------------------------------------------------------------------
  // One query — all attendance rows for the department
  // -------------------------------------------------------------------------
  const rows = await prisma.attendance.findMany({
    where: {
      session: {
        assignment: {
          offering: {
            deptSubject: { departmentId },
          },
        },
      },
      // Only rows for active students in the department
      student: { departmentId, isActive: true },
    },
    select: {
      status: true,
      student: {
        select: {
          id: true,
          usn: true,
          user: { select: { name: true } },
          section: {
            select: {
              id: true,
              name: true,
              semester: true,
            },
          },
        },
      },
      session: {
        select: {
          assignment: {
            select: {
              offering: {
                select: {
                  deptSubject: {
                    select: {
                      subject: {
                        select: {
                          id: true,
                          code: true,
                          name: true,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  // -------------------------------------------------------------------------
  // Group by composite key: studentId + subjectId
  // -------------------------------------------------------------------------
  type GroupKey = string; // `${studentId}::${subjectId}`

  const groupMap = new Map<
    GroupKey,
    {
      student: { id: string; usn: string; name: string };
      section: { id: string; name: string; semester: number };
      subject: { id: string; code: string; name: string };
      present: number;
      absent: number;
    }
  >();

  for (const row of rows) {
    const subject = row.session.assignment.offering.deptSubject.subject;
    const { student } = row;
    const key: GroupKey = `${student.id}::${subject.id}`;

    if (!groupMap.has(key)) {
      groupMap.set(key, {
        student: {
          id: student.id,
          usn: student.usn,
          name: student.user.name,
        },
        section: student.section,
        subject,
        present: 0,
        absent: 0,
      });
    }

    const entry = groupMap.get(key)!;
    if (row.status === "PRESENT") {
      entry.present += 1;
    } else {
      entry.absent += 1;
    }
  }

  // -------------------------------------------------------------------------
  // Compute percentages and filter defaulters
  // -------------------------------------------------------------------------
  const defaulters: DefaulterRecord[] = [];

  for (const entry of groupMap.values()) {
    const classesConducted = entry.present + entry.absent;

    // Skip students with no classes conducted (spec requirement)
    if (classesConducted === 0) continue;

    const percentage =
      Math.round((entry.present / classesConducted) * 10000) / 100;

    if (percentage <= threshold) {
      defaulters.push({
        student: entry.student,
        section: entry.section,
        subject: entry.subject,
        classesConducted,
        classesAttended: entry.present,
        classesAbsent: entry.absent,
        percentage,
      });
    }
  }

  // -------------------------------------------------------------------------
  // Deterministic sort: subject code ASC, then student USN ASC
  // -------------------------------------------------------------------------
  defaulters.sort((a, b) => {
    const subjectCmp = a.subject.code.localeCompare(b.subject.code);
    if (subjectCmp !== 0) return subjectCmp;
    return a.student.usn.localeCompare(b.student.usn);
  });

  return {
    threshold,
    count: defaulters.length,
    students: defaulters,
  };
}

