import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { toNodeHandler } from "better-auth/node";

import { auth } from "./lib/auth-client.js";

dotenv.config();

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);

app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json());

const PORT = process.env.PORT || 3005;

app.get("/health", (_, res) => {
  res.send("ok");
});

app.get("/device", (req, res) => {
  const { user_code } = req.query;
  res.redirect(`http://localhost:3000/device?user_code=${user_code}`);
});

app.listen(PORT, () =>
  console.log(`server started at port ${process.env.PORT}`)
);
