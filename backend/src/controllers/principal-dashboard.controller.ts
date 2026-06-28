import type { Request, Response } from "express";

import * as principalDashboardService from "../services/principal-dashboard.service";

// ---------------------------------------------------------------------------
// Error Handler
// ---------------------------------------------------------------------------

function handleError(error: unknown, res: Response) {
  console.error(error);
  return res.status(500).json({ message: "Internal server error" });
}

// ---------------------------------------------------------------------------
// Principal Handlers
// ---------------------------------------------------------------------------

/**
 * GET /api/principal/dashboard
 *
 * Returns institute-wide statistics and attendance summary for the Principal.
 */
export async function getDashboard(req: Request, res: Response) {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication is required" });
  }

  try {
    const dashboard = await principalDashboardService.getPrincipalDashboard();
    return res.status(200).json(dashboard);
  } catch (error) {
    return handleError(error, res);
  }
}
