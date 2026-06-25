import { Prisma } from "@prisma/client";

import { prisma } from "../prisma/prisma";

export interface SemesterOfferingInput {
  deptSubjectId: string;
  academicYearId: string;
  activatedById?: string | null;
  isActive: boolean;
}

export interface UpdateSemesterOfferingInput {
  activatedById?: string | null;
  isActive?: boolean;
}

const teacherSelect = {
  id: true,
  employeeId: true,
  isHod: true,
  isActive: true,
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

const semesterOfferingInclude = {
  deptSubject: {
    include: {
      department: true,
      subject: true,
    },
  },
  academicYear: true,
  activatedBy: {
    select: teacherSelect,
  },
};

export class DuplicateSemesterOfferingError extends Error {
  constructor() {
    super("Semester offering already exists for this department subject and academic year");
  }
}

export class SemesterOfferingNotFoundError extends Error {
  constructor() {
    super("Semester offering not found");
  }
}

export class InvalidSemesterOfferingReferenceError extends Error {
  constructor() {
    super("Department subject, academic year, or teacher does not exist");
  }
}

export class SemesterOfferingInUseError extends Error {
  constructor() {
    super("Semester offering cannot be deleted because teaching assignments exist");
  }
}

function normalizeSemesterOfferingInput(input: SemesterOfferingInput): SemesterOfferingInput {
  return {
    deptSubjectId: input.deptSubjectId.trim(),
    academicYearId: input.academicYearId.trim(),
    activatedById: input.activatedById?.trim() || null,
    isActive: input.isActive,
  };
}

function isUniqueConstraintError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function isForeignKeyError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";
}

async function validateReferences(data: SemesterOfferingInput) {
  const [deptSubject, academicYear, teacher] = await Promise.all([
    prisma.departmentSubject.findUnique({
      where: { id: data.deptSubjectId },
      select: { id: true },
    }),
    prisma.academicYear.findUnique({
      where: { id: data.academicYearId },
      select: { id: true },
    }),
    data.activatedById
      ? prisma.teacher.findUnique({
          where: { id: data.activatedById },
          select: { id: true },
        })
      : Promise.resolve({ id: "dummy" }),
  ]);

  if (!deptSubject || !academicYear || (data.activatedById && !teacher)) {
    throw new InvalidSemesterOfferingReferenceError();
  }
}

async function assertUniqueOffering(data: SemesterOfferingInput, offeringId?: string) {
  const existingOffering = await prisma.semesterOffering.findFirst({
    where: {
      deptSubjectId: data.deptSubjectId,
      academicYearId: data.academicYearId,
      ...(offeringId ? { id: { not: offeringId } } : {}),
    },
    select: { id: true },
  });

  if (existingOffering) {
    throw new DuplicateSemesterOfferingError();
  }
}

function throwKnownSemesterOfferingError(error: unknown): never {
  if (isUniqueConstraintError(error)) {
    throw new DuplicateSemesterOfferingError();
  }

  if (isForeignKeyError(error)) {
    throw new InvalidSemesterOfferingReferenceError();
  }

  throw error;
}

export async function createSemesterOffering(input: SemesterOfferingInput) {
  const data = normalizeSemesterOfferingInput(input);

  await validateReferences(data);
  await assertUniqueOffering(data);

  try {
    return await prisma.semesterOffering.create({
      data,
      include: semesterOfferingInclude,
    });
  } catch (error) {
    throwKnownSemesterOfferingError(error);
  }
}

export async function getSemesterOfferings() {
  return prisma.semesterOffering.findMany({
    include: semesterOfferingInclude,
    orderBy: [
      { academicYear: { startDate: "desc" } },
      { deptSubject: { semester: "asc" } },
      { deptSubject: { subject: { code: "asc" } } },
    ],
  });
}

export async function getSemesterOfferingById(id: string) {
  const semesterOffering = await prisma.semesterOffering.findUnique({
    where: { id },
    include: semesterOfferingInclude,
  });

  if (!semesterOffering) {
    throw new SemesterOfferingNotFoundError();
  }

  return semesterOffering;
}

export async function updateSemesterOffering(id: string, input: UpdateSemesterOfferingInput) {
  const semesterOffering = await prisma.semesterOffering.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!semesterOffering) {
    throw new SemesterOfferingNotFoundError();
  }

  if (input.activatedById) {
    const teacher = await prisma.teacher.findUnique({
      where: { id: input.activatedById },
      select: { id: true },
    });
    if (!teacher) {
      throw new InvalidSemesterOfferingReferenceError();
    }
  }

  const dataToUpdate: Prisma.SemesterOfferingUncheckedUpdateInput = {};
  if (input.isActive !== undefined) dataToUpdate.isActive = input.isActive;
  if (input.activatedById !== undefined) dataToUpdate.activatedById = input.activatedById;

  try {
    return await prisma.semesterOffering.update({
      where: { id },
      data: dataToUpdate,
      include: semesterOfferingInclude,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new SemesterOfferingNotFoundError();
    }

    throwKnownSemesterOfferingError(error);
  }
}

export async function deleteSemesterOffering(id: string) {
  const semesterOffering = await prisma.semesterOffering.findUnique({
    where: { id },
    include: {
      _count: {
        select: { teachingAssignments: true },
      },
    },
  });

  if (!semesterOffering) {
    throw new SemesterOfferingNotFoundError();
  }

  if (semesterOffering._count.teachingAssignments > 0) {
    throw new SemesterOfferingInUseError();
  }

  try {
    return await prisma.semesterOffering.delete({
      where: { id },
      include: semesterOfferingInclude,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new SemesterOfferingNotFoundError();
    }
    
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
      throw new SemesterOfferingInUseError();
    }

    throw error;
  }
}
