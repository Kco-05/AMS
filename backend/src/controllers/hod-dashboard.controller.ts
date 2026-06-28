import type { Request, Response } from "express";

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
// HOD Handlers
// ---------------------------------------------------------------------------

/**
 * GET /api/hod/dashboard
 *
 * Returns department-scoped statistics and attendance summary for the HOD.
 * departmentId is resolved server-side from the authenticated user's teacher
 * profile — it is never accepted from the client.
 */
export async function getDashboard(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication is required" });
  }

  try {
    const teacher = await hodDashboardService.resolveHodTeacher(req.user.id);
    const dashboard = await hodDashboardService.getHodDashboard(
      teacher.department,
      teacher.departmentId,
    );
    return res.status(200).json(dashboard);
  } catch (error) {
    return handleError(error, res);
  }
}

