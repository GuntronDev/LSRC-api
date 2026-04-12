import express from "express";
import {escalatePrivileges, login, logout, register} from "../controllers/auth.controller.ts"
import { authenticate, requireAdmin } from "../middlewares/Auth.middleware.ts";


const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.patch("/escalatePrivileges", authenticate, requireAdmin, escalatePrivileges);

export default router;