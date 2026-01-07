import express from "express";
import {getTestingRes} from "../controllers/products.controller.js"

const router = express.Router();

router.get("/", getTestingRes);

export default router;