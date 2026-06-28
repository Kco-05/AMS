import type { Request, Response } from "express";
import { AttendanceStatus } from "@prisma/client";

import * as attendanceService from "../services/attendance.service";
import { resolveTeacher, resolveStudent } from "../utils/resolve-user";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getValidatedId(req: Request, res: Response, paramName = "id") {
  const id = req.params[paramName];

  if (typeof id !== "string" || id.trim().length === 0) {
    res.status(400).json({ message: `${paramName} is required` });
    return null;
  }

  return id;
}

function getValidatedBulkInput(req: Request, res: Response) {
  const { sessionId, records } = req.body as {
    sessionId?: unknown;
    records?: unknown;
  };

  if (typeof sessionId !== "string" || sessionId.trim().length === 0) {
    res.status(400).json({ message: "sessionId is required" });
    return null;
  }

  if (!Array.isArray(records) || records.length === 0) {
    res.status(400).json({ message: "records must be a non-empty array" });
    return null;
  }

  const validRecords = [];
  for (const record of records) {
    if (typeof record.studentId !== "string" || record.studentId.trim().length === 0) {
      res.status(400).json({ message: "Each record must have a valid studentId" });
      return null;
    }

    if (record.status !== AttendanceStatus.PRESENT && record.status !== AttendanceStatus.ABSENT) {
      res.status(400).json({ message: `Each record must have a valid status (${AttendanceStatus.PRESENT} or ${AttendanceStatus.ABSENT})` });
      return null;
    }

    if (record.remarks !== undefined && typeof record.remarks !== "string") {
      res.status(400).json({ message: "remarks must be a string" });
      return null;
    }

    validRecords.push({
      studentId: record.studentId,
      status: record.status,
      remarks: record.remarks,
    });
  }

  return { sessionId, records: validRecords };
}

function getValidatedPatchInput(req: Request, res: Response) {
  const { status, remarks, reason } = req.body as {
    status?: unknown;
    remarks?: unknown;
    reason?: unknown;
  };

  if (
    status !== undefined &&
    status !== AttendanceStatus.PRESENT &&
    status !== AttendanceStatus.ABSENT
  ) {
    res.status(400).json({ message: `status must be ${AttendanceStatus.PRESENT} or ${AttendanceStatus.ABSENT}` });
    return null;
  }

  if (remarks !== undefined && typeof remarks !== "string") {
    res.status(400).json({ message: "remarks must be a string" });
    return null;
  }

  if (reason !== undefined && typeof reason !== "string") {
    res.status(400).json({ message: "reason must be a string" });
    return null;
  }

  return { status, remarks, reason };
}

function handleError(error: unknown, res: Response) {
  if (
    error instanceof attendanceService.AttendanceNotFoundError ||
    error instanceof attendanceService.SessionNotFoundError
  ) {
    return res.status(404).json({ message: error.message });
  }

  if (error instanceof attendanceService.AttendanceOwnershipError) {
    return res.status(403).json({ message: error.message });
  }

  if (error instanceof attendanceService.DuplicateAttendanceError) {
    return res.status(409).json({ message: error.message });
  }

  if (
    error instanceof attendanceService.StudentSectionMismatchError ||
    error instanceof attendanceService.MissingReasonError ||
    (error instanceof Error && error.message === "At least one attendance record is required")
  ) {
    return res.status(400).json({ message: error instanceof Error ? error.message : "Bad Request" });
  }

  console.error(error);
  return res.status(500).json({ message: "Internal server error" });
}

// ---------------------------------------------------------------------------
// ADMIN Handlers
// ---------------------------------------------------------------------------

export async function getAttendanceForSession(req: Request, res: Response) {
  const sessionId = getValidatedId(req, res, "sessionId");
  if (!sessionId) return;

  try {
    const records = await attendanceService.getAttendanceForSession(sessionId);
    return res.status(200).json({ count: records.length, records });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getAttendanceById(req: Request, res: Response) {
  const id = getValidatedId(req, res);
  if (!id) return;

  try {
    const record = await attendanceService.getAttendanceById(id);
    return res.status(200).json({ record });
  } catch (error) {
    return handleError(error, res);
  }
}

// ---------------------------------------------------------------------------
// TEACHER Handlers
// ---------------------------------------------------------------------------

export async function markAttendance(req: Request, res: Response) {
  const input = getValidatedBulkInput(req, res);
  if (!input) return;

  const teacher = await resolveTeacher(req, res);
  if (!teacher) return;

  try {
    const result = await attendanceService.markAttendance(input, teacher.id);
    return res.status(201).json(result);
  } catch (error) {
    return handleError(error, res);
  }
}

export async function updateAttendance(req: Request, res: Response) {
  const id = getValidatedId(req, res);
  if (!id) return;

  const patch = getValidatedPatchInput(req, res);
  if (!patch) return;

  const teacher = await resolveTeacher(req, res);
  if (!teacher) return;

  try {
    const record = await attendanceService.updateAttendance(id, patch, teacher.id);
    return res.status(200).json({ record });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getMyAttendanceForSession(req: Request, res: Response) {
  const sessionId = getValidatedId(req, res, "sessionId");
  if (!sessionId) return;

  const teacher = await resolveTeacher(req, res);
  if (!teacher) return;

  try {
    // First, verify the teacher owns the session
    const { prisma } = await import("../prisma/prisma");
    const session = await prisma.classSession.findUnique({
      where: { id: sessionId },
      include: { assignment: { select: { teacherId: true } } },
    });

    if (!session) {
      return res.status(404).json({ message: "Class session not found" });
    }

    if (session.assignment.teacherId !== teacher.id) {
      return res.status(403).json({ message: "You are not authorized to view attendance for this session" });
    }

    const records = await attendanceService.getAttendanceForSession(sessionId);
    return res.status(200).json({ count: records.length, records });
  } catch (error) {
    return handleError(error, res);
  }
}

// ---------------------------------------------------------------------------
// STUDENT Handlers
// ---------------------------------------------------------------------------

export async function getMyAttendance(req: Request, res: Response) {
  const student = await resolveStudent(req, res);
  if (!student) return;

  try {
    const records = await attendanceService.getAttendanceForStudent(student.id);
    return res.status(200).json({ count: records.length, records });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getMyAttendanceSummary(req: Request, res: Response) {
  const student = await resolveStudent(req, res);
  if (!student) return;

  try {
    const summary = await attendanceService.getAttendanceSummaryForStudent(student.id);
    return res.status(200).json({ summary });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getMyAttendanceAudits(req: Request, res: Response) {
  const teacher = await resolveTeacher(req, res);
  if (!teacher) return;

  try {
    const audits = await attendanceService.getTeacherAttendanceAudits(teacher.id);
    return res.status(200).json({ audits });
  } catch (error) {
    return handleError(error, res);
  }
}
