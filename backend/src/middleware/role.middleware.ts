import type { UserRole } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";

import { prisma } from "../prisma/prisma";

export function authorizeRoles(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication is required" });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: "You do not have permission to access this resource" });
    }

    return next();
  };
}

export async function authorizeHod(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication is required" });
  }

  if (req.user.role !== "TEACHER") {
    return res.status(403).json({ message: "HOD access requires a teacher account" });
  }

  const teacher = await prisma.teacher.findUnique({
    where: { userId: req.user.id },
    select: { isHod: true, isActive: true },
  });

  if (!teacher?.isActive || !teacher.isHod) {
    return res.status(403).json({ message: "HOD access is required" });
  }

  return next();
}
