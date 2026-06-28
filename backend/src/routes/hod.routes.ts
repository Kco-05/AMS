import { Router } from "express";

import * as hodDashboardController from "../controllers/hod-dashboard.controller";
import * as attendanceDefaulterController from "../controllers/attendance-defaulter.controller";
import * as attendanceAuditController from "../controllers/attendance-audit.controller";
import { authenticate } from "../middleware/auth.middleware";
import { authorizeHod } from "../middleware/role.middleware";

const router = Router();

router.use(authenticate, authorizeHod);

router.get("/dashboard", hodDashboardController.getDashboard);
router.get("/attendance-defaulters", attendanceDefaulterController.getAttendanceDefaulters);
router.get("/attendance-audits", attendanceAuditController.getHodAudits);

export default router;

