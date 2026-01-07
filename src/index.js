import express from "express";
import cors from "cors";


const app = express();

app.use(cors());

app.use("/web", express.static("client"));

app.listen(3000, () => console.log("http://localhost:3000/web/"));