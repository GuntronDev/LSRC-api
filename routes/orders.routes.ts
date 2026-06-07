import express from "express";
import {
  listUserOrders,
  createOrder,
  getOrder,
  getAllOrders,
  updateOrderStatus,
  deleteOrder,
  getOrderItem,
  listOrderItems,
  updateOrderItem,
  deleteOrderItem,
  addOrderItem,
} from "../controllers/orders.controller.ts";
import { authenticate, requireAdmin } from "../middlewares/Auth.middleware.ts";

const router = express.Router();

router.get("/me", authenticate, listUserOrders);

router.get("/", authenticate, requireAdmin, getAllOrders);
router.post("/", authenticate, createOrder);
router.get("/:id", authenticate, getOrder);
router.put("/:id", authenticate, requireAdmin, updateOrderStatus);
router.delete("/:id", authenticate, requireAdmin, deleteOrder);

router.get("/:orderId/items", authenticate, listOrderItems);
router.post("/:orderId/items", authenticate, addOrderItem);
router.get("/:orderId/items/:id", authenticate, getOrderItem);
router.put("/:orderId/items/:id", authenticate, updateOrderItem);
router.delete("/:orderId/items/:id", authenticate, deleteOrderItem);

export default router;
