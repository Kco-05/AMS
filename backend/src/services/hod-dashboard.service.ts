import { prisma } from "../prisma/prisma";

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

export interface DepartmentInfo {
  id: string;
  code: string;
  name: string;
}

export interface DashboardStatistics {
  teachers: number;
  students: number;
  sections: number;
  subjects: number;
  semesterOfferings: number;
  activeSemesterOfferings: number;
  teachingAssignments: number;
  classSessions: number;
}

export interface AttendanceSummary {
  totalClasses: number;
  totalPresent: number;
  totalAbsent: number;
  averageAttendance: number;
}

export interface HodDashboard {
  department: DepartmentInfo;
  statistics: DashboardStatistics;
  attendance: AttendanceSummary;
}

// ---------------------------------------------------------------------------
// Custom Errors
// ---------------------------------------------------------------------------

export class TeacherProfileNotFoundError extends Error {
  constructor() {
    super("Teacher profile not found.");
  }
}

export class NotHodError extends Error {
  constructor() {
    super("Only HOD can access this dashboard.");
  }
}

// ---------------------------------------------------------------------------
// Service Functions
// ---------------------------------------------------------------------------

/**
 * Resolves the HOD teacher record for the authenticated user.
 * Throws TeacherProfileNotFoundError if no Teacher profile exists.
 * Throws NotHodError if the teacher is not an HOD.
 */
export async function resolveHodTeacher(userId: string) {
  const teacher = await prisma.teacher.findUnique({
    where: { userId },
    select: {
      id: true,
      isHod: true,
      isActive: true,
      departmentId: true,
      department: {
        select: {
          id: true,
          code: true,
          name: true,
        },
      },
    },
  });

  if (!teacher) {
    throw new TeacherProfileNotFoundError();
  }

  if (!teacher.isHod) {
    throw new NotHodError();
  }

  return teacher;
}

/**
 * Fetches the full HOD dashboard for the given department.
 * All queries are scoped exclusively to departmentId — the client never supplies it.
 * Runs all aggregate queries in parallel to avoid N+1.
 */
export async function getHodDashboard(
  department: DepartmentInfo,
  departmentId: string,
): Promise<HodDashboard> {
  // ---------------------------------------------------------------------------
  // Parallel aggregate queries — zero sequential round-trips
  // ---------------------------------------------------------------------------
  const [
    teacherCount,
    studentCount,
    sectionCount,
    subjectCount,
    semesterOfferingCounts,
    teachingAssignmentCount,
    classSessionCount,
    attendanceCounts,
  ] = await Promise.all([
    // 1. Active teachers in department
    prisma.teacher.count({
      where: { departmentId, isActive: true },
    }),

    // 2. Active students in department
    prisma.student.count({
      where: { departmentId, isActive: true },
    }),

    // 3. Active sections in department
    prisma.section.count({
      where: { departmentId, isActive: true },
    }),

    // 4. DepartmentSubject records for the department
    prisma.departmentSubject.count({
      where: { departmentId },
    }),

    // 5. All + active semester offerings — scoped via DepartmentSubject
    prisma.semesterOffering.groupBy({
      by: ["isActive"],
      where: {
        deptSubject: { departmentId },
      },
      _count: { id: true },
    }),

    // 6. Teaching assignments via offering -> deptSubject -> department
    prisma.teachingAssignment.count({
      where: {
        offering: {
          deptSubject: { departmentId },
        },
      },
    }),

    // 7. Class sessions through teaching assignments
    prisma.classSession.count({
      where: {
        assignment: {
          offering: {
            deptSubject: { departmentId },
          },
        },
      },
    }),

    // 8. PRESENT + ABSENT counts in a single groupBy
    prisma.attendance.groupBy({
      by: ["status"],
      where: {
        session: {
          assignment: {
            offering: {
              deptSubject: { departmentId },
            },
          },
        },
      },
      _count: { id: true },
    }),
  ]);

  // ---------------------------------------------------------------------------
  // Derive semester offering totals from groupBy result
  // ---------------------------------------------------------------------------
  let semesterOfferings = 0;
  let activeSemesterOfferings = 0;

  for (const group of semesterOfferingCounts) {
    semesterOfferings += group._count.id;
    if (group.isActive) {
      activeSemesterOfferings += group._count.id;
    }
  }

  // ---------------------------------------------------------------------------
  // Derive attendance totals from groupBy result
  // ---------------------------------------------------------------------------
  let totalPresent = 0;
  let totalAbsent = 0;

  for (const group of attendanceCounts) {
    if (group.status === "PRESENT") {
      totalPresent = group._count.id;
    } else if (group.status === "ABSENT") {
      totalAbsent = group._count.id;
    }
  }

  const totalClasses = totalPresent + totalAbsent;
  const averageAttendance =
    totalClasses > 0
      ? Math.round((totalPresent / totalClasses) * 10000) / 100
      : 0;

  // ---------------------------------------------------------------------------
  // Compose and return the dashboard
  // ---------------------------------------------------------------------------
  return {
    department,
    statistics: {
      teachers: teacherCount,
      students: studentCount,
      sections: sectionCount,
      subjects: subjectCount,
      semesterOfferings,
      activeSemesterOfferings,
      teachingAssignments: teachingAssignmentCount,
      classSessions: classSessionCount,
    },
    attendance: {
      totalClasses,
      totalPresent,
      totalAbsent,
      averageAttendance,
    },
  };
}

