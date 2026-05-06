import prisma from "../prisma/prismaClient.ts";
import { AuthenticatedRequest } from "../middlewares/Auth.middleware.ts"
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { isValidEmail, isValidPassword, sanitizeString } from "../src/utils/validation.ts";

const JWT_SECRET = process.env.JWT_SECRET;
const IS_PROD = process.env.NODE_ENV === "production";

if(!JWT_SECRET) throw new Error("Missing JWT_SECRET in .env");

export const register = async(req: Request,res: Response) => {
    const email = sanitizeString(req.body.email);
    const {password} = req.body;

    if(!isValidEmail(email)) return res.status(400).json({error: "A valid email is required field"});
    if(!isValidPassword(password)) return res.status(400).json({error: "Invalid password entered"});

    try{
        const existing = await prisma.user.findUnique({where: {email}});
        if(existing) return res.status(409).json({error: "Email is already registered"});

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await prisma.user.create({
            data:{
            email,
            password: hashedPassword,
            role: "user"
            },
            select: {id: true, email: true, role: true},
        });

        res.status(201).json(user);
    }
    catch(err: any){
        res.status(500).json({ error: err.message });
    }
}
export const login = async(req: Request,res: Response) => {
    const email = sanitizeString(req.body.email);
    const {password} = req.body;

    if(!isValidEmail(email)) return res.status(400).json({error: "A valid email is required field"});
    if(!password) return res.status(400).json({error: "Password is required field"});

    try{
        const user = await prisma.user.findUnique({where: {email}});
        if(!user) return res.status(401).json({error: "Invalid email address"});

        const passwordMatch = await bcrypt.compare(password, user.password);
        if(!passwordMatch) return res.status(401).json({error: "Invalid password"});

        const token = jwt.sign(
            {userId: user.id, role: user.role},
            JWT_SECRET,
            {expiresIn: "7d"}
        );

        res
        .cookie("token", token, {
            httpOnly: true,
            secure: IS_PROD,
            sameSite: "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000,
        })
        .json({user:{id: user.id, email: user.email, role: user.role}});
    }
    catch(err:any){
        res.status(500).json({error: err.message})
    }
}
export const logout = (req: Request, res: Response) => {
    res
    .clearCookie("token",{ httpOnly: true, secure: IS_PROD, sameSite: "lax" })
    .json({message: "Logged out"});
};
