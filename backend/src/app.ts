import cors from "cors";
import express from "express";

import adminRoutes from "./routes/admin.routes";
import authRoutes from "./routes/auth.routes";
import hodRoutes from "./routes/hod.routes";
import principalRoutes from "./routes/principal.routes";
import studentRoutes from "./routes/student.routes";
import teacherRoutes from "./routes/teacher.routes";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/teacher", teacherRoutes);
app.use("/api/hod", hodRoutes);
app.use("/api/principal", principalRoutes);
app.use("/api/student", studentRoutes);

export default app;
