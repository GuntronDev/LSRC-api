import prisma from "../prisma/prismaClient.ts";
import { Request, Response } from "express";

export const listUserOrders = async (req: Request,res: Response) => {
    //TODO: IMPLEMENT
}

export const createOrder = async (req: Request,res: Response) => {
    //TODO: IMPLEMENT
}

export const getOrder = async (req: Request,res: Response) => {
    //TODO: IMPLEMENT
}

export const getAllOrders = async (req: Request,res: Response) => {
    // TODO: IMPLEMENT
}

export const updateOrderStatus = async (req: Request,res: Response) => {
    //TODO: IMPLEMENT
}

export const deleteOrder = async (req: Request,res: Response) => {
    //TODO: IMPLEMENT
}

// ORDER ITEMS
export const listOrderItems = async (req: Request,res: Response) => {
    //TODO: IMPLEMENT
}

export const getOrderItem = async (req: Request,res: Response) => {
    //TODO: IMPLEMENT
}

export const updateOrderItem = async (req: Request,res: Response) => {
    //TODO: IMPLEMENT
}

export const deleteOrderItem = async (req: Request,res: Response) => {
    //TODO: IMPLEMENT
}