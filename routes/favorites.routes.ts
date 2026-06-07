import express from "express";
import {
  listFavorites,
  getUserFavorite,
  addFavorite,
  deleteFavorite,
} from "../controllers/favorites.controller.ts";
import { authenticate, requireAdmin } from "../middlewares/Auth.middleware.ts";

const router = express.Router();

router.get("/", authenticate, listFavorites);
router.get("/user/:userId", authenticate, requireAdmin, getUserFavorite);
router.post("/:productId", authenticate, addFavorite);
router.delete("/:productId", authenticate, deleteFavorite);

export default router;
