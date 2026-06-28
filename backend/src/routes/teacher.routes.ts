import { Router } from "express";

import * as teachingAssignmentController from "../controllers/teaching-assignment.controller";
import * as classSessionController from "../controllers/class-session.controller";
import * as attendanceController from "../controllers/attendance.controller";
import { authenticate } from "../middleware/auth.middleware";
import { authorizeRoles } from "../middleware/role.middleware";

const router = Router();

router.use(authenticate, authorizeRoles("TEACHER"));

router.get("/dashboard", (_req, res) => {
  res.status(200).json({ message: "Teacher route access granted" });
});

router.get("/teaching-assignments", teachingAssignmentController.getMyTeachingAssignments);
router.get("/teaching-assignments/:id", teachingAssignmentController.getMyTeachingAssignmentById);

router.post("/class-sessions", classSessionController.createClassSession);
router.get("/class-sessions", classSessionController.getMyClassSessions);
router.get("/class-sessions/:id", classSessionController.getMyClassSessionById);

router.post("/attendance", attendanceController.markAttendance);
router.patch("/attendance/:id", attendanceController.updateAttendance);
router.get("/attendance/session/:sessionId", attendanceController.getMyAttendanceForSession);
router.get("/attendance-audits", attendanceController.getMyAttendanceAudits);

export default router;
