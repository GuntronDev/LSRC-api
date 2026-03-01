import prisma from "../prisma/prismaClient.ts"
import { Request, Response } from "express";

// PRODUCTS
export const listProducts = async (req: Request,res: Response) => {
    try{
        const{categoryId} = req.query;
        const products = await prisma.product.findMany({
            where: categoryId ? {categories: {some: {categoryId: parseInt(categoryId as string)}}} : {},
            include: {variants: true, categories: {include: {category: true}}},
        });
        res.json(products);
    }catch (err: any){
        res.status(500).json({error: err.message});
    }
}

export const createProduct = async (req: Request,res: Response) => {
    const {name, description, basePrice} = req.body;
    if(!name || basePrice == undefined){
        return res.status(400).json({error: "Name and basePrice are required"});
    }
    try{
        const product = await prisma.product.create({
            data: {name, description, basePrice},
        });
        res.status(201).json({product});
    } catch(err: any){
        res.status(500).json({error: err.message});
    }
}

export const updateProduct = async (req: Request,res: Response) => {
    //TODO: IMPLEMENT
}

export const deleteProduct = async (req: Request,res: Response) => {
    //TODO: IMPLEMENT
}

export const getProduct = async (req: Request,res: Response) => {
    //TODO: IMPLEMENT
}

//VARIANTS
export const listVariants = async (req: Request,res: Response) => {
    //TODO: IMPLEMENT
}

export const createVariant = async (req: Request,res: Response) => {
    //TODO: IMPLEMENT
}

export const updateVariant = async (req: Request,res: Response) => {
    //TODO: IMPLEMENT
}

export const deleteVariant = async (req: Request,res: Response) => {
    //TODO: IMPLEMENT
}