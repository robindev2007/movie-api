import type { NextFunction, Request, Response } from "express";
import z, { ZodObject } from "zod";

const validateRequest = (schema: ZodObject) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (req.body && req.body.data) {
      try {
        req.body = JSON.parse(req.body.data);
      } catch (error) {
        return next(
          new Error("Invalid JSON format in data property", {
            cause: error,
          }),
        );
      }
    } // --- End Custom Body Parsing Logic ---

    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        // Zod v4 has improved prettification for logs
        // console.log(z.prettifyError(error));
      }
      next(error);
    }
  };
};

export default validateRequest;
