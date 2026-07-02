import { Prisma, UserRole } from "@prisma/client";

import { prisma } from "../prisma/prisma";
import { hashPassword } from "./auth.service";

export interface TeacherInput {
  name: string;
  email: string;
  password?: string;
  departmentId: string;
  employeeId: string;
  isHod: boolean;
  isActive: boolean;
}

const teacherInclude = {
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  },
  department: true,
};

export class DuplicateEmployeeIdError extends Error {
  constructor() {
    super("Employee ID already exists");
  }
}

export class DuplicateTeacherUserError extends Error {
  constructor() {
    super("User is already assigned to a teacher");
  }
}

export class TeacherNotFoundError extends Error {
  constructor() {
    super("Teacher not found");
  }
}

export class InvalidTeacherReferenceError extends Error {
  constructor() {
    super("Department does not exist");
  }
}

export class ActiveHodExistsError extends Error {
  constructor() {
    super("An active HOD already exists for this department");
  }
}

function normalizeTeacherInput(input: TeacherInput): TeacherInput {
  return {
    name: input.name.trim(),
    email: input.email.trim(),
    password: input.password,
    departmentId: input.departmentId.trim(),
    employeeId: input.employeeId.trim(),
    isHod: input.isHod,
    isActive: input.isActive,
  };
}

function isUniqueConstraintError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function isForeignKeyError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";
}

async function assertValidReferences(departmentId: string) {
  const department = await prisma.department.findUnique({
    where: { id: departmentId },
    select: { id: true },
  });

  if (!department) {
    throw new InvalidTeacherReferenceError();
  }
}

async function assertUniqueActiveHod(departmentId: string, teacherId?: string) {
  const existingHod = await prisma.teacher.findFirst({
    where: {
      departmentId,
      isHod: true,
      isActive: true,
      ...(teacherId ? { id: { not: teacherId } } : {}),
    },
    select: { id: true },
  });

  if (existingHod) {
    throw new ActiveHodExistsError();
  }
}

function throwKnownUniqueError(error: unknown): never {
  if (isUniqueConstraintError(error)) {
    throw new DuplicateEmployeeIdError();
  }

  if (isForeignKeyError(error)) {
    throw new InvalidTeacherReferenceError();
  }

  if (isUniqueConstraintError(error)) {
    const target = (error as any).meta?.target;
    if (Array.isArray(target) && target.includes("email")) {
      throw new Error(`Email already exists`);
    }
  }

  throw error;
}

export async function createTeacher(input: TeacherInput) {
  const data = normalizeTeacherInput(input);

  await assertValidReferences(data.departmentId);

  const teacherWithEmployeeId = await prisma.teacher.findUnique({
    where: { employeeId: data.employeeId },
    select: { id: true },
  });

  if (teacherWithEmployeeId) {
    throw new DuplicateEmployeeIdError();
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: data.email },
    select: { id: true },
  });

  if (existingUser) {
    throw new Error(`Email ${data.email} already exists`);
  }

  if (data.isHod && data.isActive) {
    await assertUniqueActiveHod(data.departmentId);
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const passwordHash = await hashPassword(data.password || (data.employeeId + data.employeeId));

      return await tx.teacher.create({
        data: {
          employeeId: data.employeeId,
          isHod: data.isHod,
          isActive: data.isActive,
          department: { connect: { id: data.departmentId } },
          user: {
            create: {
              name: data.name,
              email: data.email,
              passwordHash,
              role: UserRole.TEACHER,
              isActive: data.isActive,
            },
          },
        },
        include: teacherInclude,
      });
    });
  } catch (error) {
    throwKnownUniqueError(error);
  }
}

export async function getTeachers() {
  return prisma.teacher.findMany({
    include: teacherInclude,
    orderBy: { employeeId: "asc" },
  });
}

export async function getTeacherById(id: string) {
  const teacher = await prisma.teacher.findUnique({
    where: { id },
    include: teacherInclude,
  });

  if (!teacher) {
    throw new TeacherNotFoundError();
  }

  return teacher;
}

export async function updateTeacher(id: string, input: TeacherInput) {
  const data = normalizeTeacherInput(input);
  const teacher = await prisma.teacher.findUnique({
    where: { id },
    select: { id: true, userId: true },
  });

  if (!teacher) {
    throw new TeacherNotFoundError();
  }

  await assertValidReferences(data.departmentId);

  const teacherWithEmployeeId = await prisma.teacher.findUnique({
    where: { employeeId: data.employeeId },
    select: { id: true },
  });

  if (teacherWithEmployeeId && teacherWithEmployeeId.id !== id) {
    throw new DuplicateEmployeeIdError();
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: data.email },
    select: { id: true },
  });

  if (existingUser && existingUser.id !== teacher.userId) {
    throw new Error(`Email ${data.email} already exists`);
  }

  if (data.isHod && data.isActive) {
    await assertUniqueActiveHod(data.departmentId, id);
  }

  try {
    const passwordHash = data.password ? await hashPassword(data.password) : undefined;

    return await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: teacher.userId },
        data: {
          name: data.name,
          email: data.email,
          isActive: data.isActive,
          role: UserRole.TEACHER,
          ...(passwordHash ? { passwordHash } : {}),
        },
      });

      return await tx.teacher.update({
        where: { id },
        data: {
          departmentId: data.departmentId,
          employeeId: data.employeeId,
          isHod: data.isHod,
          isActive: data.isActive,
        },
        include: teacherInclude,
      });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new TeacherNotFoundError();
    }

    throwKnownUniqueError(error);
  }
}

export async function deleteTeacher(id: string) {
  try {
    await prisma.teacher.delete({
      where: { id },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new TeacherNotFoundError();
    }

    throw error;
  }
}
