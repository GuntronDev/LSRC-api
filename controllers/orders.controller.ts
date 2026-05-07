import prisma from "../prisma/prismaClient.ts";
import { Request, Response } from "express";
import { AuthenticatedRequest } from "../middlewares/Auth.middleware.ts"
import { parsePositiveInt } from "../src/utils/validation.ts";
import { logger } from "../src/utils/logger.ts";

export const getAllOrders = async (req: AuthenticatedRequest,res: Response) => {
    try{
        const orders = await prisma.order.findMany({
            include: {user: {select: {id:true, email: true}}, items: true},
            orderBy: {createdAt: "asc"},
        });
        res.status(200).json(orders)
    }catch(err: any){
        logger.error("getAllOrders failed", { err: String(err) });
        res.status(500).json({error: "Internal server error"});
    }
}

export const listUserOrders = async (req: AuthenticatedRequest,res: Response) => {
    try{
        const userId = req.user?.userId!;

        const orders = await prisma.order.findMany({
            where: {userId},
            include: {items: {include: {productVariant: true}}},
            orderBy: {createdAt: "asc"}
        });
        res.status(200).json(orders);
    }catch(err:any){
        logger.error("listUserOrders failed", { err: String(err) });
        res.status(500).json({error: "Internal server error"});
    }
}

export const createOrder = async (req: AuthenticatedRequest,res: Response) => {
    try{
        const userId = req.user?.userId!;

        const order = await prisma.order.create({data: {userId, status: "pending"}});
        logger.info("Order created", { orderId: order.id, userId });
        res.status(201).json(order);
    }catch(err: any){
        logger.error("createOrder failed", { err: String(err) });
        res.status(500).json({error: "Internal server error"});
    }
}

export const getOrder = async (req: AuthenticatedRequest,res: Response) => {
    const orderId = parsePositiveInt(req.params.id);
    if (orderId === null) return res.status(400).json({ error: "Invalid order id" });

    try{
        const order = await prisma.order.findUnique({
            where: {id: orderId},
            include:{
                user: {select: {id: true, email: true}},
                items:{
                    include:{
                        productVariant:{include: {product: true}},
                    }
                }
            }
        });
        if(!order) return res.status(404).json({error: "Order not found"});
        res.status(200).json(order);
    }catch(err: any){
        logger.error("getOrder failed", { err: String(err) });
        res.status(500).json({error: "Internal server error"});
    }
}

export const updateOrderStatus = async (req: AuthenticatedRequest,res: Response) => {
    const orderId = parsePositiveInt(req.params.id);
    if (orderId === null) return res.status(400).json({ error: "Invalid order id" });

    const {status} = req.body;

    const validStatuses =["pending", "paid", "shipped"];

    if(!status || !validStatuses.includes(status)) return res.status(400).json({error: "Not valid status"});

    try{
        const order = await prisma.order.update({
            where: {id: orderId},
            data: {status},
        });
        logger.info("Order status updated", { orderId, status });
        res.status(200).json(order);
    }catch(err: any){
        logger.error("updateOrderStatus failed", { err: String(err) });
        return res.status(500).json({error: "Internal server error"});
    }
}

export const deleteOrder = async (req: AuthenticatedRequest,res: Response) => {
    const orderId = parsePositiveInt(req.params.id);
    if (orderId === null) return res.status(400).json({ error: "Invalid order id" });

    try{
        const order = await prisma.order.findUnique({where: {id: orderId}});
        if(!order) return res.status(404).json({error: "Order not found"});

        await prisma.order.delete({ where: {id: orderId}});

        logger.info("Order deleted", { orderId });
        res.status(204).send();
    }catch(err: any){
        logger.error("deleteOrder failed", { err: String(err) });
        return res.status(500).json({error: "Internal server error"});
    }
}

// ORDER ITEMS
export const listOrderItems = async (req: AuthenticatedRequest,res: Response) => {
    const orderId = parsePositiveInt(req.params.orderId);
    if (orderId === null) return res.status(400).json({ error: "Invalid orderId" });

    try{
        const order = await prisma.order.findUnique({
            where: {id: orderId},
            include: {items: {include: {productVariant: {include: {product: true}}}}},
        });
        if(!order) return res.status(404).json({error: "Order not found"});
        res.status(200).json(order.items);
    }catch(err: any){
        logger.error("listOrderItems failed", { err: String(err) });
        res.status(500).json({error: "Internal server error"});
    }
}
export const addOrderItem = async(req: AuthenticatedRequest, res: Response) => {
    const orderId = parsePositiveInt(req.params.orderId);
    if (orderId === null) return res.status(400).json({ error: "Invalid orderId" });

    const productVariantId = parsePositiveInt(req.body.productVariantId);
    const quantity = parsePositiveInt(req.body.quantity);

    if(!productVariantId) return res.status(400).json({error: "Product variant id is required field"});
    if(!quantity || quantity < 1) return res.status(400).json({error: "Quantity is required field"});

    try{
        const order = await prisma.order.findUnique({where: {id: orderId}});
        if(!order) return res.status(404).json({error: "Order not found"});
        if(order.status !== "pending") return res.status(409).json({error: "Can only add items to order in status pending"});
        const item = await prisma.orderItem.create({
            data: {orderId, productVariantId, quantity},
            include: {productVariant: {include: {product:true}}},
        });

        logger.info("Order item added", { orderId, itemId: item.id });
        res.status(201).json(item);
    }catch(err: any){
        logger.error("addOrderItem failed", { err: String(err) });
        res.status(500).json({error: "Internal server error"});
    }
}

export const getOrderItem = async (req: AuthenticatedRequest,res: Response) => {
    const itemId = parsePositiveInt(req.params.id);
    if (itemId === null) return res.status(400).json({ error: "Invalid item id" });

    try{
        const item = await prisma.orderItem.findUnique({
            where: {id: itemId},
            include: {productVariant: {include: {product: true}}}
        });
        if(!item) return res.status(404).json({error: "Order item not found"})
        res.status(200).json(item);
    }catch(err: any){
        logger.error("getOrderItem failed", { err: String(err) });
        res.status(500).json({error: "Internal server error"});
    }
}

export const updateOrderItem = async (req: AuthenticatedRequest,res: Response) => {
    const orderId = parsePositiveInt(req.params.orderId);
    const itemId = parsePositiveInt(req.params.id);

    const {quantity, productVariantId} = req.body;

    if (orderId === null) return res.status(400).json({ error: "Invalid orderId" });
    if (itemId === null) return res.status(400).json({ error: "Invalid item id" });

    try{
        const order = await prisma.order.findUnique({where: { id: orderId}});
        if(!order) return res.status(404).json({error: "Error not found"});

        const data: Record<string, any> = {};
        if(quantity !== undefined) data.quantity = quantity;
        if(productVariantId !== undefined){
            const existingVariant = await prisma.user.findUnique({where: {id: productVariantId}});
            if(!existingVariant) return res.status(404).json({error: "ProductVariant not found"});
            data.productVariantId = productVariantId
        }

        if(Object.keys(data).length === 0) return res.status(400).json({error: "No fields to update"});

        const item = await prisma.orderItem.update({
            where: {id: itemId},
            data,
            include: {productVariant: {include: {product: true}}}
        });
        logger.info("Order item updated", { itemId, orderId });
        res.status(200).json(item);
    }catch(err: any){
        logger.error("updateOrderItem failed", { err: String(err) });
        res.status(500).json({error: "Internal server error"});
    }
}

export const deleteOrderItem = async (req: AuthenticatedRequest,res: Response) => {
    const orderId = parsePositiveInt(req.params.orderId);
    const itemId = parsePositiveInt(req.params.id);

    if (orderId === null) return res.status(400).json({ error: "Invalid orderId" });
    if (itemId === null) return res.status(400).json({ error: "Invalid item id" });
    
    try{
        const order = await prisma.order.findUnique({where: {id: orderId}});
        if(!order) return res.status(404).json({error: "Order not found"});
        if(order.status !== "pending") return res.status(409).json({error: "Can only remove items from a pending order"});
    
        await prisma.orderItem.delete({ where:{id: itemId}});

        logger.info("Order item deleted", { itemId, orderId });
        res.status(204).send();

    }catch(err: any){
        logger.error("deleteOrderItem failed", { err: String(err) });
        return res.status(500).json({error: "Internal server error"})
    }
}