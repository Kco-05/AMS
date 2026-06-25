import type { Request, Response } from "express";

import * as adminService from "../services/admin.service";

function getValidatedDepartmentInput(req: Request, res: Response) {
  const { name, code } = req.body as {
    name?: unknown;
    code?: unknown;
  };

  if (typeof name !== "string" || name.trim().length === 0) {
    res.status(400).json({ message: "Department name is required" });
    return null;
  }

  if (typeof code !== "string" || code.trim().length === 0) {
    res.status(400).json({ message: "Department code is required" });
    return null;
  }

  return {
    name,
    code,
  };
}

function getDepartmentId(req: Request, res: Response) {
  const { id } = req.params;

  if (typeof id !== "string" || id.trim().length === 0) {
    res.status(400).json({ message: "Department id is required" });
    return null;
  }

  return id;
}

function handleDepartmentError(error: unknown, res: Response) {
  if (error instanceof adminService.DepartmentNotFoundError) {
    return res.status(404).json({ message: error.message });
  }

  if (error instanceof adminService.DuplicateDepartmentCodeError) {
    return res.status(409).json({ message: error.message });
  }

  console.error(error);
  return res.status(500).json({ message: "Internal server error" });
}

export async function createDepartment(req: Request, res: Response) {
  const input = getValidatedDepartmentInput(req, res);

  if (!input) {
    return;
  }

  try {
    const department = await adminService.createDepartment(input);
    return res.status(201).json({ department });
  } catch (error) {
    return handleDepartmentError(error, res);
  }
}

export async function getDepartments(_req: Request, res: Response) {
  try {
    const departments = await adminService.getDepartments();
    return res.status(200).json({ departments });
  } catch (error) {
    return handleDepartmentError(error, res);
  }
}

export async function getDepartmentById(req: Request, res: Response) {
  const id = getDepartmentId(req, res);

  if (!id) {
    return;
  }

  try {
    const department = await adminService.getDepartmentById(id);
    return res.status(200).json({ department });
  } catch (error) {
    return handleDepartmentError(error, res);
  }
}

export async function updateDepartment(req: Request, res: Response) {
  const id = getDepartmentId(req, res);

  if (!id) {
    return;
  }

  const input = getValidatedDepartmentInput(req, res);

  if (!input) {
    return;
  }

  try {
    const department = await adminService.updateDepartment(id, input);
    return res.status(200).json({ department });
  } catch (error) {
    return handleDepartmentError(error, res);
  }
}

export async function deleteDepartment(req: Request, res: Response) {
  const id = getDepartmentId(req, res);

  if (!id) {
    return;
  }

  try {
    await adminService.deleteDepartment(id);
    return res.status(200).json({ message: "Department deleted successfully" });
  } catch (error) {
    return handleDepartmentError(error, res);
  }
}
