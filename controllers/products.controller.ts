import prisma from "../prisma/prismaClient.ts";
import { Request, Response } from "express";
import { AuthenticatedRequest } from "../middlewares/Auth.middleware.ts";
import { logger } from "../src/utils/logger.ts";
import { sanitizeString, parsePositiveInt, parsePositiveDecimal } from "../src/utils/validation.ts";

// ─── Products ────────────────────────────────────────────────────────────────

export const listProducts = async (req: Request, res: Response) => {
    try {
        const products = await prisma.product.findMany();
        res.json(products);
    } catch (err) {
        logger.error("listProducts failed", { err: String(err) });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const createProduct = async (req: Request, res: Response) => {
    const name = sanitizeString(req.body.name);
    const description = req.body.description !== undefined
        ? sanitizeString(req.body.description)
        : undefined;
    const basePrice = parsePositiveDecimal(req.body.basePrice);

    if (!name) return res.status(400).json({ error: "Name is required" });
    if (basePrice === null) return res.status(400).json({ error: "basePrice must be a positive number" });

    try {
        const product = await prisma.product.create({
            data: { name, description, basePrice },
        });
        logger.info("Product created", { productId: product.id });
        res.status(201).json(product);
    } catch (err) {
        logger.error("createProduct failed", { err: String(err) });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getProduct = async (req: Request, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    if (id === null) return res.status(400).json({ error: "Invalid product id" });

    try {
        const product = await prisma.product.findUnique({
            where: { id },
            include: {
                variants: true,
                categories: { include: { category: true } },
            },
        });
        if (!product) return res.status(404).json({ error: "Product not found" });
        res.json(product);
    } catch (err) {
        logger.error("getProduct failed", { err: String(err) });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const updateProduct = async (req: AuthenticatedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    if (id === null) return res.status(400).json({ error: "Invalid product id" });

    const data: Record<string, unknown> = {};

    if (req.body.name !== undefined) {
        const name = sanitizeString(req.body.name);
        if (!name) return res.status(400).json({ error: "Name cannot be empty" });
        const existing = await prisma.product.findUnique({ where: { name } });
        if (existing && existing.id !== id)
            return res.status(409).json({ error: "Product name already in use" });
        data.name = name;
    }
    if (req.body.description !== undefined)
        data.description = sanitizeString(req.body.description);
    if (req.body.basePrice !== undefined) {
        const basePrice = parsePositiveDecimal(req.body.basePrice);
        if (basePrice === null)
            return res.status(400).json({ error: "basePrice must be a positive number" });
        data.basePrice = basePrice;
    }

    if (Object.keys(data).length === 0)
        return res.status(400).json({ error: "No fields to update" });

    try {
        const product = await prisma.product.update({
            where: { id },
            data,
            select: { id: true, name: true, description: true, basePrice: true },
        });
        logger.info("Product updated", { productId: id });
        res.status(200).json(product);
    } catch (err) {
        logger.error("updateProduct failed", { err: String(err) });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const deleteProduct = async (req: AuthenticatedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    if (id === null) return res.status(400).json({ error: "Invalid product id" });

    try {
        await prisma.product.delete({ where: { id } });
        logger.info("Product deleted", { productId: id });
        res.status(204).send();
    } catch (err) {
        logger.error("deleteProduct failed", { err: String(err) });
        res.status(500).json({ error: "Internal server error" });
    }
};

// ─── Variants ─────────────────────────────────────────────────────────────────

export const listVariants = async (req: Request, res: Response) => {
    const productId = parsePositiveInt(req.params.productId);
    if (productId === null) return res.status(400).json({ error: "Invalid productId" });

    try {
        const product = await prisma.product.findUnique({ where: { id: productId } });
        if (!product) return res.status(404).json({ error: "Product not found" });

        const variants = await prisma.productVariant.findMany({ where: { productId } });
        res.status(200).json(variants);
    } catch (err) {
        logger.error("listVariants failed", { err: String(err) });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const createVariant = async (req: AuthenticatedRequest, res: Response) => {
    const productId = parsePositiveInt(req.params.productId);
    if (productId === null) return res.status(400).json({ error: "Invalid productId" });

    const name = sanitizeString(req.body.name);
    const price = parsePositiveDecimal(req.body.price);

    if (!name) return res.status(400).json({ error: "Name is required" });
    if (price === null) return res.status(400).json({ error: "price must be a positive number" });

    try {
        const product = await prisma.product.findUnique({ where: { id: productId } });
        if (!product) return res.status(404).json({ error: "Product not found" });

        const existingVariant = await prisma.productVariant.findUnique({ where: { name } });
        if (existingVariant)
            return res.status(409).json({ error: "Variant name already in use" });

        const variant = await prisma.productVariant.create({
            data: { name, price, productId },
        });
        logger.info("Variant created", { variantId: variant.id, productId });
        res.status(201).json(variant);
    } catch (err) {
        logger.error("createVariant failed", { err: String(err) });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const updateVariant = async (req: AuthenticatedRequest, res: Response) => {
    const id = parsePositiveInt(req.params.id);
    if (id === null) return res.status(400).json({ error: "Invalid variant id" });

    const data: Record<string, unknown> = {};

    if (req.body.name !== undefined) {
        const name = sanitizeString(req.body.name);
        if (!name) return res.status(400).json({ error: "Name cannot be empty" });
        const existing = await prisma.productVariant.findUnique({ where: { name } });
        if (existing && existing.id !== id)
            return res.status(409).json({ error: "Variant name already in use" });
        data.name = name;
    }
    if (req.body.price !== undefined) {
        const price = parsePositiveDecimal(req.body.price);
        if (price === null)
            return res.status(400).json({ error: "price must be a positive number" });
        data.price = price;
    }

    if (Object.keys(data).length === 0)
        return res.status(400).json({ error: "No fields to update" });

    try {
        const variant = await prisma.productVariant.update({
            where: { id },
            data,
            select: { id: true, name: true, price: true },
        });
        logger.info("Variant updated", { variantId: id });
        res.status(200).json(variant);
    } catch (err) {
        logger.error("updateVariant failed", { err: String(err) });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const deleteVariant = async (req: AuthenticatedRequest, res: Response) => {
    const productId = parsePositiveInt(req.params.productId);
    const id = parsePositiveInt(req.params.id);

    if (productId === null) return res.status(400).json({ error: "Invalid productId" });
    if (id === null) return res.status(400).json({ error: "Invalid variant id" });

    try {
        const existing = await prisma.productVariant.findUnique({ where: { id } });
        if (!existing) return res.status(404).json({ error: "Variant not found" });
        if (existing.productId !== productId)
            return res.status(404).json({ error: "Variant not found for this product" });

        await prisma.productVariant.delete({ where: { id } });
        logger.info("Variant deleted", { variantId: id, productId });
        res.status(204).send();
    } catch (err) {
        logger.error("deleteVariant failed", { err: String(err) });
        res.status(500).json({ error: "Internal server error" });
    }
};
