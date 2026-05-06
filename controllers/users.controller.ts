import prisma from "../prisma/prismaClient.ts";
import { AuthenticatedRequest } from "../middlewares/Auth.middleware.ts"
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { isValidEmail, isValidPassword, parsePositiveInt, sanitizeString } from "../src/utils/validation.ts";

//might change later for /me so user doesnt need to fill in his id. Currently dont have time to implemetn this
export const getUser = async(req: AuthenticatedRequest, res: Response) =>{
    const id = req.params.id ? parsePositiveInt(req.params.id) : null;
    const email = req.query.email as string;
    const caller = req.user!;

    if(id){
        const user = await prisma.user.findUnique({
            where: {id: id},
            select: {id: true, email: true, role: true}
        });
        if(!user) return res.status(401).json({message: "User not found"});
        return res.status(201).json(user);
    }
    if(email){
        if (!isValidEmail(email)) return res.status(400).json({ error: "Invalid email address" });

        const user = await prisma.user.findUnique({
            where: {email},
            select: {id: true, email: true, role: true}
        });
        if(!user) return res.status(404).json({error: "User not found"});
        return res.status(200).json(user);
    }
    return res.status(400).json({error: "Id nor email provided"});
};
export const me = async(req: AuthenticatedRequest, res: Response) =>{
    const caller = req.user!;

    const user = await prisma.user.findUnique({
        where: {id: caller.userId},
        select: {id: true, email: true, role: true}
    });
    if(!user) return res.status(404).json({error: "User not found"});

    return res.status(200).json(user);
};
export const updateUser = async(req: AuthenticatedRequest, res: Response) =>{
    const id = parsePositiveInt(req.params.id);
    if (id === null) return res.status(400).json({ error: "Invalid user id" });

    const caller = req.user!;

    if(caller.role !== "admin" && caller.userId !== id) return res.status(403).json({error: "Acess denied"});

    const {email, password, role} = req.body;

    if(role !== undefined && caller.role !== "admin") return res.status(403).json({error: "Only admins can change roles"});

    try{
        const data: Record<string, any> = {};

        if(email !== undefined){
            const email = sanitizeString(req.body.email);
            if (!isValidEmail(email)) return res.status(400).json({ error: "A valid email address is required" });
            const existingEmail = await prisma.user.findUnique({where: {email}});
            if(existingEmail && existingEmail.id !== id) return res.status(409).json({error: "Email already in use by another user"});
            data.email = email;
        }
        if(password !== undefined) {
            if (!isValidPassword(req.body.password)) return res.status(400).json({ error: "Password must be at least 8 characters long" });

            data.password = await bcrypt.hash(password, 12);
        }
        if(role !== undefined) data.role = role;

        if(Object.keys(data).length === 0) return res.status(400).json({error: "No feilds to update"});

        const user = await prisma.user.update({
            where: {id: id},
            data,
            select: {id: true, email: true, role: true}
        });
        res.status(200).json(user);
    } catch(err: any){
        res.status(500).json({error: err.message});
    }
};
export const deleteUser = async(req: AuthenticatedRequest, res: Response) =>{
    const id = parsePositiveInt(req.params.id);
    if (id === null) return res.status(400).json({ error: "Invalid user id" });

    const caller = req.user!;

    if(caller.role !== "admin" && caller.userId !== id) return res.status(403).json({error: "Access denied"});

    try{
        await prisma.user.delete({where: {id: id}});

        if(caller.userId === id) res.clearCookie("token", {httpOnly: true, sameSite: "lax"});

        res.status(204).send();

    } catch(err: any){
        return res.status(500).json({err: err.message});
    }
};
