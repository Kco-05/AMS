import { Prisma } from "@prisma/client";

import { prisma } from "../prisma/prisma";

export interface SectionInput {
  departmentId: string;
  academicYearId: string;
  semester: number;
  name: string;
  capacity: number;
  isActive: boolean;
}

const sectionInclude = {
  department: true,
  academicYear: true,
};

export class DuplicateSectionError extends Error {
  constructor() {
    super("Section already exists for this department, academic year, semester, and name");
  }
}

export class SectionNotFoundError extends Error {
  constructor() {
    super("Section not found");
  }
}

export class InvalidSectionReferenceError extends Error {
  constructor() {
    super("Department or academic year does not exist");
  }
}

function normalizeSectionInput(input: SectionInput): SectionInput {
  return {
    departmentId: input.departmentId.trim(),
    academicYearId: input.academicYearId.trim(),
    semester: input.semester,
    name: input.name.trim(),
    capacity: input.capacity,
    isActive: input.isActive,
  };
}

function isUniqueConstraintError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function isForeignKeyError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";
}

async function assertValidReferences(departmentId: string, academicYearId: string) {
  const [department, academicYear] = await Promise.all([
    prisma.department.findUnique({
      where: { id: departmentId },
      select: { id: true },
    }),
    prisma.academicYear.findUnique({
      where: { id: academicYearId },
      select: { id: true },
    }),
  ]);

  if (!department || !academicYear) {
    throw new InvalidSectionReferenceError();
  }
}

async function assertUniqueSection(data: SectionInput, sectionId?: string) {
  const existingSection = await prisma.section.findFirst({
    where: {
      departmentId: data.departmentId,
      academicYearId: data.academicYearId,
      semester: data.semester,
      name: data.name,
      ...(sectionId ? { id: { not: sectionId } } : {}),
    },
    select: { id: true },
  });

  if (existingSection) {
    throw new DuplicateSectionError();
  }
}

function throwKnownSectionError(error: unknown): never {
  if (isUniqueConstraintError(error)) {
    throw new DuplicateSectionError();
  }

  if (isForeignKeyError(error)) {
    throw new InvalidSectionReferenceError();
  }

  throw error;
}

export async function createSection(input: SectionInput) {
  const data = normalizeSectionInput(input);

  await assertValidReferences(data.departmentId, data.academicYearId);
  await assertUniqueSection(data);

  try {
    return await prisma.section.create({
      data,
      include: sectionInclude,
    });
  } catch (error) {
    throwKnownSectionError(error);
  }
}

export async function getSections() {
  return prisma.section.findMany({
    include: sectionInclude,
    orderBy: [
      { department: { code: "asc" } },
      { academicYear: { startDate: "desc" } },
      { semester: "asc" },
      { name: "asc" },
    ],
  });
}

export async function getSectionById(id: string) {
  const section = await prisma.section.findUnique({
    where: { id },
    include: sectionInclude,
  });

  if (!section) {
    throw new SectionNotFoundError();
  }

  return section;
}

export async function updateSection(id: string, input: SectionInput) {
  const data = normalizeSectionInput(input);
  const section = await prisma.section.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!section) {
    throw new SectionNotFoundError();
  }

  await assertValidReferences(data.departmentId, data.academicYearId);
  await assertUniqueSection(data, id);

  try {
    return await prisma.section.update({
      where: { id },
      data,
      include: sectionInclude,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new SectionNotFoundError();
    }

    throwKnownSectionError(error);
  }
}

export async function deleteSection(id: string) {
  try {
    await prisma.section.delete({
      where: { id },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new SectionNotFoundError();
    }

    throw error;
  }
}
