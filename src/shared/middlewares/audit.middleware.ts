import { prisma } from "@/core/database";
import { logger } from "@/core/logger";
import type { AuditAction } from "@/prisma/generated/enums";
import type { NextFunction, Request, Response } from "express";

interface AuditOptions {
  action: AuditAction;
  entity: string;
  getEntityId?: (req: Request, res: Response) => number | null;
  getOldValue?: (req: Request) => Promise<unknown>;
  getNewValue?: (req: Request, res: Response) => unknown;
}

export const audit =
  (options: AuditOptions) =>
  async (req: Request, res: Response, next: NextFunction) => {
    let oldValue: unknown = null;

    // Capture OLD value before controller runs
    if (options.getOldValue) {
      try {
        oldValue = await options.getOldValue(req);
      } catch {
        oldValue = null;
      }
    }

    res.on("finish", async () => {
      // Log only successful mutations
      if (res.statusCode < 200 || res.statusCode >= 400) return;

      try {
        await prisma.auditLog.create({
          data: {
            action: options.action,
            entity: options.entity,
            entityId: options.getEntityId?.(req, res) ?? null,
            userId: req.user?.id ?? null,
            oldValue: oldValue ?? undefined,
            newValue: options.getNewValue?.(req, res) ?? undefined,
            ipAddress: req.ip,
            userAgent: req.headers["user-agent"],
          },
        });
      } catch (error) {
        // never break request lifecycle
        logger.error("Audit log failed:" + error);
      }
    });

    next();
  };
