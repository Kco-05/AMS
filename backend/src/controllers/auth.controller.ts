import type { Request, Response } from "express";

import * as authService from "../services/auth.service";

export async function login(req: Request, res: Response) {
  const { email, password } = req.body as {
    email?: string;
    password?: string;
  };

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const result = await authService.login(email, password);

  if (!result) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  return res.status(200).json(result);
}

export async function me(req: Request, res: Response) {
  return res.status(200).json({ user: req.user });
}

export async function changePassword(req: Request, res: Response) {
  const { currentPassword, newPassword } = req.body as {
    currentPassword?: string;
    newPassword?: string;
  };

  if (!req.user) {
    return res.status(401).json({ message: "Authentication is required" });
  }

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: "Current password and new password are required" });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({ message: "New password must be at least 8 characters long" });
  }

  const passwordChanged = await authService.changePassword(req.user.id, currentPassword, newPassword);

  if (!passwordChanged) {
    return res.status(401).json({ message: "Current password is incorrect" });
  }

  return res.status(200).json({ message: "Password changed successfully" });
}
