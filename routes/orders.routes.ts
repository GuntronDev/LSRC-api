import express from "express";
import {listUserOrders, createOrder, getOrder, getAllOrders, updateOrderStatus, deleteOrder, getOrderItem, listOrderItems, updateOrderItem, deleteOrderItem} from "../controllers/orders.controller.ts";

const router = express.Router();

router.get("/", getAllOrders);
router.post("/", createOrder);
router.get("/:id", getOrder);
router.put("/:id", updateOrderStatus);
router.delete("/:id", deleteOrder);

router.get("/orderId/items", listOrderItems);
router.get("/:orderId/items/:id", getOrderItem);
router.put("/:orderId/items/:id", updateOrderItem);
router.delete("/:orderId/items/:id", deleteOrder);

export default router;


