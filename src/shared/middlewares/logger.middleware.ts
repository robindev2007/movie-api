import chalk from "chalk";
import type { NextFunction, Request, Response } from "express";
import { existsSync } from "fs";
import fs from "fs/promises";
import onFinished from "on-finished";
import path from "path";

interface LoggerOptions {
  logBody?: boolean;
}

const LOG_CONFIG = {
  file: path.join(process.cwd(), "logs", "server.log"),
  maxLines: 1000,
  separator: "─".repeat(60),
};

/**
 * BACKGROUND DISK I/O
 * Optimized to prevent memory spikes by limiting line processing
 */
const saveToFile = async (block: string) => {
  try {
    const cleanMsg = block.replace(/\x1B\[\d+m/g, "");
    let content = "";

    if (existsSync(LOG_CONFIG.file)) {
      content = await fs.readFile(LOG_CONFIG.file, "utf8");
    }

    const lines = [cleanMsg, ...content.split("\n")].slice(
      0,
      LOG_CONFIG.maxLines,
    );
    await fs.writeFile(LOG_CONFIG.file, lines.join("\n"));
  } catch {
    /* Silent catch: Infrastructure logging shouldn't crash the app */
  }
};

const Utils = {
  getTime: () => new Date().toLocaleTimeString("en-GB", { hour12: false }),

  maskData: (body: any) => {
    const sensitive = [
      "password",
      "token",
      "secret",
      "credit_card",
      "authorization",
    ];
    const masked = { ...body };
    for (const key of sensitive) if (masked[key]) masked[key] = "********";
    return masked;
  },

  getStatusInfo: (code: number) => {
    if (code >= 500) return { type: "[ FAIL ]", color: chalk.red };
    if (code >= 400) return { type: "[ WARN ]", color: chalk.yellow };
    return { type: "[  OK  ]", color: chalk.green };
  },
};

export const requestLogger = (options: LoggerOptions = {}) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const start = process.hrtime();
    const startTime = Utils.getTime();
    const { method, originalUrl } = req;

    // Buffer for file logging
    const logBuffer: string[] = [];

    // Header Log
    console.log(chalk.gray(LOG_CONFIG.separator));
    console.log(
      `${chalk.gray(`[${startTime}]`)} ${chalk.white(`[  OK  ] ${method} ${originalUrl}`)}`,
    );

    // Optional Body Logging
    if (options.logBody && req.body && Object.keys(req.body).length > 0) {
      const safeBody = Utils.maskData(req.body);
      const bodyStr = JSON.stringify(safeBody, null, 2);

      console.log(
        `${chalk.gray(`[${startTime}]`)} ${chalk.blue("[ INFO ] Payload:")}`,
      );
      bodyStr
        .split("\n")
        .forEach((line) => console.log(chalk.gray(`         ${line}`)));
      logBuffer.push(`Payload: ${JSON.stringify(safeBody)}`);
    }

    onFinished(res, () => {
      const [s, ns] = process.hrtime(start);
      const duration = (s * 1000 + ns / 1e6).toFixed(2);
      const { type, color } = Utils.getStatusInfo(res.statusCode);
      const endTime = Utils.getTime();

      const footer = `[${endTime}] ${type} Status: ${res.statusCode} | Duration: ${duration}ms`;

      // Final Console Output
      console.log(color(footer));
      console.log(chalk.gray(LOG_CONFIG.separator), "\n");

      // Background File Write
      const fileBlock = [
        LOG_CONFIG.separator,
        `[${startTime}] ${method} ${originalUrl}`,
        ...logBuffer,
        footer,
      ].join("\n");

      saveToFile(fileBlock);
    });

    next();
  };
};

export default requestLogger;
