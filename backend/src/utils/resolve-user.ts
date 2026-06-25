import type { Request, Response } from "express";

import { prisma } from "../prisma/prisma";

/**
 * Resolves the Teacher profile for the authenticated user.
 * Writes a 401 or 404 response and returns null if resolution fails.
 */
export async function resolveTeacher(req: Request, res: Response) {
  if (!req.user) {
    res.status(401).json({ message: "Authentication is required" });
    return null;
  }

  const teacher = await prisma.teacher.findUnique({
    where: { userId: req.user.id },
    select: { id: true },
  });

  if (!teacher) {
    res.status(404).json({ message: "Teacher profile not found for this user" });
    return null;
  }

  return teacher;
}

/**
 * Resolves the Student profile for the authenticated user.
 * Writes a 401 or 404 response and returns null if resolution fails.
 */
export async function resolveStudent(req: Request, res: Response) {
  if (!req.user) {
    res.status(401).json({ message: "Authentication is required" });
    return null;
  }

  const student = await prisma.student.findUnique({
    where: { userId: req.user.id },
    select: { id: true },
  });

  if (!student) {
    res.status(404).json({ message: "Student profile not found for this user" });
    return null;
  }

  return student;
}
