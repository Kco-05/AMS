import type { Request, Response } from "express";

import * as defaulterService from "../services/attendance-defaulter.service";
import * as hodDashboardService from "../services/hod-dashboard.service";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Parses and validates the optional `threshold` query parameter.
 * Returns the parsed numeric threshold, or writes a 400 response and returns null.
 */
function parseThreshold(req: Request, res: Response): number | null {
  const raw = req.query["threshold"];

  // Not supplied — use default
  if (raw === undefined) {
    return defaulterService.DEFAULT_THRESHOLD;
  }

  const value = Number(raw);

  if (!Number.isFinite(value) || value < 0 || value > 100) {
    res.status(400).json({
      message: "threshold must be a number between 0 and 100",
    });
    return null;
  }

  return value;
}

// ---------------------------------------------------------------------------
// Error Handler
// ---------------------------------------------------------------------------

function handleError(error: unknown, res: Response) {
  if (error instanceof hodDashboardService.TeacherProfileNotFoundError) {
    return res.status(404).json({ message: error.message });
  }

  if (error instanceof hodDashboardService.NotHodError) {
    return res.status(403).json({ message: error.message });
  }

  console.error(error);
  return res.status(500).json({ message: "Internal server error" });
}

// ---------------------------------------------------------------------------
// HOD Handlers
// ---------------------------------------------------------------------------

/**
 * GET /api/hod/attendance-defaulters[?threshold=<number>]
 *
 * Returns all (student, subject) pairs in the HOD's department whose
 * attendance percentage is below the threshold (default 75).
 * departmentId is always resolved server-side — never from the client.
 */
export async function getAttendanceDefaulters(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication is required" });
  }

  const threshold = parseThreshold(req, res);
  if (threshold === null) return;

  try {
    const teacher = await hodDashboardService.resolveHodTeacher(req.user.id);
    const result = await defaulterService.getAttendanceDefaulters(
      teacher.departmentId,
      threshold,
    );
    return res.status(200).json(result);
  } catch (error) {
    return handleError(error, res);
  }
}

