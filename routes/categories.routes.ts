import express from "express";
import {getCategory, createCategory, updateCategory, deleteCategory, listCategories, addProductToCategory, removeProductFromCategory} from "../controllers/categories.controller.ts";

const router = express.Router();

router.get("/", listCategories);
router.post("/", createCategory);
router.get("/:id", getCategory);
router.put("/:id", updateCategory);
router.delete("/:id", deleteCategory);

router.post("/:categoryId/products/:productId", addProductToCategory);
router.delete("/:categoryId/products/:productId", removeProductFromCategory);

export default router;