import prisma from "../prisma/prismaClient.ts";
import { AuthenticatedRequest } from "../middlewares/Auth.middleware.ts"
import { Request, Response } from "express";
import { error } from "node:console";

//might change later for /me so user doesnt need to fill in his id. Currently dont have time to implemetn this
export const getUser = async(req: AuthenticatedRequest, res: Response) =>{
    const {id} = req.params;
    const email = req.query.email as string;
    const caller = req.user!;

    if(id){
        const user = await prisma.user.findUnique({
            where: {id: parseInt(id as string)},
            select: {id: true, email: true, role: true}
        });
        if(!user) return res.status(401).json({message: "User not found"});
        return res.status(201).json(user);
    }
    if(email){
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
export const updateUser = async(req: Request, res: Request) =>{
    //TODO: IMPLEMENT
};
export const deleteUser = async(req: Request, res: Request) =>{
    //TODO: IMPLEMENT
};
