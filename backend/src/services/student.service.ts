import { Prisma, UserRole } from "@prisma/client";

import { prisma } from "../prisma/prisma";
import { hashPassword } from "./auth.service";

export interface StudentInput {
  name: string;
  password?: string;
  departmentId: string;
  sectionId: string;
  academicYearId: string;
  admissionYear: number;
  currentSemester: number;
  isActive: boolean;
}

const studentInclude = {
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
  section: true,
  academicYear: true,
};

export class StudentNotFoundError extends Error {
  constructor() {
    super("Student not found");
  }
}

export class DuplicateStudentUserError extends Error {
  constructor() {
    super("User is already linked to a student");
  }
}

export class DuplicateUsnError extends Error {
  constructor() {
    super("Generated USN already exists");
  }
}

export class DuplicateEmailError extends Error {
  constructor(email?: string) {
    const message = email ? `Email ${email} already exists` : "Email already exists";
    super(message);
  }
}

export class InvalidStudentReferenceError extends Error {
  constructor() {
    super("User, department, section, or academic year does not exist");
  }
}

export class InvalidStudentUserRoleError extends Error {
  constructor() {
    super("Student user must have role STUDENT");
  }
}

export class SectionMismatchError extends Error {
  constructor() {
    super("Section must belong to the same department and academic year");
  }
}

function normalizeStudentInput(input: StudentInput): StudentInput {
  return {
    name: input.name.trim(),
    password: input.password,
    departmentId: input.departmentId.trim(),
    sectionId: input.sectionId.trim(),
    academicYearId: input.academicYearId.trim(),
    admissionYear: input.admissionYear,
    currentSemester: input.currentSemester,
    isActive: input.isActive,
  };
}

function isUniqueConstraintError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function isForeignKeyError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";
}

async function validateStudentReferences(data: Omit<StudentInput, "name" | "password">) {
  const [department, section, academicYear] = await Promise.all([
    prisma.department.findUnique({
      where: { id: data.departmentId },
      select: { id: true, code: true },
    }),
    prisma.section.findUnique({
      where: { id: data.sectionId },
      select: { id: true, departmentId: true, academicYearId: true },
    }),
    prisma.academicYear.findUnique({
      where: { id: data.academicYearId },
      select: { id: true },
    }),
  ]);

  if (!department || !section || !academicYear) {
    throw new InvalidStudentReferenceError();
  }

  if (section.departmentId !== data.departmentId || section.academicYearId !== data.academicYearId) {
    throw new SectionMismatchError();
  }

  return { department };
}

function getAdmissionYearSuffix(admissionYear: number) {
  return String(admissionYear).slice(-2).padStart(2, "0");
}

async function generateUsn(tx: Prisma.TransactionClient, admissionYear: number, departmentCode: string) {
  const prefix = `INT${getAdmissionYearSuffix(admissionYear)}${departmentCode.toUpperCase()}`;
  const latestStudent = await tx.student.findFirst({
    where: {
      admissionYear,
      usn: {
        startsWith: prefix,
      },
    },
    orderBy: {
      usn: "desc",
    },
    select: {
      usn: true,
    },
  });

  const latestSerial = latestStudent ? Number(latestStudent.usn.slice(prefix.length)) : 0;
  const nextSerial = latestSerial + 1;

  return `${prefix}${String(nextSerial).padStart(3, "0")}`;
}

function throwKnownStudentError(error: unknown): never {
  if (isUniqueConstraintError(error)) {
    const target = (error as any).meta?.target;
    if (Array.isArray(target) && target.includes("email")) {
      throw new DuplicateEmailError();
    }
    throw new DuplicateUsnError();
  }

  if (isForeignKeyError(error)) {
    throw new InvalidStudentReferenceError();
  }

  throw error;
}

export async function createStudent(input: StudentInput) {
  const data = normalizeStudentInput(input);
  const { department } = await validateStudentReferences(data);

  try {
    return await prisma.$transaction(async (tx) => {
      const usn = await generateUsn(tx, data.admissionYear, department.code);
      const email = `${usn}@${process.env.INSTITUTE_EMAIL_DOMAIN || "nitk.edu.in"}`;

      const existingUser = await tx.user.findUnique({
        where: { email },
        select: { id: true },
      });

      if (existingUser) {
        throw new DuplicateEmailError(email);
      }

      const passwordHash = await hashPassword(data.password || "student123");

      return await tx.student.create({
        data: {
          usn,
          admissionYear: data.admissionYear,
          currentSemester: data.currentSemester,
          isActive: data.isActive,
          department: { connect: { id: data.departmentId } },
          section: { connect: { id: data.sectionId } },
          academicYear: { connect: { id: data.academicYearId } },
          user: {
            create: {
              name: data.name,
              email,
              passwordHash,
              role: UserRole.STUDENT,
              isActive: data.isActive,
            },
          },
        },
        include: studentInclude,
      });
    });
  } catch (error) {
    throwKnownStudentError(error);
  }
}

export async function getStudents() {
  return prisma.student.findMany({
    include: studentInclude,
    orderBy: { usn: "asc" },
  });
}

export async function getStudentById(id: string) {
  const student = await prisma.student.findUnique({
    where: { id },
    include: studentInclude,
  });

  if (!student) {
    throw new StudentNotFoundError();
  }

  return student;
}

export async function updateStudent(id: string, input: StudentInput) {
  const data = normalizeStudentInput(input);
  const student = await prisma.student.findUnique({
    where: { id },
    select: { id: true, userId: true },
  });

  if (!student) {
    throw new StudentNotFoundError();
  }

  await validateStudentReferences(data);

  try {
    const passwordHash = data.password ? await hashPassword(data.password) : undefined;

    return await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: student.userId },
        data: {
          name: data.name,
          isActive: data.isActive,
          ...(passwordHash ? { passwordHash } : {}),
        },
      });

      return await tx.student.update({
        where: { id },
        data: {
          departmentId: data.departmentId,
          sectionId: data.sectionId,
          academicYearId: data.academicYearId,
          admissionYear: data.admissionYear,
          currentSemester: data.currentSemester,
          isActive: data.isActive,
        },
        include: studentInclude,
      });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new StudentNotFoundError();
    }

    throwKnownStudentError(error);
  }
}

export async function deleteStudent(id: string) {
  try {
    await prisma.student.delete({
      where: { id },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new StudentNotFoundError();
    }

    throw error;
  }
}
