import prisma from "../prisma/prismaClient.ts"
import { Request, Response } from "express";
import { AuthenticatedRequest } from "../middlewares/Auth.middleware.ts"
import { error } from "node:console";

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

export const getProduct = async (req: Request,res: Response) => {
    try{
        const product = await prisma.product.findUnique({
            where: {id: parseInt(req.params.id as string)},
            include:{
                variants: true,
                categories: {include: {category: true}},
            },
        });
        if(!product) return res.status(404).json({error: "Product not found"});
        res.json(product);
    } catch(err: any){
        res.status(500).json({error: err.message});
    }
}

export const updateProduct = async (req: AuthenticatedRequest,res: Response) => {
    const{name, description, basePrice} = req.body;

    const data: Record<string, any> = {};

    if(name !== undefined){
        const existingProduct = await prisma.product.findUnique({where: {name}});
        if(existingProduct && existingProduct.id !== parseInt(req.params.id as string)) return res.status(409).json({error: "Product name already in use"});
        data.name = name;
    }
    if(description !== undefined) data.description = description;
    if (basePrice !== undefined){
        if(isNaN(parseFloat(basePrice as string)) || parseFloat(basePrice as string) <= 0) return res.status(400).json({error: "Invalid basePrice"})
        data.basePrice = basePrice;
    }

    if(Object.keys(data).length === 0) return res.status(400).json({error: "No fields to update"});

    try{
        const product = await prisma.product.update({
            where: {id: parseInt(req.params.id as string)},
            data,
            select: {id: true, name: true, description: true, basePrice: true},
        });
        res.status(200).json(product);
    }catch(err: any){
        res.status(500).json({error: err.message});
    }
}

export const deleteProduct = async (req: AuthenticatedRequest,res: Response) => {
    try{
        await prisma.product.delete({
            where: {id: parseInt(req.params.id as string)},
        });
        res.status(204).send();
    } catch(err: any){
        res.status(500).json({error: err.message});
    }
}
//VARIANTS
export const listVariants = async (req: Request,res: Response) => {
    const productId = parseInt(req.params.productId as string);
    try{
        const product = await prisma.product.findUnique({where: {id: productId}});

        if(!product) return res.status(404).json({error: "Product not found"});

        const variants = await prisma.productVariant.findMany({where: { productId: productId}});

        res.status(200).json(variants);
    } catch(err: any){
        res.status(500).json({error: err.message})
    }
}

export const createVariant = async (req: AuthenticatedRequest,res: Response) => {
    const productId = parseInt(req.params.productId as string);
    const {name, price} = req.body;

    if(name == undefined || price == undefined) return res.status(400).json({error: "Name and price are required"});

    const existingVarinant = await prisma.productVariant.findUnique({where: {name}});
        if(existingVarinant && existingVarinant.id !== parseInt(req.params.id as string)) return res.status(409).json({error: "Variant name already in use"});

    try{    
        const product = await prisma.product.findUnique({where: {id: productId}});
        if(!product) return res.status(404).json({error: "Product not found"});

        const variant = await prisma.productVariant.create({
            data: {name, price, productId},
        });
        res.status(201).json(variant);

    } catch(err: any){
        res.status(500).json({error: err.message});
    }
}

export const updateVariant = async (req: AuthenticatedRequest,res: Response) => {
    const productId = parseInt(req.params.productId as string);
    const id = parseInt(req.params.id as string);
    const{name, price} = req.body;

    const data: Record<string, any> = {};

    if(name !== undefined){
        const existingVarinant = await prisma.productVariant.findUnique({where: {name}});
        if(existingVarinant && existingVarinant.id !== parseInt(req.params.id as string)) return res.status(409).json({error: "Variant name already in use"});
        data.name = name;
    }
    if (price !== undefined){
        if(isNaN(parseFloat(price as string)) || parseFloat(price as string) <= 0) return res.status(400).json({error: "Invalid price"})
        data.price = price;
    }

    if(Object.keys(data).length === 0) return res.status(400).json({error: "No fields to update"});

    try{
        const variant = await prisma.productVariant.update({
            where: {id},
            data,
            select: {id: true, name: true, price: true},
        });
        res.status(200).json(variant);
    }catch(err: any){
        res.status(500).json({error: err.message});
    }
}

export const deleteVariant = async (req: AuthenticatedRequest,res: Response) => {
    const productId = parseInt(req.params.productId as string);

    const id = parseInt(req.params.id as string);
    try{
        const existing = await prisma.productVariant.findUnique({where: {id}});
        if(!existing) return res.status(404).json({error: "Variant not found"});
        if(existing.productId !== productId) return res.status(404).json({error: "Variant not ofund for this product"});

        await prisma.productVariant.delete({where: {id}});
        res.status(204).send();

    } catch(err: any){
        res.status(500).json({error: err.message});
    }
}