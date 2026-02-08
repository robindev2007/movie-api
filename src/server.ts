// 1. Capture start time at the very top to include module loading time
const startTime = performance.now();

import app from "@/app";
import chalk from "chalk";
import http from "http";
import { config } from "./config";
import { seedDb } from "./core/database/seed";
import { simpleLogger, startUpLogger } from "./core/logger";
import { initWorkers } from "./providers/queue/workers";
import { socketProvider } from "./providers/websocket/socket.provider";

const PORT = config.server.port;

async function main() {
    // 1. Create the base HTTP Server
    const server = http.createServer(app);

    // 2. Initialize WebSockets
    socketProvider.init(server);

    server.listen(PORT, () => {
        const endTime = performance.now();
        const duration = (endTime - startTime).toFixed(2);
        startUpLogger(duration);
    });

    setImmediate(async () => {
        initWorkers();
        seedDb();
    });

    const exitHandler = (code: number = 1) => {
        if (server) {
            server.close(() => {
                simpleLogger.error("Server closed!");
                process.exit(code);
            });
        } else {
            process.exit(code);
        }
    };

    process.on("uncaughtException", (error) => {
        simpleLogger.error(chalk.red.bold("❌ Uncaught Exception"));
        console.error(chalk.red(error));
        exitHandler(1);
    });

    process.on("unhandledRejection", (error) => {
        simpleLogger.error(chalk.red.bold("❌ Unhandled Rejection"));
        console.error(chalk.red(error));
        exitHandler(1);
    });

    process.on("SIGINT", () => exitHandler(0));
}

main();
