import { Prisma } from "@prisma/client";

import { prisma } from "../prisma/prisma";

export interface DepartmentInput {
  name: string;
  code: string;
}

export class DuplicateDepartmentCodeError extends Error {
  constructor() {
    super("Department code already exists");
  }
}

export class DepartmentNotFoundError extends Error {
  constructor() {
    super("Department not found");
  }
}

function normalizeDepartmentInput(input: DepartmentInput): DepartmentInput {
  return {
    name: input.name.trim(),
    code: input.code.trim().toUpperCase(),
  };
}

export async function createDepartment(input: DepartmentInput) {
  const data = normalizeDepartmentInput(input);
  const existingDepartment = await prisma.department.findUnique({
    where: { code: data.code },
    select: { id: true },
  });

  if (existingDepartment) {
    throw new DuplicateDepartmentCodeError();
  }

  try {
    return await prisma.department.create({ data });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new DuplicateDepartmentCodeError();
    }

    throw error;
  }
}

export async function getDepartments() {
  return prisma.department.findMany({
    orderBy: { name: "asc" },
  });
}

export async function getDepartmentById(id: string) {
  const department = await prisma.department.findUnique({
    where: { id },
  });

  if (!department) {
    throw new DepartmentNotFoundError();
  }

  return department;
}

export async function updateDepartment(id: string, input: DepartmentInput) {
  const data = normalizeDepartmentInput(input);
  const department = await prisma.department.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!department) {
    throw new DepartmentNotFoundError();
  }

  const departmentWithCode = await prisma.department.findUnique({
    where: { code: data.code },
    select: { id: true },
  });

  if (departmentWithCode && departmentWithCode.id !== id) {
    throw new DuplicateDepartmentCodeError();
  }

  try {
    return await prisma.department.update({
      where: { id },
      data,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new DuplicateDepartmentCodeError();
    }

    throw error;
  }
}

export async function deleteDepartment(id: string) {
  try {
    await prisma.department.delete({
      where: { id },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new DepartmentNotFoundError();
    }

    throw error;
  }
}
