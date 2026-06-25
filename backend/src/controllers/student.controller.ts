import type { Request, Response } from "express";

import * as studentService from "../services/student.service";

function getValidatedStudentInput(req: Request, res: Response) {
  const { name, password, departmentId, sectionId, academicYearId, admissionYear, currentSemester, isActive } =
    req.body as {
      name?: unknown;
      password?: unknown;
      departmentId?: unknown;
      sectionId?: unknown;
      academicYearId?: unknown;
      admissionYear?: unknown;
      currentSemester?: unknown;
      isActive?: unknown;
    };

  if (typeof name !== "string" || name.trim().length === 0) {
    res.status(400).json({ message: "name is required" });
    return null;
  }

  if (password !== undefined && (typeof password !== "string" || password.length < 8)) {
    res.status(400).json({ message: "password must be at least 8 characters long" });
    return null;
  }

  if (typeof departmentId !== "string" || departmentId.trim().length === 0) {
    res.status(400).json({ message: "departmentId is required" });
    return null;
  }

  if (typeof sectionId !== "string" || sectionId.trim().length === 0) {
    res.status(400).json({ message: "sectionId is required" });
    return null;
  }

  if (typeof academicYearId !== "string" || academicYearId.trim().length === 0) {
    res.status(400).json({ message: "academicYearId is required" });
    return null;
  }

  if (typeof admissionYear !== "number" || !Number.isInteger(admissionYear) || admissionYear < 1900) {
    res.status(400).json({ message: "admissionYear must be a valid year" });
    return null;
  }

  if (
    typeof currentSemester !== "number" ||
    !Number.isInteger(currentSemester) ||
    currentSemester < 1 ||
    currentSemester > 8
  ) {
    res.status(400).json({ message: "currentSemester must be an integer between 1 and 8" });
    return null;
  }

  if (isActive !== undefined && typeof isActive !== "boolean") {
    res.status(400).json({ message: "isActive must be a boolean" });
    return null;
  }

  return {
    name,
    password,
    departmentId,
    sectionId,
    academicYearId,
    admissionYear,
    currentSemester,
    isActive: isActive ?? true,
  };
}

function getStudentId(req: Request, res: Response) {
  const { id } = req.params;

  if (typeof id !== "string" || id.trim().length === 0) {
    res.status(400).json({ message: "Student id is required" });
    return null;
  }

  return id;
}

function handleStudentError(error: unknown, res: Response) {
  if (error instanceof studentService.StudentNotFoundError) {
    return res.status(404).json({ message: error.message });
  }

  if (
    error instanceof studentService.DuplicateStudentUserError ||
    error instanceof studentService.DuplicateUsnError ||
    error instanceof studentService.DuplicateEmailError
  ) {
    return res.status(409).json({ message: error.message });
  }

  if (
    error instanceof studentService.InvalidStudentReferenceError ||
    error instanceof studentService.InvalidStudentUserRoleError ||
    error instanceof studentService.SectionMismatchError
  ) {
    return res.status(400).json({ message: error.message });
  }

  console.error(error);
  return res.status(500).json({ message: "Internal server error" });
}

export async function createStudent(req: Request, res: Response) {
  const input = getValidatedStudentInput(req, res);

  if (!input) {
    return;
  }

  try {
    const student = await studentService.createStudent(input);
    return res.status(201).json({ student });
  } catch (error) {
    return handleStudentError(error, res);
  }
}

export async function getStudents(_req: Request, res: Response) {
  try {
    const students = await studentService.getStudents();
    return res.status(200).json({ students });
  } catch (error) {
    return handleStudentError(error, res);
  }
}

export async function getStudentById(req: Request, res: Response) {
  const id = getStudentId(req, res);

  if (!id) {
    return;
  }

  try {
    const student = await studentService.getStudentById(id);
    return res.status(200).json({ student });
  } catch (error) {
    return handleStudentError(error, res);
  }
}

export async function updateStudent(req: Request, res: Response) {
  const id = getStudentId(req, res);

  if (!id) {
    return;
  }

  const input = getValidatedStudentInput(req, res);

  if (!input) {
    return;
  }

  try {
    const student = await studentService.updateStudent(id, input);
    return res.status(200).json({ student });
  } catch (error) {
    return handleStudentError(error, res);
  }
}

export async function deleteStudent(req: Request, res: Response) {
  const id = getStudentId(req, res);

  if (!id) {
    return;
  }

  try {
    await studentService.deleteStudent(id);
    return res.status(200).json({ message: "Student deleted successfully" });
  } catch (error) {
    return handleStudentError(error, res);
  }
}
