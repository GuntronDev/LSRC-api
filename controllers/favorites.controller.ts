import prisma from "../prisma/prismaClient.ts";
import { Request, Response } from "express";
import { AuthenticatedRequest } from "../middlewares/Auth.middleware.ts"
import { parsePositiveInt } from "../src/utils/validation.ts";
import { logger } from "../src/utils/logger.ts";

export const listFavorites = async (req: AuthenticatedRequest,res: Response) => {
    try{
        const userId = req.user?.userId!;

        const favorites = await prisma.userFavorite.findMany({
            where: {userId},
            include: {product: {include: {variants: true}}}
        });
        res.status(200).json(favorites.map((f) => f.product));
    } catch(err: any){
        logger.error("listFavorites failed", { err: String(err) });
        res.status(500).json({error: "Internal server error"});
    }
}

export const getUserFavorite = async (req: AuthenticatedRequest,res: Response) => {
    const userId = parsePositiveInt(req.params.userId);
    if (userId === null) return res.status(400).json({ error: "Invalid userId" });

    try{
        const userId = parseInt(req.params.userId as string);

        const user = await prisma.user.findUnique({where: {id: userId}});
        if(!user) return res.status(404).json({error: "User not found"});

        const favorites = await prisma.userFavorite.findMany({
            where: {userId},
            include: {product: {include: {variants: true}}}
        });
        res.status(200).json(favorites.map((f) => f.product));
    } catch(err: any){
        logger.error("getUserFavorite failed", { err: String(err) });
        res.status(500).json({error: "Internal server error"});
    }
}

export const addFavorite = async (req: AuthenticatedRequest,res: Response) => {
    const userId = req.user?.userId!;

    const productId = parsePositiveInt(req.params.productId);
    if (productId === null) return res.status(400).json({ error: "Invalid productId" });

    try{
        const product = await prisma.product.findUnique({where: {id: productId}});
        if (!product) return res.status(404).json({error: "Product not found"})

        const favorite = await prisma.userFavorite.create({
            data: {userId, productId},
        });
res.status(201).json(favorite);
    } catch(err: any){
        logger.error("addFavorite failed", { err: String(err) });
        res.status(500).json({error: "Internal server error"})
    }
}

export const deleteFavorite = async (req: AuthenticatedRequest,res: Response) => {
    const userId = req.user?.userId!;

    const productId = parsePositiveInt(req.params.productId);
    if (productId === null) return res.status(400).json({ error: "Invalid productId" });
    try{
        
        const product = await prisma.product.findUnique({where: {id: productId}});
        if (!product) return res.status(404).json({error: "Product not found"})

        await prisma.userFavorite.delete({
            where:{userId_productId: {userId, productId}}
        });
        res.status(204).send();
    } catch(err: any){
        logger.error("deleteFavorite failed", { err: String(err) });
        res.status(500).json({error: "Internal server error"});
    }
}
