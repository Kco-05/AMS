import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware";
import { authorizeRoles } from "../middleware/role.middleware";

const router = Router();

router.use(authenticate, authorizeRoles("PRINCIPAL"));

router.get("/dashboard", (_req, res) => {
  res.status(200).json({ message: "Principal route access granted" });
});

export default router;
