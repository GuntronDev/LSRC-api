import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import swaggerUi from "swagger-ui-express";
import YAML from "yamljs";
import helmet, { xPoweredBy } from "helmet";
import rateLimit from "express-rate-limit";
import productRoutes from "../routes/products.routes.ts";
import authRoutes from "../routes/auth.routes.ts";
import categoriesRoutes from "../routes/categories.routes.ts";
import favoritesRoutes from "../routes/favorites.routes.ts";
import ordersRoutes from "../routes/orders.routes.ts";
import userRoutes from "../routes/users.routes.ts";

dotenv.config()
const app = express();
const swaggerDocument = YAML.load("docs/openapi.yaml");

app.use(cors({
    origin: process.env.CLIENT_ORIGIN,
    credentials: true,
}));
app.use(helmet({contentSecurityPolicy: false,}));
app.use(express.json());
app.use(cookieParser());
app.use(express.json({limit: "100kb"}));
app.use(rateLimit({windowMs: 15 * 60 * 1000, max: 100}));
app.disable("x-powered-by");

app.use("/open-api", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.use("/products", productRoutes)
app.use("/auth", authRoutes);
app.use("/categories", categoriesRoutes);
app.use("/favorites", favoritesRoutes);
app.use("/orders", ordersRoutes);
app.use("/users", userRoutes);

app.use("/web", express.static("client"));

app.listen(3000, () => console.log("http://localhost:3000/open-api/"));