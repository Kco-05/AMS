import { Prisma } from "@prisma/client";

import { prisma } from "../prisma/prisma";

export interface TeacherInput {
  userId: string;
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
    super("User or department does not exist");
  }
}

export class ActiveHodExistsError extends Error {
  constructor() {
    super("An active HOD already exists for this department");
  }
}

function normalizeTeacherInput(input: TeacherInput): TeacherInput {
  return {
    userId: input.userId.trim(),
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

async function assertValidReferences(userId: string, departmentId: string) {
  const [user, department] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    }),
    prisma.department.findUnique({
      where: { id: departmentId },
      select: { id: true },
    }),
  ]);

  if (!user || !department) {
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

  throw error;
}

export async function createTeacher(input: TeacherInput) {
  const data = normalizeTeacherInput(input);

  await assertValidReferences(data.userId, data.departmentId);

  const [teacherWithEmployeeId, teacherWithUser] = await Promise.all([
    prisma.teacher.findUnique({
      where: { employeeId: data.employeeId },
      select: { id: true },
    }),
    prisma.teacher.findUnique({
      where: { userId: data.userId },
      select: { id: true },
    }),
  ]);

  if (teacherWithEmployeeId) {
    throw new DuplicateEmployeeIdError();
  }

  if (teacherWithUser) {
    throw new DuplicateTeacherUserError();
  }

  if (data.isHod && data.isActive) {
    await assertUniqueActiveHod(data.departmentId);
  }

  try {
    return await prisma.teacher.create({
      data,
      include: teacherInclude,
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
    select: { id: true },
  });

  if (!teacher) {
    throw new TeacherNotFoundError();
  }

  await assertValidReferences(data.userId, data.departmentId);

  const [teacherWithEmployeeId, teacherWithUser] = await Promise.all([
    prisma.teacher.findUnique({
      where: { employeeId: data.employeeId },
      select: { id: true },
    }),
    prisma.teacher.findUnique({
      where: { userId: data.userId },
      select: { id: true },
    }),
  ]);

  if (teacherWithEmployeeId && teacherWithEmployeeId.id !== id) {
    throw new DuplicateEmployeeIdError();
  }

  if (teacherWithUser && teacherWithUser.id !== id) {
    throw new DuplicateTeacherUserError();
  }

  if (data.isHod && data.isActive) {
    await assertUniqueActiveHod(data.departmentId, id);
  }

  try {
    return await prisma.teacher.update({
      where: { id },
      data,
      include: teacherInclude,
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
