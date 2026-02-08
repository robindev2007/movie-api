// src/providers/websocket/socket.provider.ts
import { logger } from "@/core/logger";
import { AuthUtils } from "@/modules/auth/auth.utils";
import chalk from "chalk";
import { Server as HttpServer } from "http";
import { WebSocket, WebSocketServer } from "ws";

let wss: WebSocketServer;
const clients = new Map<string, WebSocket>();

class SocketProvider {
    private static instance: SocketProvider;
    private wss: WebSocketServer | null = null;
    private readonly clients = new Map<string, WebSocket>();

    private constructor() {}

    // Ensure only one instance exists (Singleton)
    public static getInstance(): SocketProvider {
        if (!SocketProvider.instance) {
            SocketProvider.instance = new SocketProvider();
        }
        return SocketProvider.instance;
    }

    public init(server: HttpServer): void {
        if (this.wss) return;

        this.wss = new WebSocketServer({ server });
        logger.info(chalk.cyan("[WS] WebSocket Server Initialized"));

        this.wss.on("connection", (ws, req) => this.handleConnection(ws, req));
    }

    private handleConnection(ws: WebSocket, req: any): void {
        try {
            const token = this.extractToken(req);

            if (!token) {
                this.closeWithError(ws, 4001, "No token provided");
                return;
            }

            const decoded = AuthUtils.token.decodeFromHeader(token);
            const userId = decoded?.id!;

            this.clients.set(userId, ws);
            this.logConnection(userId, req);

            ws.on("close", () => {
                this.clients.delete(userId);
                logger.info(`[WS] User ${userId} disconnected`);
            });

            ws.on("error", (err) => {
                logger.error(`[WS] Error for user ${userId}: ${err.message}`);
            });
        } catch (error) {
            this.closeWithError(ws, 4002, "Invalid token");
        }
    }

    private extractToken(req: any): string | null {
        const url = new URL(req.url || "", `http://${req.headers.host}`);
        return (
            req.headers["authorization"]?.toString().replace("Bearer ", "") ||
            req.headers["sec-websocket-protocol"] ||
            url.searchParams.get("token")
        );
    }

    private closeWithError(ws: WebSocket, code: number, message: string): void {
        logger.error(chalk.red(`[WS] Connection rejected: ${message}`));
        ws.close(code, message);
    }

    private logConnection(userId: string, req: any): void {
        const isMobile = req.headers["user-agent"]?.includes("Mobile");
        logger.info(
            chalk.green(
                `[WS] User ${userId} connected via ${isMobile ? "Mobile" : "Web"}`,
            ),
        );
    }

    /**
     * Send a message to a specific user from any Service in the app
     */
    public sendMessage(userId: string, event: string, payload: any): void {
        const client = this.clients.get(userId);
        if (client && client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({ event, data: payload }));
        }
    }

    /**
     * Send a message to everyone connected (e.g., system maintenance notice)
     */
    public broadcast(event: string, payload: any): void {
        const message = JSON.stringify({ event, data: payload });
        this.clients.forEach((client) => {
            if (client.readyState === WebSocket.OPEN) {
                client.send(message);
            }
        });
    }
}

export const socketProvider = SocketProvider.getInstance();
