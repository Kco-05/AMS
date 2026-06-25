import type { Request, Response } from "express";

import * as departmentSubjectService from "../services/department-subject.service";

function getValidatedDepartmentSubjectInput(req: Request, res: Response) {
  const { departmentId, subjectId, semester, isDefault } = req.body as {
    departmentId?: unknown;
    subjectId?: unknown;
    semester?: unknown;
    isDefault?: unknown;
  };

  if (typeof departmentId !== "string" || departmentId.trim().length === 0) {
    res.status(400).json({ message: "departmentId is required" });
    return null;
  }

  if (typeof subjectId !== "string" || subjectId.trim().length === 0) {
    res.status(400).json({ message: "subjectId is required" });
    return null;
  }

  if (typeof semester !== "number" || !Number.isInteger(semester) || semester < 1 || semester > 8) {
    res.status(400).json({ message: "semester must be an integer between 1 and 8" });
    return null;
  }

  if (isDefault !== undefined && typeof isDefault !== "boolean") {
    res.status(400).json({ message: "isDefault must be a boolean" });
    return null;
  }

  return {
    departmentId,
    subjectId,
    semester,
    isDefault: isDefault ?? true,
  };
}

function getDepartmentSubjectId(req: Request, res: Response) {
  const { id } = req.params;

  if (typeof id !== "string" || id.trim().length === 0) {
    res.status(400).json({ message: "Department subject id is required" });
    return null;
  }

  return id;
}

function handleDepartmentSubjectError(error: unknown, res: Response) {
  if (error instanceof departmentSubjectService.DepartmentSubjectNotFoundError) {
    return res.status(404).json({ message: error.message });
  }

  if (error instanceof departmentSubjectService.DuplicateDepartmentSubjectError) {
    return res.status(409).json({ message: error.message });
  }

  if (error instanceof departmentSubjectService.InvalidDepartmentSubjectReferenceError) {
    return res.status(400).json({ message: error.message });
  }

  console.error(error);
  return res.status(500).json({ message: "Internal server error" });
}

export async function createDepartmentSubject(req: Request, res: Response) {
  const input = getValidatedDepartmentSubjectInput(req, res);

  if (!input) {
    return;
  }

  try {
    const departmentSubject = await departmentSubjectService.createDepartmentSubject(input);
    return res.status(201).json({ departmentSubject });
  } catch (error) {
    return handleDepartmentSubjectError(error, res);
  }
}

export async function getDepartmentSubjects(_req: Request, res: Response) {
  try {
    const departmentSubjects = await departmentSubjectService.getDepartmentSubjects();
    return res.status(200).json({ departmentSubjects });
  } catch (error) {
    return handleDepartmentSubjectError(error, res);
  }
}

export async function getDepartmentSubjectById(req: Request, res: Response) {
  const id = getDepartmentSubjectId(req, res);

  if (!id) {
    return;
  }

  try {
    const departmentSubject = await departmentSubjectService.getDepartmentSubjectById(id);
    return res.status(200).json({ departmentSubject });
  } catch (error) {
    return handleDepartmentSubjectError(error, res);
  }
}

export async function deleteDepartmentSubject(req: Request, res: Response) {
  const id = getDepartmentSubjectId(req, res);

  if (!id) {
    return;
  }

  try {
    await departmentSubjectService.deleteDepartmentSubject(id);
    return res.status(200).json({ message: "Department subject deleted successfully" });
  } catch (error) {
    return handleDepartmentSubjectError(error, res);
  }
}
