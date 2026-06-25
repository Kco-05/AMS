import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware";
import { authorizeHod } from "../middleware/role.middleware";

const router = Router();

router.use(authenticate, authorizeHod);

router.get("/dashboard", (_req, res) => {
  res.status(200).json({ message: "HOD route access granted" });
});

export default router;
