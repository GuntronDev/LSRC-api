import prisma from "../prisma/prismaClient.ts";
import { AuthenticatedRequest } from "../middlewares/Auth.middleware.ts"
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET;
const IS_PROD = process.env.NODE_ENV === "production";

if(!JWT_SECRET) throw new Error("Missing JWT_SECRET in .env");

export const register = async(req: Request,res: Response) => {
    const {email, password} = req.body;

    if(!email) return res.status(400).json({error: "Email is required field"});
    if(!password) return res.status(400).json({error: "Password is required field"});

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
    const {email, password} = req.body;

    if(!email) return res.status(400).json({error: "Email is required field"});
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
//No need for this, delete when updateUser is implemeted
export const escalatePrivileges = async(req: AuthenticatedRequest,res: Response) => {
    //user query so that "@" doesnt break the req
    const email = req.query.email as string;    
    const caller = req.user;

    if(!caller || caller.role !== "admin") return res.status(403).json({error: "Forbidden: admins only"});
    if(!email) return res.status(403).json({message: "email is a required field"});
    try{
        const target = await prisma.user.findUnique({where: {email}})
        if(!target) return res.status(404).json({message: "User not found", email});
        if(target.role === "admin") return res.status(409).json({message: "User already is admin"});

        const updated = await prisma.user.update({
            where: {email},
            data: {role: "admin"},
            select: {id: true, email: true, role: true}
        });
        res.json({message: "User successfully escalated to admin", user: updated});
    }
    catch(err: any){
        res.status(500).json({error: err.message});
    }
}
export const logout = (req: Request, res: Response) => {
    res
    .clearCookie("token",{ httpOnly: true, secure: IS_PROD, sameSite: "lax" })
    .json({message: "Logged out"});
};
