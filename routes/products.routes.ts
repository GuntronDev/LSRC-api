import express from "express";
import {
  createProduct,
  updateProduct,
  deleteProduct,
  listProducts,
  getProduct,
  listVariants,
  createVariant,
  updateVariant,
  deleteVariant,
} from "../controllers/products.controller.ts";
import { authenticate, requireAdmin } from "../middlewares/Auth.middleware.ts";

const router = express.Router();

router.get("/", listProducts);
router.post("/", authenticate, requireAdmin, createProduct);
router.put("/:id", authenticate, requireAdmin, updateProduct);
router.get("/:id", getProduct);
router.delete("/:id", authenticate, requireAdmin, deleteProduct);

router.get("/:productId/variants", listVariants);
router.post("/:productId/variants", authenticate, requireAdmin, createVariant);
router.put(
  "/:productId/variants/:id",
  authenticate,
  requireAdmin,
  updateVariant,
);
router.delete(
  "/:productId/variants/:id",
  authenticate,
  requireAdmin,
  deleteVariant,
);

export default router;
