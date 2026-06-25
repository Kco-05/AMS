import { Prisma } from "@prisma/client";

import { prisma } from "../prisma/prisma";

export interface AcademicYearInput {
  yearName: string;
  startDate: Date;
  endDate: Date;
  isCurrent: boolean;
}

export class DuplicateAcademicYearError extends Error {
  constructor() {
    super("Academic year name already exists");
  }
}

export class AcademicYearNotFoundError extends Error {
  constructor() {
    super("Academic year not found");
  }
}

function normalizeAcademicYearInput(input: AcademicYearInput): AcademicYearInput {
  return {
    yearName: input.yearName.trim(),
    startDate: input.startDate,
    endDate: input.endDate,
    isCurrent: input.isCurrent,
  };
}

function isUniqueConstraintError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function createAcademicYear(input: AcademicYearInput) {
  const data = normalizeAcademicYearInput(input);
  const existingAcademicYear = await prisma.academicYear.findUnique({
    where: { yearName: data.yearName },
    select: { id: true },
  });

  if (existingAcademicYear) {
    throw new DuplicateAcademicYearError();
  }

  try {
    return await prisma.$transaction(async (tx) => {
      if (data.isCurrent) {
        await tx.academicYear.updateMany({
          where: { isCurrent: true },
          data: { isCurrent: false },
        });
      }

      return tx.academicYear.create({ data });
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new DuplicateAcademicYearError();
    }

    throw error;
  }
}

export async function getAcademicYears() {
  return prisma.academicYear.findMany({
    orderBy: { startDate: "desc" },
  });
}

export async function getAcademicYearById(id: string) {
  const academicYear = await prisma.academicYear.findUnique({
    where: { id },
  });

  if (!academicYear) {
    throw new AcademicYearNotFoundError();
  }

  return academicYear;
}

export async function updateAcademicYear(id: string, input: AcademicYearInput) {
  const data = normalizeAcademicYearInput(input);
  const academicYear = await prisma.academicYear.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!academicYear) {
    throw new AcademicYearNotFoundError();
  }

  const academicYearWithName = await prisma.academicYear.findUnique({
    where: { yearName: data.yearName },
    select: { id: true },
  });

  if (academicYearWithName && academicYearWithName.id !== id) {
    throw new DuplicateAcademicYearError();
  }

  try {
    return await prisma.$transaction(async (tx) => {
      if (data.isCurrent) {
        await tx.academicYear.updateMany({
          where: {
            isCurrent: true,
            id: { not: id },
          },
          data: { isCurrent: false },
        });
      }

      return tx.academicYear.update({
        where: { id },
        data,
      });
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new DuplicateAcademicYearError();
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new AcademicYearNotFoundError();
    }

    throw error;
  }
}
