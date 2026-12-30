import type { RequestHandler } from "express";
import createError from "http-errors";
import type { ZodType } from "zod";

export function validateBody(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      next(createError(400, "Validation failed", { details }));
      return;
    }

    req.body = result.data;
    next();
  };
}
