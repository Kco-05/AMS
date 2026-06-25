import type { Request, Response } from "express";

import * as semesterOfferingService from "../services/semester-offering.service";

function getValidatedSemesterOfferingInput(req: Request, res: Response) {
  const { deptSubjectId, academicYearId, activatedBy, activatedById, isActive } = req.body as {
    deptSubjectId?: unknown;
    academicYearId?: unknown;
    activatedBy?: unknown;
    activatedById?: unknown;
    isActive?: unknown;
  };

  const teacherId = activatedById ?? activatedBy;

  if (typeof deptSubjectId !== "string" || deptSubjectId.trim().length === 0) {
    res.status(400).json({ message: "deptSubjectId is required" });
    return null;
  }

  if (typeof academicYearId !== "string" || academicYearId.trim().length === 0) {
    res.status(400).json({ message: "academicYearId is required" });
    return null;
  }

  let validTeacherId: string | undefined | null;
  if (teacherId !== undefined && teacherId !== null) {
    if (typeof teacherId !== "string" || teacherId.trim().length === 0) {
      res.status(400).json({ message: "activatedBy must be a non-empty string if provided" });
      return null;
    }
    validTeacherId = teacherId;
  } else {
    validTeacherId = teacherId === null ? null : undefined;
  }

  if (isActive !== undefined && typeof isActive !== "boolean") {
    res.status(400).json({ message: "isActive must be a boolean" });
    return null;
  }

  return {
    deptSubjectId,
    academicYearId,
    activatedById: validTeacherId,
    isActive: isActive ?? true,
  };
}

function getValidatedUpdateSemesterOfferingInput(req: Request, res: Response) {
  const { activatedBy, activatedById, isActive } = req.body as {
    activatedBy?: unknown;
    activatedById?: unknown;
    isActive?: unknown;
  };

  const teacherId = activatedById ?? activatedBy;

  let validTeacherId: string | undefined | null;
  if (teacherId !== undefined) {
    if (teacherId !== null && (typeof teacherId !== "string" || teacherId.trim().length === 0)) {
      res.status(400).json({ message: "activatedBy must be a non-empty string if provided" });
      return null;
    }
    validTeacherId = teacherId as string | null;
  }

  if (isActive !== undefined && typeof isActive !== "boolean") {
    res.status(400).json({ message: "isActive must be a boolean" });
    return null;
  }

  return {
    activatedById: validTeacherId,
    isActive: isActive as boolean | undefined,
  };
}

function getSemesterOfferingId(req: Request, res: Response) {
  const { id } = req.params;

  if (typeof id !== "string" || id.trim().length === 0) {
    res.status(400).json({ message: "Semester offering id is required" });
    return null;
  }

  return id;
}

function handleSemesterOfferingError(error: unknown, res: Response) {
  if (error instanceof semesterOfferingService.SemesterOfferingNotFoundError) {
    return res.status(404).json({ message: error.message });
  }

  if (error instanceof semesterOfferingService.DuplicateSemesterOfferingError) {
    return res.status(409).json({ message: error.message });
  }

  if (error instanceof semesterOfferingService.SemesterOfferingInUseError) {
    return res.status(409).json({ message: error.message });
  }

  if (error instanceof semesterOfferingService.InvalidSemesterOfferingReferenceError) {
    return res.status(400).json({ message: error.message });
  }

  console.error(error);
  return res.status(500).json({ message: "Internal server error" });
}

export async function createSemesterOffering(req: Request, res: Response) {
  const input = getValidatedSemesterOfferingInput(req, res);

  if (!input) {
    return;
  }

  try {
    const semesterOffering = await semesterOfferingService.createSemesterOffering(input);
    return res.status(201).json({ semesterOffering });
  } catch (error) {
    return handleSemesterOfferingError(error, res);
  }
}

export async function getSemesterOfferings(_req: Request, res: Response) {
  try {
    const semesterOfferings = await semesterOfferingService.getSemesterOfferings();
    return res.status(200).json({ semesterOfferings });
  } catch (error) {
    return handleSemesterOfferingError(error, res);
  }
}

export async function getSemesterOfferingById(req: Request, res: Response) {
  const id = getSemesterOfferingId(req, res);

  if (!id) {
    return;
  }

  try {
    const semesterOffering = await semesterOfferingService.getSemesterOfferingById(id);
    return res.status(200).json({ semesterOffering });
  } catch (error) {
    return handleSemesterOfferingError(error, res);
  }
}

export async function updateSemesterOffering(req: Request, res: Response) {
  const id = getSemesterOfferingId(req, res);

  if (!id) {
    return;
  }

  const input = getValidatedUpdateSemesterOfferingInput(req, res);

  if (!input) {
    return;
  }

  try {
    const semesterOffering = await semesterOfferingService.updateSemesterOffering(id, input);
    return res.status(200).json({ semesterOffering });
  } catch (error) {
    return handleSemesterOfferingError(error, res);
  }
}

export async function deleteSemesterOffering(req: Request, res: Response) {
  const id = getSemesterOfferingId(req, res);

  if (!id) {
    return;
  }

  try {
    const semesterOffering = await semesterOfferingService.deleteSemesterOffering(id);
    return res.status(200).json({ semesterOffering });
  } catch (error) {
    return handleSemesterOfferingError(error, res);
  }
}
