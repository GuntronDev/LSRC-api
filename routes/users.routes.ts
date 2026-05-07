import express from "express";
import {
  getUser,
  updateUser,
  deleteUser,
  me,
} from "../controllers/users.controller";
import { authenticate, requireAdmin } from "../middlewares/Auth.middleware.ts";

const router = express.Router();

router.get("/", authenticate, requireAdmin, getUser);
router.get("/me", authenticate, me);
router.get("/:id", authenticate, getUser);
router.put("/:id", authenticate, updateUser);
router.delete("/:id", authenticate, deleteUser);

export default router;
