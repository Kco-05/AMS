import { prisma } from "../prisma/prisma";

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

export interface DashboardStatistics {
  departments: number;
  teachers: number;
  students: number;
  subjects: number;
  sections: number;
  academicYears: number;
  semesterOfferings: number;
  activeSemesterOfferings: number;
  teachingAssignments: number;
  classSessions: number;
}

export interface AttendanceSummary {
  totalRecords: number;
  totalPresent: number;
  totalAbsent: number;
  averageAttendance: number;
}

export interface DepartmentInfo {
  id: string;
  code: string;
  name: string;
}

export interface DepartmentBreakdown {
  department: DepartmentInfo;
  teachers: number;
  students: number;
  sections: number;
  subjects: number;
  attendance: {
    present: number;
    absent: number;
    percentage: number;
  };
}

export interface CurrentAcademicYear {
  id: string;
  yearName: string;
}

export interface PrincipalDashboard {
  statistics: DashboardStatistics;
  attendance: AttendanceSummary;
  departmentBreakdown: DepartmentBreakdown[];
  currentAcademicYear: CurrentAcademicYear | null;
}

// ---------------------------------------------------------------------------
// Service Functions
// ---------------------------------------------------------------------------

/**
 * Fetches the full Principal dashboard.
 * Aggregates institute-wide statistics and department-level breakdowns.
 * Runs queries in parallel to avoid N+1 problems.
 */
export async function getPrincipalDashboard(): Promise<PrincipalDashboard> {
  // 1. Fetch all departments (with basic counts) and current academic year in parallel
  const [departments, currentAcademicYear] = await Promise.all([
    prisma.department.findMany({
      include: {
        _count: {
          select: {
            teachers: { where: { isActive: true } },
            students: { where: { isActive: true } },
            sections: { where: { isActive: true } },
            departmentSubjects: true,
          },
        },
      },
      orderBy: { code: "asc" },
    }),
    prisma.academicYear.findFirst({
      where: { isCurrent: true },
      select: { id: true, yearName: true },
    }),
  ]);

  // 2. Fetch global counts and department attendance counts in parallel
  const [
    globalTeachers,
    globalStudents,
    globalSubjects,
    globalSections,
    globalAcademicYears,
    globalSemesterOfferings,
    globalTeachingAssignments,
    globalClassSessions,
    ...deptAttendanceCounts
  ] = await Promise.all([
    prisma.teacher.count({ where: { isActive: true } }),
    prisma.student.count({ where: { isActive: true } }),
    prisma.subject.count(),
    prisma.section.count({ where: { isActive: true } }),
    prisma.academicYear.count(),
    prisma.semesterOffering.groupBy({ by: ["isActive"], _count: { id: true } }),
    prisma.teachingAssignment.count(),
    prisma.classSession.count(),
    // Parallel attendance grouping for each department
    ...departments.map((d) =>
      prisma.attendance.groupBy({
        by: ["status"],
        where: {
          session: {
            assignment: {
              offering: {
                deptSubject: { departmentId: d.id },
              },
            },
          },
        },
        _count: { id: true },
      })
    ),
  ]);

  // 3. Process global semester offerings
  let semesterOfferings = 0;
  let activeSemesterOfferings = 0;

  for (const group of globalSemesterOfferings) {
    semesterOfferings += group._count.id;
    if (group.isActive) {
      activeSemesterOfferings += group._count.id;
    }
  }

  // 4. Process department breakdowns and accumulate global attendance
  let globalTotalPresent = 0;
  let globalTotalAbsent = 0;

  const departmentBreakdown: DepartmentBreakdown[] = departments.map((dept, index) => {
    let deptPresent = 0;
    let deptAbsent = 0;

    const attendanceGroups = deptAttendanceCounts[index];
    for (const group of attendanceGroups) {
      if (group.status === "PRESENT") {
        deptPresent = group._count.id;
      } else if (group.status === "ABSENT") {
        deptAbsent = group._count.id;
      }
    }

    globalTotalPresent += deptPresent;
    globalTotalAbsent += deptAbsent;

    const deptTotal = deptPresent + deptAbsent;
    const deptPercentage =
      deptTotal > 0 ? Math.round((deptPresent / deptTotal) * 10000) / 100 : 0;

    return {
      department: {
        id: dept.id,
        code: dept.code,
        name: dept.name,
      },
      teachers: dept._count.teachers,
      students: dept._count.students,
      sections: dept._count.sections,
      subjects: dept._count.departmentSubjects,
      attendance: {
        present: deptPresent,
        absent: deptAbsent,
        percentage: deptPercentage,
      },
    };
  });

  // 5. Calculate global attendance
  const globalTotalRecords = globalTotalPresent + globalTotalAbsent;
  const globalAverageAttendance =
    globalTotalRecords > 0
      ? Math.round((globalTotalPresent / globalTotalRecords) * 10000) / 100
      : 0;

  return {
    statistics: {
      departments: departments.length,
      teachers: globalTeachers,
      students: globalStudents,
      subjects: globalSubjects,
      sections: globalSections,
      academicYears: globalAcademicYears,
      semesterOfferings,
      activeSemesterOfferings,
      teachingAssignments: globalTeachingAssignments,
      classSessions: globalClassSessions,
    },
    attendance: {
      totalRecords: globalTotalRecords,
      totalPresent: globalTotalPresent,
      totalAbsent: globalTotalAbsent,
      averageAttendance: globalAverageAttendance,
    },
    departmentBreakdown,
    currentAcademicYear,
  };
}
