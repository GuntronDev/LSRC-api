type LogLevel = "info" | "error";

function log(level: LogLevel, message: string, meta?: Record<string, unknown>) {
    const timestamp = new Date().toISOString();
    const entry = meta
        ? `[${timestamp}] [${level.toUpperCase()}] ${message} ${JSON.stringify(meta)}`
        : `[${timestamp}] [${level.toUpperCase()}] ${message}`;

    if (level === "error") {
        console.error(entry);
    } else if (level === "info") {
        console.log(entry);
    }
}

export const logger = {
    info:  (msg: string, meta?: Record<string, unknown>) => log("info",  msg, meta),
    error: (msg: string, meta?: Record<string, unknown>) => log("error", msg, meta),
};
