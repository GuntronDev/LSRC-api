import express from "express";
import cors from "cors";

import productRoutes from "../routes/products.routes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/products", productRoutes)

app.use("/web", express.static("client"));

app.listen(3000, () => console.log("http://localhost:3000/web/"));