import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware";
import { authorizeRoles } from "../middleware/role.middleware";
import * as attendanceController from "../controllers/attendance.controller";

const router = Router();

router.use(authenticate, authorizeRoles("STUDENT"));

router.get("/dashboard", (_req, res) => {
  res.status(200).json({ message: "Student route access granted" });
});

router.get("/attendance", attendanceController.getMyAttendance);
router.get("/attendance-summary", attendanceController.getMyAttendanceSummary);

export default router;
