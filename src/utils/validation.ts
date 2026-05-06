export function sanitizeString(value: unknown): string {
    if (typeof value !== "string") return "";
    return value.replace(/<[^>]*>/g, "").trim();
}

export function parsePositiveInt(value: unknown): number | null {
    const n = parseInt(String(value), 10);
    return Number.isFinite(n) && n > 0 ? n : null;
}

export function parsePositiveDecimal(value: unknown): number | null {
    const n = parseFloat(String(value));
    return Number.isFinite(n) && n > 0 ? n : null;
}

export function isValidEmail(email: unknown): boolean {
    if (typeof email !== "string") return false;
    // RFC-5321-ish: local@domain.tld
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidPassword(password: unknown): boolean {
    return typeof password === "string" && password.length >= 8;
}
