import prisma from "../prisma/prismaClient.ts";
import { AuthenticatedRequest } from "../middlewares/Auth.middleware.ts";
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { logger } from "../src/utils/logger.ts";
import { isValidEmail, isValidPassword, sanitizeString } from "../src/utils/validation.ts";

const JWT_SECRET = process.env.JWT_SECRET;
const IS_PROD = process.env.NODE_ENV === "production";

if (!JWT_SECRET) throw new Error("Missing JWT_SECRET in .env");

export const register = async (req: Request, res: Response) => {
    const email = sanitizeString(req.body.email);
    const { password } = req.body;

    if (!isValidEmail(email))
        return res.status(400).json({ error: "A valid email address is required" });
    if (!isValidPassword(password))
        return res.status(400).json({ error: "Password must be at least 8 characters long" });

    try {
        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) return res.status(409).json({ error: "Email is already registered" });

        const hashedPassword = await bcrypt.hash(password, 12);
        const user = await prisma.user.create({
            data: { email, password: hashedPassword, role: "user" },
            select: { id: true, email: true, role: true },
        });

        logger.info("User registered", { userId: user.id });
        res.status(201).json(user);
    } catch (err) {
        logger.error("register failed", { err: String(err) });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const login = async (req: Request, res: Response) => {
    const email = sanitizeString(req.body.email);
    const { password } = req.body;

    if (!isValidEmail(email))
        return res.status(400).json({ error: "A valid email address is required" });
    if (!password)
        return res.status(400).json({ error: "Password is required" });

    try {
        const user = await prisma.user.findUnique({ where: { email } });
        // Unified error message prevents user-enumeration attacks
        if (!user) return res.status(401).json({ error: "Invalid credentials" });

        const passwordMatch = await bcrypt.compare(password, user.password);
        if (!passwordMatch) return res.status(401).json({ error: "Invalid credentials" });

        const token = jwt.sign(
            { userId: user.id, role: user.role },
            JWT_SECRET,
            { expiresIn: "7d" }
        );

        logger.info("User logged in", { userId: user.id });

        res
            .cookie("token", token, {
                httpOnly: true,
                secure: IS_PROD,
                sameSite: "lax",
                maxAge: 7 * 24 * 60 * 60 * 1000,
            })
            .json({ user: { id: user.id, email: user.email, role: user.role } });
    } catch (err) {
        logger.error("login failed", { err: String(err) });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const logout = (req: Request, res: Response) => {
    res
        .clearCookie("token", { httpOnly: true, secure: IS_PROD, sameSite: "lax" })
        .json({ message: "Logged out" });
};
