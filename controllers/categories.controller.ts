import prisma from "../prisma/prismaClient.ts";
import { Request, Response } from "express";
import { AuthenticatedRequest } from "../middlewares/Auth.middleware.ts"

export const listCategories = async (req: Request,res: Response) => {
    try {
    const categories = await prisma.category.findMany();
    res.json(categories);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}

export const getCategory = async (req: Request,res: Response) => {
    try {
    const category = await prisma.category.findUnique({
      where: { id: parseInt(req.params.id as string) },
      include: { products: { include: { product: true } } },
    });
    if (!category) return res.status(404).json({ error: "Category not found" });
    res.json(category);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
}

export const createCategory = async (req: AuthenticatedRequest,res: Response) => {
    const { name } = req.body;

    if (!name) return res.status(400).json({ error: "Name is required" });

    if (typeof name !== "string" || name.length > 64) {
        return res.status(400).json({ error: "Name must be at most 64 characters" });
    }

    try {
        const category = await prisma.category.create({ data: { name } });
        res.status(201).json(category);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
}
}

export const updateCategory = async (req: AuthenticatedRequest,res: Response) => {
    const {name} = req.body;
    try{
        const category = await prisma.category.update({
            where: {id: parseInt(req.params.id as string)},
            data: {name}
        })
        res.json(category);
    }
    catch(err: any){
        res.status(500).json({error: err.message});
    }
}

export const deleteCategory = async (req: AuthenticatedRequest,res: Response) => {
    const id = parseInt(req.params.id as string);

    try{
        const category = await prisma.category.findUnique({where: { id }});

        if(!category) return res.status(404).json({error: "Category not found"});

        await prisma.category.delete({ where: {id: id}});

        res.status(204).send();
    } catch(err: any){
        res.status(500).json({error: err.message});
    }
}

export const addProductToCategory = async (req: Request,res: Response) => {
    const categoryId = parseInt(req.params.categoryId as string);
    const productId = parseInt(req.params.productId as string);
    try{
        const relation = await prisma.productCategory.create({
            data: {categoryId: categoryId, productId: productId},
        });
        res.status(201).json(relation);
    } catch(err : any){
        res.status(500).json({error: err.message});
    }
}

export const removeProductFromCategory = async (req: Request,res: Response) => {
    const categoryId = parseInt(req.params.categoryId as string);
    const productId = parseInt(req.params.productId as string);
    try{
        await prisma.productCategory.delete({
            where: {productId_categoryId: {productId: productId, categoryId: categoryId}},
        })
        res.status(204).send();
    } catch(err: any){
        res.status(500).json({error: err.message});
    }
}
