import type { Request, Response } from "express";

import * as academicYearService from "../services/academic-year.service";

function parseDate(value: unknown) {
  if (typeof value !== "string" || value.trim().length === 0) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
}

function getValidatedAcademicYearInput(req: Request, res: Response) {
  const { yearName, startDate, endDate, isCurrent } = req.body as {
    yearName?: unknown;
    startDate?: unknown;
    endDate?: unknown;
    isCurrent?: unknown;
  };

  if (typeof yearName !== "string" || yearName.trim().length === 0) {
    res.status(400).json({ message: "Academic year name is required" });
    return null;
  }

  const parsedStartDate = parseDate(startDate);

  if (!parsedStartDate) {
    res.status(400).json({ message: "Valid startDate is required" });
    return null;
  }

  const parsedEndDate = parseDate(endDate);

  if (!parsedEndDate) {
    res.status(400).json({ message: "Valid endDate is required" });
    return null;
  }

  if (parsedStartDate >= parsedEndDate) {
    res.status(400).json({ message: "startDate must be before endDate" });
    return null;
  }

  if (isCurrent !== undefined && typeof isCurrent !== "boolean") {
    res.status(400).json({ message: "isCurrent must be a boolean" });
    return null;
  }

  return {
    yearName,
    startDate: parsedStartDate,
    endDate: parsedEndDate,
    isCurrent: isCurrent ?? false,
  };
}

function getAcademicYearId(req: Request, res: Response) {
  const { id } = req.params;

  if (typeof id !== "string" || id.trim().length === 0) {
    res.status(400).json({ message: "Academic year id is required" });
    return null;
  }

  return id;
}

function handleAcademicYearError(error: unknown, res: Response) {
  if (error instanceof academicYearService.AcademicYearNotFoundError) {
    return res.status(404).json({ message: error.message });
  }

  if (error instanceof academicYearService.DuplicateAcademicYearError) {
    return res.status(409).json({ message: error.message });
  }

  console.error(error);
  return res.status(500).json({ message: "Internal server error" });
}

export async function createAcademicYear(req: Request, res: Response) {
  const input = getValidatedAcademicYearInput(req, res);

  if (!input) {
    return;
  }

  try {
    const academicYear = await academicYearService.createAcademicYear(input);
    return res.status(201).json({ academicYear });
  } catch (error) {
    return handleAcademicYearError(error, res);
  }
}

export async function getAcademicYears(_req: Request, res: Response) {
  try {
    const academicYears = await academicYearService.getAcademicYears();
    return res.status(200).json({ academicYears });
  } catch (error) {
    return handleAcademicYearError(error, res);
  }
}

export async function getAcademicYearById(req: Request, res: Response) {
  const id = getAcademicYearId(req, res);

  if (!id) {
    return;
  }

  try {
    const academicYear = await academicYearService.getAcademicYearById(id);
    return res.status(200).json({ academicYear });
  } catch (error) {
    return handleAcademicYearError(error, res);
  }
}

export async function updateAcademicYear(req: Request, res: Response) {
  const id = getAcademicYearId(req, res);

  if (!id) {
    return;
  }

  const input = getValidatedAcademicYearInput(req, res);

  if (!input) {
    return;
  }

  try {
    const academicYear = await academicYearService.updateAcademicYear(id, input);
    return res.status(200).json({ academicYear });
  } catch (error) {
    return handleAcademicYearError(error, res);
  }
}
