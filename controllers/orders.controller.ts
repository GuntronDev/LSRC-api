import prisma from "../prisma/prismaClient.ts";
import { Request, Response } from "express";
import { AuthenticatedRequest } from "../middlewares/Auth.middleware.ts"
import { error } from "node:console";

export const getAllOrders = async (req: AuthenticatedRequest,res: Response) => {
    try{
        const orders = await prisma.order.findMany({
            include: {user: {select: {id:true, email: true}}, items: true},
            orderBy: {createdAt: "asc"},
        });
        res.status(200).json(orders)
    }catch(err: any){
        res.status(500).json({error: err.message});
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
        res.status(500).json({error: err.message});
    }
}

export const createOrder = async (req: AuthenticatedRequest,res: Response) => {
    try{
        const userId = req.user?.userId!;

        const order = await prisma.order.create({data: {userId, status: "pending"}});
        res.status(201).json(order);
    }catch(err: any){
        res.status(500).json({error: err.message});
    }
}

export const getOrder = async (req: AuthenticatedRequest,res: Response) => {
    const orderId = parseInt(req.params.id as string);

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
        res.status(500).json({error: err.message});
    }
}

export const updateOrderStatus = async (req: AuthenticatedRequest,res: Response) => {
    const orderId = parseInt(req.params.id as string);
    const {status} = req.body;

    const validStatuses =["pending", "paid", "shipped"];

    if(!status || !validStatuses.includes(status)) return res.status(400).json({error: "Not valid status"});

    try{
        const order = await prisma.order.update({
            where: {id: orderId},
            data: {status},
        });
        res.status(200).json(order);
    }catch(err: any){
        return res.status(500).json({error: err.message});
    }
}

export const deleteOrder = async (req: AuthenticatedRequest,res: Response) => {
    const orderId = parseInt(req.params.id as string);
    try{
        const order = await prisma.order.findUnique({where: {id: orderId}});
        if(!order) return res.status(404).json({error: "Order not found"});

        await prisma.order.delete({ where: {id: orderId}});
        res.status(204).send();
    }catch(err: any){
        return res.status(500).json({error: err.message});
    }
}

// ORDER ITEMS
export const listOrderItems = async (req: AuthenticatedRequest,res: Response) => {
    const orderId = parseInt(req.params.orderId as string);
    try{
        const order = await prisma.order.findUnique({
            where: {id: orderId},
            include: {items: {include: {productVariant: {include: {product: true}}}}},
        });
        if(!order) return res.status(404).json({error: "Order not found"});
        res.status(200).json(order.items);
    }catch(err: any){
        res.status(500).json({error: err.message});
    }
}
export const addOrderItem = async(req: AuthenticatedRequest, res: Response) => {
    const {productVariantId, quantity} = req.body;
    if(!productVariantId) return res.status(400).json({error: "Product variant id is required field"});
    if(!quantity || quantity < 1) return res.status(400).json({error: "Quantity is required field"});

    try{
        const orderId = parseInt(req.params.orderId as string);
        const order = await prisma.order.findUnique({where: {id: orderId}});
        if(!order) return res.status(404).json({error: "Order not found"});
        if(order.status !== "pending") return res.status(409).json({error: "Can only add items to order in status pending"});
        const item = await prisma.orderItem.create({
            data: {orderId, productVariantId, quantity},
            include: {productVariant: {include: {product:true}}},
        });
        res.status(201).json(item);
    }catch(err: any){
        res.status(500).json({error: err.message});
    }
}

export const getOrderItem = async (req: AuthenticatedRequest,res: Response) => {
    const itemId = parseInt(req.params.id as string);
    try{
        const item = await prisma.orderItem.findUnique({
            where: {id: itemId},
            include: {productVariant: {include: {product: true}}}
        });
        if(!item) return res.status(404).json({error: "Order item not found"})
        res.status(200).json(item);
    }catch(err: any){
        res.status(500).json({error: err.message});
    }
}

export const updateOrderItem = async (req: AuthenticatedRequest,res: Response) => {
    const {quantity, productVariantId} = req.body;
    const orderId = parseInt(req.params.orderId as string);
    const itemId = parseInt(req.params.id as string);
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

        if(Object.keys(data).length === 0) return res.status(400).json({error: "No feilds to update"});

        const item = await prisma.orderItem.update({
            where: {id: itemId},
            data,
            include: {productVariant: {include: {product: true}}}
        });
        res.status(200).json(item);
    }catch(err: any){
        res.status(500).json({error: err.message});
    }
}

export const deleteOrderItem = async (req: AuthenticatedRequest,res: Response) => {
    const itemId = parseInt(req.params.id as string);
    const orderId = parseInt(req.params.orderId as string);
    try{
        const order = await prisma.order.findUnique({where: {id: orderId}});
        if(!order) return res.status(404).json({error: "Order not found"});
        if(order.status !== "pending") return res.status(409).json({error: "Can only remove items from a pending order"});
    
        await prisma.orderItem.delete({ where:{id: itemId}});
        res.status(204).send();

    }catch(err: any){
        return res.status(500).json({error: err.message})
    }
}