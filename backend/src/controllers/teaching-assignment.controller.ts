import type { Request, Response } from "express";

import { prisma } from "../prisma/prisma";
import * as taService from "../services/teaching-assignment.service";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getValidatedId(req: Request, res: Response) {
  const { id } = req.params;

  if (typeof id !== "string" || id.trim().length === 0) {
    res.status(400).json({ message: "Teaching assignment id is required" });
    return null;
  }

  return id;
}

function getValidatedInput(req: Request, res: Response) {
  const { teacherId, offeringId, sectionId } = req.body as {
    teacherId?: unknown;
    offeringId?: unknown;
    sectionId?: unknown;
  };

  if (typeof teacherId !== "string" || teacherId.trim().length === 0) {
    res.status(400).json({ message: "teacherId is required" });
    return null;
  }

  if (typeof offeringId !== "string" || offeringId.trim().length === 0) {
    res.status(400).json({ message: "offeringId is required" });
    return null;
  }

  if (typeof sectionId !== "string" || sectionId.trim().length === 0) {
    res.status(400).json({ message: "sectionId is required" });
    return null;
  }

  return { teacherId, offeringId, sectionId };
}

function getFilters(req: Request) {
  const { teacherId, offeringId, sectionId, academicYearId } = req.query as {
    teacherId?: string;
    offeringId?: string;
    sectionId?: string;
    academicYearId?: string;
  };

  return {
    ...(teacherId?.trim() ? { teacherId: teacherId.trim() } : {}),
    ...(offeringId?.trim() ? { offeringId: offeringId.trim() } : {}),
    ...(sectionId?.trim() ? { sectionId: sectionId.trim() } : {}),
    ...(academicYearId?.trim() ? { academicYearId: academicYearId.trim() } : {}),
  };
}

function handleError(error: unknown, res: Response) {
  if (error instanceof taService.TeachingAssignmentNotFoundError) {
    return res.status(404).json({ message: error.message });
  }

  if (error instanceof taService.DuplicateTeachingAssignmentError) {
    return res.status(409).json({ message: error.message });
  }

  if (error instanceof taService.TeachingAssignmentInUseError) {
    return res.status(409).json({ message: error.message });
  }

  if (error instanceof taService.InvalidTeachingAssignmentReferenceError) {
    return res.status(400).json({ message: error.message });
  }

  if (error instanceof taService.InactiveEntityError) {
    return res.status(400).json({ message: error.message });
  }

  if (error instanceof taService.DepartmentMismatchError) {
    return res.status(400).json({ message: error.message });
  }

  console.error(error);
  return res.status(500).json({ message: "Internal server error" });
}

// ---------------------------------------------------------------------------
// ADMIN Handlers
// ---------------------------------------------------------------------------

export async function createTeachingAssignment(req: Request, res: Response) {
  const input = getValidatedInput(req, res);
  if (!input) return;

  try {
    const teachingAssignment = await taService.createTeachingAssignment(input);
    return res.status(201).json({ teachingAssignment });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getTeachingAssignments(req: Request, res: Response) {
  try {
    const filters = getFilters(req);
    const teachingAssignments = await taService.getTeachingAssignments(filters);
    return res.status(200).json({ teachingAssignments });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getTeachingAssignmentById(req: Request, res: Response) {
  const id = getValidatedId(req, res);
  if (!id) return;

  try {
    const teachingAssignment = await taService.getTeachingAssignmentById(id);
    return res.status(200).json({ teachingAssignment });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function deleteTeachingAssignment(req: Request, res: Response) {
  const id = getValidatedId(req, res);
  if (!id) return;

  try {
    const teachingAssignment = await taService.deleteTeachingAssignment(id);
    return res.status(200).json({ teachingAssignment });
  } catch (error) {
    return handleError(error, res);
  }
}

// ---------------------------------------------------------------------------
// TEACHER Handlers — scoped to the authenticated teacher's own assignments
// ---------------------------------------------------------------------------

/**
 * Resolves the Teacher record for the currently authenticated user.
 * Returns the teacher or writes a 401/404 response and returns null.
 */
async function resolveTeacher(req: Request, res: Response) {
  if (!req.user) {
    res.status(401).json({ message: "Authentication is required" });
    return null;
  }

  const teacher = await prisma.teacher.findUnique({
    where: { userId: req.user.id },
    select: { id: true },
  });

  if (!teacher) {
    res.status(404).json({ message: "Teacher profile not found for this user" });
    return null;
  }

  return teacher;
}

export async function getMyTeachingAssignments(req: Request, res: Response) {
  const teacher = await resolveTeacher(req, res);
  if (!teacher) return;

  try {
    // Force-scope to the authenticated teacher; ignore any teacherId query param
    const filters = { ...getFilters(req), teacherId: teacher.id };
    const teachingAssignments = await taService.getTeachingAssignments(filters);
    return res.status(200).json({ teachingAssignments });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getMyTeachingAssignmentById(req: Request, res: Response) {
  const id = getValidatedId(req, res);
  if (!id) return;

  const teacher = await resolveTeacher(req, res);
  if (!teacher) return;

  try {
    const teachingAssignment = await taService.getTeachingAssignmentById(id);

    if (teachingAssignment.teacherId !== teacher.id) {
      return res.status(403).json({
        message: "You are not authorized to access this teaching assignment.",
      });
    }

    return res.status(200).json({ teachingAssignment });
  } catch (error) {
    return handleError(error, res);
  }
}
