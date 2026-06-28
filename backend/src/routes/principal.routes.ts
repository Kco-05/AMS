import { Router } from "express";

import * as principalDashboardController from "../controllers/principal-dashboard.controller";
import * as attendanceAuditController from "../controllers/attendance-audit.controller";
import { authenticate } from "../middleware/auth.middleware";
import { authorizeRoles } from "../middleware/role.middleware";

const router = Router();

router.use(authenticate, authorizeRoles("PRINCIPAL"));

router.get("/dashboard", principalDashboardController.getDashboard);
router.get("/attendance-audits", attendanceAuditController.getPrincipalAudits);

export default router;


