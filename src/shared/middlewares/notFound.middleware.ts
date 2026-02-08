import type { NextFunction, Request, Response } from "express";
import sendResponse from "../utils/response.utils";

const notFoundMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  sendResponse(res, {
    statusCode: 404,
    success: false,
    message: "Not Found",
    data: {
      path: req.originalUrl,
      method: req.method,
      time: new Date().toISOString(),
    },
  });
};

export default notFoundMiddleware;
