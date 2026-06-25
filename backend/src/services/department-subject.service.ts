import { Prisma } from "@prisma/client";

import { prisma } from "../prisma/prisma";

export interface DepartmentSubjectInput {
  departmentId: string;
  subjectId: string;
  semester: number;
  isDefault: boolean;
}

export class DuplicateDepartmentSubjectError extends Error {
  constructor() {
    super("Department subject already exists for this semester");
  }
}

export class DepartmentSubjectNotFoundError extends Error {
  constructor() {
    super("Department subject not found");
  }
}

export class InvalidDepartmentSubjectReferenceError extends Error {
  constructor() {
    super("Department or subject does not exist");
  }
}

function normalizeDepartmentSubjectInput(input: DepartmentSubjectInput): DepartmentSubjectInput {
  return {
    departmentId: input.departmentId.trim(),
    subjectId: input.subjectId.trim(),
    semester: input.semester,
    isDefault: input.isDefault,
  };
}

function isUniqueConstraintError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function isForeignKeyError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";
}

export async function createDepartmentSubject(input: DepartmentSubjectInput) {
  const data = normalizeDepartmentSubjectInput(input);

  const [department, subject, existingDepartmentSubject] = await Promise.all([
    prisma.department.findUnique({
      where: { id: data.departmentId },
      select: { id: true },
    }),
    prisma.subject.findUnique({
      where: { id: data.subjectId },
      select: { id: true },
    }),
    prisma.departmentSubject.findFirst({
      where: {
        departmentId: data.departmentId,
        subjectId: data.subjectId,
        semester: data.semester,
      },
      select: { id: true },
    }),
  ]);

  if (!department || !subject) {
    throw new InvalidDepartmentSubjectReferenceError();
  }

  if (existingDepartmentSubject) {
    throw new DuplicateDepartmentSubjectError();
  }

  try {
    return await prisma.departmentSubject.create({
      data,
      include: {
        department: true,
        subject: true,
      },
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new DuplicateDepartmentSubjectError();
    }

    if (isForeignKeyError(error)) {
      throw new InvalidDepartmentSubjectReferenceError();
    }

    throw error;
  }
}

export async function getDepartmentSubjects() {
  return prisma.departmentSubject.findMany({
    include: {
      department: true,
      subject: true,
    },
    orderBy: [
      { department: { code: "asc" } },
      { semester: "asc" },
      { subject: { code: "asc" } },
    ],
  });
}

export async function getDepartmentSubjectById(id: string) {
  const departmentSubject = await prisma.departmentSubject.findUnique({
    where: { id },
    include: {
      department: true,
      subject: true,
    },
  });

  if (!departmentSubject) {
    throw new DepartmentSubjectNotFoundError();
  }

  return departmentSubject;
}

export async function deleteDepartmentSubject(id: string) {
  try {
    await prisma.departmentSubject.delete({
      where: { id },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new DepartmentSubjectNotFoundError();
    }

    throw error;
  }
}
