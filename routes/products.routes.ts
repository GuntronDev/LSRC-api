import express from "express";
import {createProduct, updateProduct, deleteProduct, listProducts, getProduct, listVariants, createVariant, updateVariant, deleteVariant} from "../controllers/products.controller.ts"

const router = express.Router();

router.get("/", listProducts);
router.post("/", createProduct);
router.put("/:id", updateProduct);
router.get("/:id", getProduct);
router.delete("/:id", deleteProduct);

router.get("/:productId/variants", listVariants);
router.get("/:productId/variants", createVariant);
router.put("/:productsId/variants/:id", updateVariant);
router.delete("/:productId/variants/:id", deleteVariant);

export default router;