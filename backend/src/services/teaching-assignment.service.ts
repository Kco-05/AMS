import { Prisma } from "@prisma/client";

import { prisma } from "../prisma/prisma";

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

export interface TeachingAssignmentInput {
  teacherId: string;
  offeringId: string;
  sectionId: string;
}

export interface TeachingAssignmentFilters {
  teacherId?: string;
  offeringId?: string;
  sectionId?: string;
  academicYearId?: string;
}

// ---------------------------------------------------------------------------
// Custom Errors
// ---------------------------------------------------------------------------

export class TeachingAssignmentNotFoundError extends Error {
  constructor() {
    super("Teaching assignment not found");
  }
}

export class DuplicateTeachingAssignmentError extends Error {
  constructor() {
    super("Teaching assignment already exists for this teacher, offering, and section");
  }
}

export class TeachingAssignmentInUseError extends Error {
  constructor() {
    super("Teaching assignment cannot be deleted because class sessions exist");
  }
}

export class InvalidTeachingAssignmentReferenceError extends Error {
  constructor() {
    super("Teacher, semester offering, or section does not exist");
  }
}

export class InactiveEntityError extends Error {
  constructor(entity: string) {
    super(`${entity} is not active and cannot be assigned`);
  }
}

export class DepartmentMismatchError extends Error {
  constructor(reason: string) {
    super(reason);
  }
}

// ---------------------------------------------------------------------------
// Prisma include shapes (reused for consistent response shape)
// ---------------------------------------------------------------------------

const teacherSelect = {
  id: true,
  employeeId: true,
  isHod: true,
  isActive: true,
  departmentId: true,
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  },
  department: true,
};

const teachingAssignmentInclude = {
  teacher: {
    select: teacherSelect,
  },
  offering: {
    include: {
      deptSubject: {
        include: {
          department: true,
          subject: true,
        },
      },
      academicYear: true,
    },
  },
  section: {
    include: {
      department: true,
      academicYear: true,
      students: {
        select: {
          id: true,
          usn: true,
          user: {
            select: { name: true }
          }
        }
      }
    },
  },
  academicYear: true,
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function normalizeInput(input: TeachingAssignmentInput): TeachingAssignmentInput {
  return {
    teacherId: input.teacherId.trim(),
    offeringId: input.offeringId.trim(),
    sectionId: input.sectionId.trim(),
  };
}

function isUniqueConstraintError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
  );
}

/**
 * Fetches and validates the three referenced entities in parallel.
 * Returns the fetched records so callers can use them for further cross-checks.
 */
async function fetchAndValidateEntities(data: TeachingAssignmentInput) {
  const [teacher, offering, section] = await Promise.all([
    prisma.teacher.findUnique({
      where: { id: data.teacherId },
      select: {
        id: true,
        isActive: true,
        departmentId: true,
        department: { select: { id: true, name: true } },
      },
    }),
    prisma.semesterOffering.findUnique({
      where: { id: data.offeringId },
      select: {
        id: true,
        isActive: true,
        academicYearId: true,
        deptSubject: {
          select: {
            departmentId: true,
            department: { select: { id: true, name: true } },
            semester: true,
          },
        },
      },
    }),
    prisma.section.findUnique({
      where: { id: data.sectionId },
      select: {
        id: true,
        isActive: true,
        departmentId: true,
        department: { select: { id: true, name: true } },
        semester: true,
      },
    }),
  ]);

  // Existence checks
  if (!teacher || !offering || !section) {
    throw new InvalidTeachingAssignmentReferenceError();
  }

  // Active state checks
  if (!teacher.isActive) {
    throw new InactiveEntityError("Teacher");
  }
  if (!offering.isActive) {
    throw new InactiveEntityError("Semester offering");
  }
  if (!section.isActive) {
    throw new InactiveEntityError("Section");
  }

  // Teacher department must match Offering department
  if (teacher.departmentId !== offering.deptSubject.departmentId) {
    throw new DepartmentMismatchError(
      `Teacher department (${teacher.department.name}) does not match ` +
        `semester offering department (${offering.deptSubject.department.name})`,
    );
  }

  // Section department must match Offering department
  if (section.departmentId !== offering.deptSubject.departmentId) {
    throw new DepartmentMismatchError(
      `Section department (${section.department.name}) does not match ` +
        `semester offering department (${offering.deptSubject.department.name})`,
    );
  }

  return { teacher, offering, section };
}

async function assertUniqueAssignment(data: TeachingAssignmentInput, academicYearId: string) {
  const existing = await prisma.teachingAssignment.findFirst({
    where: {
      teacherId: data.teacherId,
      offeringId: data.offeringId,
      sectionId: data.sectionId,
      academicYearId,
    },
    select: { id: true },
  });

  if (existing) {
    throw new DuplicateTeachingAssignmentError();
  }
}

// ---------------------------------------------------------------------------
// Service Functions
// ---------------------------------------------------------------------------

export async function createTeachingAssignment(input: TeachingAssignmentInput) {
  const data = normalizeInput(input);
  const { offering } = await fetchAndValidateEntities(data);

  // academicYearId is auto-resolved from the offering — client does not supply it
  const academicYearId = offering.academicYearId;

  await assertUniqueAssignment(data, academicYearId);

  try {
    return await prisma.teachingAssignment.create({
      data: {
        teacherId: data.teacherId,
        offeringId: data.offeringId,
        sectionId: data.sectionId,
        academicYearId,
      },
      include: teachingAssignmentInclude,
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new DuplicateTeachingAssignmentError();
    }
    throw error;
  }
}

export async function getTeachingAssignments(filters: TeachingAssignmentFilters = {}) {
  return prisma.teachingAssignment.findMany({
    where: {
      ...(filters.teacherId ? { teacherId: filters.teacherId } : {}),
      ...(filters.offeringId ? { offeringId: filters.offeringId } : {}),
      ...(filters.sectionId ? { sectionId: filters.sectionId } : {}),
      ...(filters.academicYearId ? { academicYearId: filters.academicYearId } : {}),
    },
    include: teachingAssignmentInclude,
    orderBy: [
      { academicYear: { startDate: "desc" } },
      { offering: { deptSubject: { semester: "asc" } } },
      { section: { name: "asc" } },
    ],
  });
}

export async function getTeachingAssignmentById(id: string) {
  const assignment = await prisma.teachingAssignment.findUnique({
    where: { id },
    include: teachingAssignmentInclude,
  });

  if (!assignment) {
    throw new TeachingAssignmentNotFoundError();
  }

  return assignment;
}

export async function deleteTeachingAssignment(id: string) {
  const assignment = await prisma.teachingAssignment.findUnique({
    where: { id },
    include: {
      _count: {
        select: { sessions: true },
      },
    },
  });

  if (!assignment) {
    throw new TeachingAssignmentNotFoundError();
  }

  if (assignment._count.sessions > 0) {
    throw new TeachingAssignmentInUseError();
  }

  try {
    return await prisma.teachingAssignment.delete({
      where: { id },
      include: teachingAssignmentInclude,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw new TeachingAssignmentNotFoundError();
    }
    throw error;
  }
}
