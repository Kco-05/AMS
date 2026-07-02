import type { Request, Response } from "express";

import * as teacherService from "../services/teacher.service";

function getValidatedTeacherInput(req: Request, res: Response) {
  const { name, email, password, departmentId, employeeId, isHod, isActive } = req.body as {
    name?: unknown;
    email?: unknown;
    password?: unknown;
    departmentId?: unknown;
    employeeId?: unknown;
    isHod?: unknown;
    isActive?: unknown;
  };

  if (typeof name !== "string" || name.trim().length === 0) {
    res.status(400).json({ message: "name is required" });
    return null;
  }

  if (typeof email !== "string" || email.trim().length === 0) {
    res.status(400).json({ message: "email is required" });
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

  if (typeof employeeId !== "string" || employeeId.trim().length === 0) {
    res.status(400).json({ message: "employeeId is required" });
    return null;
  }

  if (isHod !== undefined && typeof isHod !== "boolean") {
    res.status(400).json({ message: "isHod must be a boolean" });
    return null;
  }

  if (isActive !== undefined && typeof isActive !== "boolean") {
    res.status(400).json({ message: "isActive must be a boolean" });
    return null;
  }

  return {
    name: name.trim(),
    email: email.trim(),
    password: typeof password === "string" ? password : undefined,
    departmentId: departmentId.trim(),
    employeeId: employeeId.trim(),
    isHod: isHod ?? false,
    isActive: isActive ?? true,
  };
}

function getTeacherId(req: Request, res: Response) {
  const { id } = req.params;

  if (typeof id !== "string" || id.trim().length === 0) {
    res.status(400).json({ message: "Teacher id is required" });
    return null;
  }

  return id;
}

function handleTeacherError(error: unknown, res: Response) {
  if (error instanceof teacherService.TeacherNotFoundError) {
    return res.status(404).json({ message: error.message });
  }

  if (
    error instanceof teacherService.DuplicateEmployeeIdError ||
    error instanceof teacherService.DuplicateTeacherUserError ||
    error instanceof teacherService.ActiveHodExistsError
  ) {
    return res.status(409).json({ message: error.message });
  }

  if (error instanceof teacherService.InvalidTeacherReferenceError) {
    return res.status(400).json({ message: error.message });
  }

  console.error(error);
  return res.status(500).json({ message: "Internal server error" });
}

export async function createTeacher(req: Request, res: Response) {
  const input = getValidatedTeacherInput(req, res);

  if (!input) {
    return;
  }

  try {
    const teacher = await teacherService.createTeacher(input);
    return res.status(201).json({ teacher });
  } catch (error) {
    return handleTeacherError(error, res);
  }
}

export async function getTeachers(_req: Request, res: Response) {
  try {
    const teachers = await teacherService.getTeachers();
    return res.status(200).json({ teachers });
  } catch (error) {
    return handleTeacherError(error, res);
  }
}

export async function getTeacherById(req: Request, res: Response) {
  const id = getTeacherId(req, res);

  if (!id) {
    return;
  }

  try {
    const teacher = await teacherService.getTeacherById(id);
    return res.status(200).json({ teacher });
  } catch (error) {
    return handleTeacherError(error, res);
  }
}

export async function updateTeacher(req: Request, res: Response) {
  const id = getTeacherId(req, res);

  if (!id) {
    return;
  }

  const input = getValidatedTeacherInput(req, res);

  if (!input) {
    return;
  }

  try {
    const teacher = await teacherService.updateTeacher(id, input);
    return res.status(200).json({ teacher });
  } catch (error) {
    return handleTeacherError(error, res);
  }
}

export async function deleteTeacher(req: Request, res: Response) {
  const id = getTeacherId(req, res);

  if (!id) {
    return;
  }

  try {
    await teacherService.deleteTeacher(id);
    return res.status(200).json({ message: "Teacher deleted successfully" });
  } catch (error) {
    return handleTeacherError(error, res);
  }
}
