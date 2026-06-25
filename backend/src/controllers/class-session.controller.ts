import type { Request, Response } from "express";

import * as classSessionService from "../services/class-session.service";
import { resolveTeacher } from "../utils/resolve-user";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getValidatedId(req: Request, res: Response) {
  const { id } = req.params;

  if (typeof id !== "string" || id.trim().length === 0) {
    res.status(400).json({ message: "Class session id is required" });
    return null;
  }

  return id;
}

function getValidatedInput(req: Request, res: Response) {
  const { assignmentId, sessionDate, startTime, endTime, topic } = req.body as {
    assignmentId?: unknown;
    sessionDate?: unknown;
    startTime?: unknown;
    endTime?: unknown;
    topic?: unknown;
  };

  if (typeof assignmentId !== "string" || assignmentId.trim().length === 0) {
    res.status(400).json({ message: "assignmentId is required" });
    return null;
  }

  if (typeof sessionDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(sessionDate)) {
    res.status(400).json({ message: "sessionDate is required and must be in YYYY-MM-DD format" });
    return null;
  }

  if (typeof startTime !== "string" || !/^\d{2}:\d{2}$/.test(startTime)) {
    res.status(400).json({ message: "startTime is required and must be in HH:MM format" });
    return null;
  }

  if (typeof endTime !== "string" || !/^\d{2}:\d{2}$/.test(endTime)) {
    res.status(400).json({ message: "endTime is required and must be in HH:MM format" });
    return null;
  }

  if (topic !== undefined && typeof topic !== "string") {
    res.status(400).json({ message: "topic must be a string" });
    return null;
  }

  return { assignmentId, sessionDate, startTime, endTime, topic };
}

function getFilters(req: Request) {
  const { assignmentId, academicYearId, createdById } = req.query as {
    assignmentId?: string;
    academicYearId?: string;
    createdById?: string;
  };

  return {
    ...(assignmentId?.trim() ? { assignmentId: assignmentId.trim() } : {}),
    ...(academicYearId?.trim() ? { academicYearId: academicYearId.trim() } : {}),
    ...(createdById?.trim() ? { createdById: createdById.trim() } : {}),
  };
}

function handleError(error: unknown, res: Response) {
  if (error instanceof classSessionService.ClassSessionNotFoundError) {
    return res.status(404).json({ message: error.message });
  }

  if (error instanceof classSessionService.AssignmentOwnershipError) {
    return res.status(403).json({ message: error.message });
  }

  if (error instanceof classSessionService.OverlappingSessionError) {
    return res.status(409).json({ message: error.message });
  }

  if (
    error instanceof classSessionService.InvalidClassSessionReferenceError ||
    error instanceof classSessionService.InactiveOfferingError ||
    error instanceof classSessionService.FutureDateError ||
    error instanceof classSessionService.InvalidTimeRangeError
  ) {
    return res.status(400).json({ message: error.message });
  }

  console.error(error);
  return res.status(500).json({ message: "Internal server error" });
}

// ---------------------------------------------------------------------------
// ADMIN Handlers
// ---------------------------------------------------------------------------

export async function getClassSessions(req: Request, res: Response) {
  try {
    const filters = getFilters(req);
    const classSessions = await classSessionService.getClassSessions(filters);
    return res.status(200).json({ classSessions });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getClassSessionById(req: Request, res: Response) {
  const id = getValidatedId(req, res);
  if (!id) return;

  try {
    const classSession = await classSessionService.getClassSessionById(id);
    return res.status(200).json({ classSession });
  } catch (error) {
    return handleError(error, res);
  }
}

// ---------------------------------------------------------------------------
// TEACHER Handlers
// ---------------------------------------------------------------------------

export async function createClassSession(req: Request, res: Response) {
  const input = getValidatedInput(req, res);
  if (!input) return;

  const teacher = await resolveTeacher(req, res);
  if (!teacher) return;

  try {
    const classSession = await classSessionService.createClassSession(input, teacher.id);
    return res.status(201).json({ classSession });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getMyClassSessions(req: Request, res: Response) {
  const teacher = await resolveTeacher(req, res);
  if (!teacher) return;

  try {
    // Force-scope to the authenticated teacher's created sessions
    const filters = { ...getFilters(req), createdById: teacher.id };
    const classSessions = await classSessionService.getClassSessions(filters);
    return res.status(200).json({ classSessions });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getMyClassSessionById(req: Request, res: Response) {
  const id = getValidatedId(req, res);
  if (!id) return;

  const teacher = await resolveTeacher(req, res);
  if (!teacher) return;

  try {
    const classSession = await classSessionService.getClassSessionById(id);

    if (classSession.createdById !== teacher.id) {
      return res.status(403).json({
        message: "You are not authorized to access this class session.",
      });
    }

    return res.status(200).json({ classSession });
  } catch (error) {
    return handleError(error, res);
  }
}
