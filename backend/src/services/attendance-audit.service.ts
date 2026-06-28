import { prisma } from "../prisma/prisma";

// ---------------------------------------------------------------------------
// Includes
// ---------------------------------------------------------------------------

const auditInclude = {
  attendance: {
    select: {
      id: true,
      session: {
        select: {
          sessionDate: true,
          topic: true,
          assignment: {
            select: {
              section: {
                select: { name: true, semester: true }
              },
              offering: {
                select: {
                  deptSubject: {
                    select: {
                      subject: { select: { code: true, name: true } },
                    },
                  },
                },
              },
            },
          },
        },
      },
      student: {
        select: {
          usn: true,
          user: { select: { name: true } },
        },
      },
    },
  },
  changedBy: {
    select: {
      employeeId: true,
      user: { select: { name: true } },
    },
  },
};

// ---------------------------------------------------------------------------
// Service Functions
// ---------------------------------------------------------------------------

/**
 * Fetches all attendance audit records for a specific department.
 * The department scope is enforced through the session's offering subject.
 */
export async function getAuditsForDepartment(departmentId: string) {
  const audits = await prisma.attendanceAudit.findMany({
    where: {
      attendance: {
        session: {
          assignment: {
            offering: {
              deptSubject: { departmentId },
            },
          },
        },
      },
    },
    include: auditInclude,
    orderBy: { changedAt: "desc" },
  });

  return formatAuditResponse(audits);
}

/**
 * Fetches all attendance audit records for the entire institute.
 */
export async function getAllAudits() {
  const audits = await prisma.attendanceAudit.findMany({
    include: auditInclude,
    orderBy: { changedAt: "desc" },
  });

  return formatAuditResponse(audits);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Formats the raw Prisma query result into a clean, flat structure for the API.
 */
function formatAuditResponse(audits: any[]) {
  return audits.map((audit) => ({
    id: audit.id,
    attendanceId: audit.attendanceId,
    previousStatus: audit.oldStatus,
    newStatus: audit.newStatus,
    modifiedBy: {
      name: audit.changedBy.user.name,
      employeeId: audit.changedBy.employeeId,
    },
    modifiedAt: audit.changedAt,
    reason: audit.reason,
    student: {
      name: audit.attendance.student.user.name,
      usn: audit.attendance.student.usn,
    },
    session: {
      date: audit.attendance.session.sessionDate,
      topic: audit.attendance.session.topic,
      subjectCode: audit.attendance.session.assignment.offering.deptSubject.subject.code,
      subjectName: audit.attendance.session.assignment.offering.deptSubject.subject.name,
      section: audit.attendance.session.assignment.section.name,
      semester: audit.attendance.session.assignment.section.semester,
    },
  }));
}
