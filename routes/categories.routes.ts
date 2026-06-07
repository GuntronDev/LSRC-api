import express from "express";
import {
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
  listCategories,
  addProductToCategory,
  removeProductFromCategory,
} from "../controllers/categories.controller.ts";
import { authenticate, requireAdmin } from "../middlewares/Auth.middleware.ts";

const router = express.Router();

router.get("/", listCategories);
router.post("/", authenticate, requireAdmin, createCategory);
router.get("/:id", getCategory);
router.put("/:id", authenticate, requireAdmin, updateCategory);
router.delete("/:id", authenticate, requireAdmin, deleteCategory);

router.post(
  "/:categoryId/products/:productId",
  authenticate,
  requireAdmin,
  addProductToCategory,
);
router.delete(
  "/:categoryId/products/:productId",
  authenticate,
  requireAdmin,
  removeProductFromCategory,
);

export default router;
