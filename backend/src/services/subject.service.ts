import { Prisma, SubjectType } from "@prisma/client";

import { prisma } from "../prisma/prisma";

export interface SubjectInput {
  code: string;
  name: string;
  credits: number;
  type: SubjectType;
}

export class DuplicateSubjectCodeError extends Error {
  constructor() {
    super("Subject code already exists");
  }
}

export class SubjectNotFoundError extends Error {
  constructor() {
    super("Subject not found");
  }
}

function normalizeSubjectInput(input: SubjectInput): SubjectInput {
  return {
    code: input.code.trim().toUpperCase(),
    name: input.name.trim(),
    credits: input.credits,
    type: input.type,
  };
}

function isUniqueConstraintError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function createSubject(input: SubjectInput) {
  const data = normalizeSubjectInput(input);
  const existingSubject = await prisma.subject.findUnique({
    where: { code: data.code },
    select: { id: true },
  });

  if (existingSubject) {
    throw new DuplicateSubjectCodeError();
  }

  try {
    return await prisma.subject.create({ data });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new DuplicateSubjectCodeError();
    }

    throw error;
  }
}

export async function getSubjects() {
  return prisma.subject.findMany({
    orderBy: { code: "asc" },
  });
}

export async function getSubjectById(id: string) {
  const subject = await prisma.subject.findUnique({
    where: { id },
  });

  if (!subject) {
    throw new SubjectNotFoundError();
  }

  return subject;
}

export async function updateSubject(id: string, input: SubjectInput) {
  const data = normalizeSubjectInput(input);
  const subject = await prisma.subject.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!subject) {
    throw new SubjectNotFoundError();
  }

  const subjectWithCode = await prisma.subject.findUnique({
    where: { code: data.code },
    select: { id: true },
  });

  if (subjectWithCode && subjectWithCode.id !== id) {
    throw new DuplicateSubjectCodeError();
  }

  try {
    return await prisma.subject.update({
      where: { id },
      data,
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new DuplicateSubjectCodeError();
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new SubjectNotFoundError();
    }

    throw error;
  }
}

export async function deleteSubject(id: string) {
  try {
    await prisma.subject.delete({
      where: { id },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new SubjectNotFoundError();
    }

    throw error;
  }
}
