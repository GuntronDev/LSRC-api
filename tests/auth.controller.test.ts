import { describe, it, expect, vi, beforeEach } from "vitest";

// ─────────────────────────────────────────────────────────────
// ENV (must be before importing controller)
// ─────────────────────────────────────────────────────────────

vi.stubEnv("JWT_SECRET", "test_secret");
vi.stubEnv("NODE_ENV", "test");

// ─────────────────────────────────────────────────────────────
// mocks
// ─────────────────────────────────────────────────────────────

const prismaMock = vi.hoisted(() => ({
    user: {
        findUnique: vi.fn(),
        create: vi.fn(),
    },
}));

vi.mock("../prisma/prismaClient.ts", () => ({
    default: prismaMock,
}));

const bcryptMock = vi.hoisted(() => ({
    hash: vi.fn(),
    compare: vi.fn(),
}));

vi.mock("bcryptjs", () => ({
    default: bcryptMock,
}));

const jwtMock = vi.hoisted(() => ({
    sign: vi.fn(),
}));

vi.mock("jsonwebtoken", () => ({
    default: jwtMock,
}));

vi.mock("../src/utils/logger.ts", () => ({
    logger: {
        info: vi.fn(),
        error: vi.fn(),
    },
}));

vi.mock("../src/utils/validation.ts", () => ({
    sanitizeString: (v: any) => v,
    isValidEmail: vi.fn(),
    isValidPassword: vi.fn(),
}));

import {
    isValidEmail,
    isValidPassword,
} from "../src/utils/validation.ts";

// ─────────────────────────────────────────────────────────────
// IMPORTANT: import AFTER env + mocks
// ─────────────────────────────────────────────────────────────

const controller = await import("../controllers/auth.controller.ts");

// ─────────────────────────────────────────────────────────────
// helper
// ─────────────────────────────────────────────────────────────

function mockRes() {
    const res: any = {};
    res.status = vi.fn(() => res);
    res.json = vi.fn(() => res);
    res.cookie = vi.fn(() => res);
    res.clearCookie = vi.fn(() => res);
    return res;
}

// ─────────────────────────────────────────────────────────────
// REGISTER
// ─────────────────────────────────────────────────────────────

describe("Auth Controller - register", () => {
    beforeEach(() => vi.clearAllMocks());

    it("returns 400 if invalid email", async () => {
        (isValidEmail as any).mockReturnValue(false);
        (isValidPassword as any).mockReturnValue(true);

        const req = { body: { email: "bad", password: "password123" } } as any;
        const res = mockRes();

        await controller.register(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalled();
    });

    it("returns 400 if invalid password", async () => {
        (isValidEmail as any).mockReturnValue(true);
        (isValidPassword as any).mockReturnValue(false);

        const req = { body: { email: "test@test.com", password: "123" } } as any;
        const res = mockRes();

        await controller.register(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("returns 409 if email already exists", async () => {
        (isValidEmail as any).mockReturnValue(true);
        (isValidPassword as any).mockReturnValue(true);

        (prismaMock.user.findUnique as any).mockResolvedValue({
            id: 1,
            email: "test@test.com",
        });

        const req = { body: { email: "test@test.com", password: "password123" } } as any;
        const res = mockRes();

        await controller.register(req, res);

        expect(res.status).toHaveBeenCalledWith(409);
    });

    it("creates user successfully", async () => {
        (isValidEmail as any).mockReturnValue(true);
        (isValidPassword as any).mockReturnValue(true);

        (prismaMock.user.findUnique as any).mockResolvedValue(null);
        (bcryptMock.hash as any).mockResolvedValue("hashed_pw");

        (prismaMock.user.create as any).mockResolvedValue({
            id: 1,
            email: "test@test.com",
            role: "user",
        });

        const req = { body: { email: "test@test.com", password: "password123" } } as any;
        const res = mockRes();

        await controller.register(req, res);

        expect(bcryptMock.hash).toHaveBeenCalled();
        expect(prismaMock.user.create).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(201);
    });

    it("handles server error", async () => {
        (isValidEmail as any).mockReturnValue(true);
        (isValidPassword as any).mockReturnValue(true);

        (prismaMock.user.findUnique as any).mockRejectedValue(new Error("db fail"));

        const req = { body: { email: "test@test.com", password: "password123" } } as any;
        const res = mockRes();

        await controller.register(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });
});

// ─────────────────────────────────────────────────────────────
// LOGIN
// ─────────────────────────────────────────────────────────────

describe("Auth Controller - login", () => {
    beforeEach(() => vi.clearAllMocks());

    it("returns 400 if invalid email", async () => {
        (isValidEmail as any).mockReturnValue(false);

        const req = { body: { email: "bad", password: "123" } } as any;
        const res = mockRes();

        await controller.login(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("returns 400 if password missing", async () => {
        (isValidEmail as any).mockReturnValue(true);

        const req = { body: { email: "test@test.com" } } as any;
        const res = mockRes();

        await controller.login(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("returns 401 if user not found", async () => {
        (isValidEmail as any).mockReturnValue(true);
        (prismaMock.user.findUnique as any).mockResolvedValue(null);

        const req = { body: { email: "test@test.com", password: "123" } } as any;
        const res = mockRes();

        await controller.login(req, res);

        expect(res.status).toHaveBeenCalledWith(401);
    });

    it("returns 401 if password incorrect", async () => {
        (isValidEmail as any).mockReturnValue(true);

        (prismaMock.user.findUnique as any).mockResolvedValue({
            id: 1,
            email: "test@test.com",
            password: "hashed",
            role: "user",
        });

        (bcryptMock.compare as any).mockResolvedValue(false);

        const req = { body: { email: "test@test.com", password: "wrong" } } as any;
        const res = mockRes();

        await controller.login(req, res);

        expect(res.status).toHaveBeenCalledWith(401);
    });

    it("logs in successfully", async () => {
        (isValidEmail as any).mockReturnValue(true);

        (prismaMock.user.findUnique as any).mockResolvedValue({
            id: 1,
            email: "test@test.com",
            password: "hashed",
            role: "user",
        });

        (bcryptMock.compare as any).mockResolvedValue(true);
        (jwtMock.sign as any).mockReturnValue("token");

        const req = { body: { email: "test@test.com", password: "123" } } as any;
        const res = mockRes();

        await controller.login(req, res);

        expect(jwtMock.sign).toHaveBeenCalled();
        expect(res.cookie).toHaveBeenCalledWith(
            "token",
            "token",
            expect.any(Object)
        );
        expect(res.json).toHaveBeenCalled();
    });

    it("handles login error", async () => {
        (isValidEmail as any).mockReturnValue(true);

        (prismaMock.user.findUnique as any).mockRejectedValue(new Error("fail"));

        const req = { body: { email: "test@test.com", password: "123" } } as any;
        const res = mockRes();

        await controller.login(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });
});

// ─────────────────────────────────────────────────────────────
// LOGOUT
// ─────────────────────────────────────────────────────────────

describe("Auth Controller - logout", () => {
    it("clears cookie and returns message", async () => {
        const req = {} as any;
        const res = mockRes();

        controller.logout(req, res);

        expect(res.clearCookie).toHaveBeenCalledWith(
            "token",
            expect.any(Object)
        );

        expect(res.json).toHaveBeenCalledWith({
            message: "Logged out",
        });
    });
});