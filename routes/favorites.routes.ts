import express from "express";
import {listFavorites, getUserFavorite, addFavorite, deleteFavorite} from "../controllers/favorites.controller.ts";

const router = express.Router();

router.get("/", listFavorites);
router.get("/:userId", getUserFavorite);
router.post("/productId", addFavorite);
router.delete("productId", deleteFavorite);

export default router;