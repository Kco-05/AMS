import type { Request, Response } from "express";

import * as auditService from "../services/attendance-audit.service";
import * as hodDashboardService from "../services/hod-dashboard.service";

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
// Handlers
// ---------------------------------------------------------------------------

/**
 * GET /api/hod/attendance-audits
 *
 * Returns attendance audit records for the HOD's department.
 */
export async function getHodAudits(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication is required" });
  }

  try {
    const teacher = await hodDashboardService.resolveHodTeacher(req.user.id);
    const audits = await auditService.getAuditsForDepartment(teacher.departmentId);
    return res.status(200).json({ count: audits.length, audits });
  } catch (error) {
    return handleError(error, res);
  }
}

/**
 * GET /api/principal/attendance-audits
 *
 * Returns all attendance audit records across the institute.
 */
export async function getPrincipalAudits(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication is required" });
  }

  try {
    const audits = await auditService.getAllAudits();
    return res.status(200).json({ count: audits.length, audits });
  } catch (error) {
    return handleError(error, res);
  }
}
