import errorMiddleware from "@/shared/middlewares/error.middleware";
import notFoundMiddleware from "@/shared/middlewares/notFound.middleware";
import express, { type Application } from "express";
import path from "path";
import { redis } from "./core/cache/redis";
import globalRouter from "./routes";
import fancyLogger from "./shared/middlewares/logger.middleware";
import sendResponse from "./shared/utils/response.utils";

const app: Application = express();

app.use(express.json());

app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));
app.use("/public", express.static(path.join(process.cwd(), "public")));

app.use(fancyLogger({ logBody: true }));

app.get("/health", (req, res) => {
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "OK",
    data: {
      status: "healthy",
      timestamp: new Date().toISOString(),
    },
  });
});

app.get("/", async (req, res) => {
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Welcome to Kalippa API",
    data: null,
  });
});

app.get("/flash-cash", async (req, res) => {
  await redis.flushdb();

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: "Welcome to Flash Cash API",
    data: null,
  });
});

app.get("/favicon.ico", (req, res) => {
  console.log(path.join(process.cwd(), "public", "favicon.ico"));
  res.status(204).end();
});

app.use("/api/v1", globalRouter);

app.use(notFoundMiddleware);

app.use(errorMiddleware);

export default app;
