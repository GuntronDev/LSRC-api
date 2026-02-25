import express from "express";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import YAML from "yamljs";
import productRoutes from "../routes/products.routes.js";

const app = express();
const swaggerDocument = YAML.load("docs/openapi.yaml");

app.use(cors());
app.use(express.json());

app.use("/open-api", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.use("/products", productRoutes)

app.use("/web", express.static("client"));

app.listen(3000, () => console.log("http://localhost:3000/web/"));