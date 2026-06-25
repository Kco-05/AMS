import type { Request, Response } from "express";

import * as sectionService from "../services/section.service";

function getValidatedSectionInput(req: Request, res: Response) {
  const { departmentId, academicYearId, semester, name, capacity, isActive } = req.body as {
    departmentId?: unknown;
    academicYearId?: unknown;
    semester?: unknown;
    name?: unknown;
    capacity?: unknown;
    isActive?: unknown;
  };

  if (typeof departmentId !== "string" || departmentId.trim().length === 0) {
    res.status(400).json({ message: "departmentId is required" });
    return null;
  }

  if (typeof academicYearId !== "string" || academicYearId.trim().length === 0) {
    res.status(400).json({ message: "academicYearId is required" });
    return null;
  }

  if (typeof semester !== "number" || !Number.isInteger(semester) || semester < 1 || semester > 8) {
    res.status(400).json({ message: "semester must be an integer between 1 and 8" });
    return null;
  }

  if (typeof name !== "string" || name.trim().length === 0) {
    res.status(400).json({ message: "name is required" });
    return null;
  }

  if (typeof capacity !== "number" || !Number.isInteger(capacity) || capacity <= 0) {
    res.status(400).json({ message: "capacity must be a positive integer" });
    return null;
  }

  if (isActive !== undefined && typeof isActive !== "boolean") {
    res.status(400).json({ message: "isActive must be a boolean" });
    return null;
  }

  return {
    departmentId,
    academicYearId,
    semester,
    name,
    capacity,
    isActive: isActive ?? false,
  };
}

function getSectionId(req: Request, res: Response) {
  const { id } = req.params;

  if (typeof id !== "string" || id.trim().length === 0) {
    res.status(400).json({ message: "Section id is required" });
    return null;
  }

  return id;
}

function handleSectionError(error: unknown, res: Response) {
  if (error instanceof sectionService.SectionNotFoundError) {
    return res.status(404).json({ message: error.message });
  }

  if (error instanceof sectionService.DuplicateSectionError) {
    return res.status(409).json({ message: error.message });
  }

  if (error instanceof sectionService.InvalidSectionReferenceError) {
    return res.status(400).json({ message: error.message });
  }

  console.error(error);
  return res.status(500).json({ message: "Internal server error" });
}

export async function createSection(req: Request, res: Response) {
  const input = getValidatedSectionInput(req, res);

  if (!input) {
    return;
  }

  try {
    const section = await sectionService.createSection(input);
    return res.status(201).json({ section });
  } catch (error) {
    return handleSectionError(error, res);
  }
}

export async function getSections(_req: Request, res: Response) {
  try {
    const sections = await sectionService.getSections();
    return res.status(200).json({ sections });
  } catch (error) {
    return handleSectionError(error, res);
  }
}

export async function getSectionById(req: Request, res: Response) {
  const id = getSectionId(req, res);

  if (!id) {
    return;
  }

  try {
    const section = await sectionService.getSectionById(id);
    return res.status(200).json({ section });
  } catch (error) {
    return handleSectionError(error, res);
  }
}

export async function updateSection(req: Request, res: Response) {
  const id = getSectionId(req, res);

  if (!id) {
    return;
  }

  const input = getValidatedSectionInput(req, res);

  if (!input) {
    return;
  }

  try {
    const section = await sectionService.updateSection(id, input);
    return res.status(200).json({ section });
  } catch (error) {
    return handleSectionError(error, res);
  }
}

export async function deleteSection(req: Request, res: Response) {
  const id = getSectionId(req, res);

  if (!id) {
    return;
  }

  try {
    await sectionService.deleteSection(id);
    return res.status(200).json({ message: "Section deleted successfully" });
  } catch (error) {
    return handleSectionError(error, res);
  }
}
