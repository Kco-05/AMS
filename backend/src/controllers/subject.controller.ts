import { SubjectType } from "@prisma/client";
import type { Request, Response } from "express";

import * as subjectService from "../services/subject.service";

function getValidatedSubjectInput(req: Request, res: Response) {
  const { code, name, credits, type } = req.body as {
    code?: unknown;
    name?: unknown;
    credits?: unknown;
    type?: unknown;
  };

  if (typeof code !== "string" || code.trim().length === 0) {
    res.status(400).json({ message: "Subject code is required" });
    return null;
  }

  if (typeof name !== "string" || name.trim().length === 0) {
    res.status(400).json({ message: "Subject name is required" });
    return null;
  }

  if (typeof credits !== "number" || !Number.isInteger(credits) || credits <= 0) {
    res.status(400).json({ message: "Credits must be a positive integer" });
    return null;
  }

  if (type !== SubjectType.CORE && type !== SubjectType.ELECTIVE) {
    res.status(400).json({ message: "Subject type must be CORE or ELECTIVE" });
    return null;
  }

  return {
    code,
    name,
    credits,
    type,
  };
}

function getSubjectId(req: Request, res: Response) {
  const { id } = req.params;

  if (typeof id !== "string" || id.trim().length === 0) {
    res.status(400).json({ message: "Subject id is required" });
    return null;
  }

  return id;
}

function handleSubjectError(error: unknown, res: Response) {
  if (error instanceof subjectService.SubjectNotFoundError) {
    return res.status(404).json({ message: error.message });
  }

  if (error instanceof subjectService.DuplicateSubjectCodeError) {
    return res.status(409).json({ message: error.message });
  }

  console.error(error);
  return res.status(500).json({ message: "Internal server error" });
}

export async function createSubject(req: Request, res: Response) {
  const input = getValidatedSubjectInput(req, res);

  if (!input) {
    return;
  }

  try {
    const subject = await subjectService.createSubject(input);
    return res.status(201).json({ subject });
  } catch (error) {
    return handleSubjectError(error, res);
  }
}

export async function getSubjects(_req: Request, res: Response) {
  try {
    const subjects = await subjectService.getSubjects();
    return res.status(200).json({ subjects });
  } catch (error) {
    return handleSubjectError(error, res);
  }
}

export async function getSubjectById(req: Request, res: Response) {
  const id = getSubjectId(req, res);

  if (!id) {
    return;
  }

  try {
    const subject = await subjectService.getSubjectById(id);
    return res.status(200).json({ subject });
  } catch (error) {
    return handleSubjectError(error, res);
  }
}

export async function updateSubject(req: Request, res: Response) {
  const id = getSubjectId(req, res);

  if (!id) {
    return;
  }

  const input = getValidatedSubjectInput(req, res);

  if (!input) {
    return;
  }

  try {
    const subject = await subjectService.updateSubject(id, input);
    return res.status(200).json({ subject });
  } catch (error) {
    return handleSubjectError(error, res);
  }
}

export async function deleteSubject(req: Request, res: Response) {
  const id = getSubjectId(req, res);

  if (!id) {
    return;
  }

  try {
    await subjectService.deleteSubject(id);
    return res.status(200).json({ message: "Subject deleted successfully" });
  } catch (error) {
    return handleSubjectError(error, res);
  }
}
