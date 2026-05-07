import prisma from "../prisma/prismaClient.ts";
import { AuthenticatedRequest } from "../middlewares/Auth.middleware.ts";
import { Response } from "express";
import bcrypt from "bcryptjs";
import { logger } from "../src/utils/logger.ts";
import { isValidEmail, isValidPassword, parsePositiveInt, sanitizeString } from "../src/utils/validation.ts";

export const getUser = async (req: AuthenticatedRequest, res: Response) => {
    const id = req.params.id ? parsePositiveInt(req.params.id) : null;
    const email = req.query.email as string | undefined;

    if (id !== null && id !== undefined) {
        try {
            const user = await prisma.user.findUnique({
                where: { id },
                select: { id: true, email: true, role: true },
            });
            if (!user) return res.status(404).json({ error: "User not found" });
            return res.status(200).json(user);
        } catch (err) {
            logger.error("getUser by id failed", { err: String(err) });
            return res.status(500).json({ error: "Internal server error" });
        }
    }

    if (email) {
        if (!isValidEmail(email))
            return res.status(400).json({ error: "Invalid email address" });
        try {
            const user = await prisma.user.findUnique({
                where: { email },
                select: { id: true, email: true, role: true },
            });
            if (!user) return res.status(404).json({ error: "User not found" });
            return res.status(200).json(user);
        } catch (err) {
            logger.error("getUser by email failed", { err: String(err) });
            return res.status(500).json({ error: "Internal server error" });
        }
    }

    return res.status(400).json({ error: "Provide either id or email query parameter" });
};

export const me = async (req: AuthenticatedRequest, res: Response) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user!.userId },
            select: { id: true, email: true, role: true },
        });
        if (!user) return res.status(404).json({ error: "User not found" });
        return res.status(200).json(user);
    } catch (err) {
        logger.error("me failed", { err: String(err) });
        return res.status(500).json({ error: "Internal server error" });
    }
};

export const updateUser = async (req: AuthenticatedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    if (id === null) return res.status(400).json({ error: "Invalid user id" });

    const caller = req.user!;
    if (caller.role !== "admin" && caller.userId !== id)
        return res.status(403).json({ error: "Access denied" });

    const { role } = req.body;
    if (role !== undefined && caller.role !== "admin")
        return res.status(403).json({ error: "Only admins can change roles" });

    try {
        const data: Record<string, unknown> = {};

        if (req.body.email !== undefined) {
            const email = sanitizeString(req.body.email);
            if (!isValidEmail(email))
                return res.status(400).json({ error: "A valid email address is required" });
            const existingEmail = await prisma.user.findUnique({ where: { email } });
            if (existingEmail && existingEmail.id !== id)
                return res.status(409).json({ error: "Email already in use by another user" });
            data.email = email;
        }
        if (req.body.password !== undefined) {
            if (!isValidPassword(req.body.password))
                return res.status(400).json({ error: "Password must be at least 8 characters long" });
            data.password = await bcrypt.hash(req.body.password, 12);
        }
        if (role !== undefined) data.role = role;

        if (Object.keys(data).length === 0)
            return res.status(400).json({ error: "No fields to update" });

        const user = await prisma.user.update({
            where: { id },
            data,
            select: { id: true, email: true, role: true },
        });
        logger.info("User updated", { targetUserId: id, by: caller.userId });
        res.status(200).json(user);
    } catch (err) {
        logger.error("updateUser failed", { err: String(err) });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const deleteUser = async (req: AuthenticatedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    if (id === null) return res.status(400).json({ error: "Invalid user id" });

    const caller = req.user!;
    if (caller.role !== "admin" && caller.userId !== id)
        return res.status(403).json({ error: "Access denied" });

    try {
        await prisma.user.delete({ where: { id } });

        if (caller.userId === id) {
            res.clearCookie("token", { httpOnly: true, sameSite: "lax" });
        }

        logger.info("User deleted", { targetUserId: id, by: caller.userId });
        res.status(204).send();
    } catch (err) {
        logger.error("deleteUser failed", { err: String(err) });
        res.status(500).json({ error: "Internal server error" });
    }
};
