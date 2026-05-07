import { describe, it, expect, vi, beforeEach } from "vitest";

// ─────────────────────────────────────────────────────────────
// mocks
// ─────────────────────────────────────────────────────────────

const prismaMock = vi.hoisted(() => ({
    user: {
        findUnique: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
    },
}));

vi.mock("../prisma/prismaClient.ts", () => ({
    default: prismaMock,
}));

const bcryptMock = vi.hoisted(() => ({
    hash: vi.fn(),
}));

vi.mock("bcryptjs", () => ({
    default: bcryptMock,
}));

vi.mock("../src/utils/logger.ts", () => ({
    logger: {
        info: vi.fn(),
        error: vi.fn(),
    },
}));

const validationMock = vi.hoisted(() => ({
    parsePositiveInt: vi.fn(),
    isValidEmail: vi.fn(),
    isValidPassword: vi.fn(),
    sanitizeString: vi.fn(),
}));

vi.mock("../src/utils/validation.ts", () => validationMock);

// ─────────────────────────────────────────────────────────────
// import controller AFTER mocks
// ─────────────────────────────────────────────────────────────

const controller = await import("../controllers/users.controller.ts");

// ─────────────────────────────────────────────────────────────
// helper
// ─────────────────────────────────────────────────────────────

function mockRes() {
    const res: any = {};
    res.status = vi.fn(() => res);
    res.json = vi.fn(() => res);
    res.send = vi.fn(() => res);
    res.clearCookie = vi.fn(() => res);
    return res;
}

// ─────────────────────────────────────────────────────────────
// GET USER
// ─────────────────────────────────────────────────────────────

describe("User Controller - getUser", () => {
    beforeEach(() => vi.clearAllMocks());

    it("returns 400 if neither id nor email", async () => {
        const req = { params: {}, query: {} } as any;
        const res = mockRes();

        await controller.getUser(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("returns user by id", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);

        (prismaMock.user.findUnique as any).mockResolvedValue({
            id: 1,
            email: "test@test.com",
            role: "user",
        });

        const req = { params: { id: "1" }, query: {} } as any;
        const res = mockRes();

        await controller.getUser(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalled();
    });

    it("returns 404 if user not found by id", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);
        (prismaMock.user.findUnique as any).mockResolvedValue(null);

        const req = { params: { id: "1" }, query: {} } as any;
        const res = mockRes();

        await controller.getUser(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    it("returns user by email", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(null);
        (validationMock.isValidEmail as any).mockReturnValue(true);

        (prismaMock.user.findUnique as any).mockResolvedValue({
            id: 1,
            email: "test@test.com",
            role: "user",
        });

        const req = {
            params: {},
            query: { email: "test@test.com" },
        } as any;

        const res = mockRes();

        await controller.getUser(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
    });

    it("returns 400 for invalid email", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(null);
        (validationMock.isValidEmail as any).mockReturnValue(false);

        const req = {
            params: {},
            query: { email: "bad" },
        } as any;

        const res = mockRes();

        await controller.getUser(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });
});

// ─────────────────────────────────────────────────────────────
// ME
// ─────────────────────────────────────────────────────────────

describe("User Controller - me", () => {
    beforeEach(() => vi.clearAllMocks());

    it("returns current user", async () => {
        (prismaMock.user.findUnique as any).mockResolvedValue({
            id: 1,
            email: "me@test.com",
            role: "user",
        });

        const req = {
            user: { userId: 1 },
        } as any;

        const res = mockRes();

        await controller.me(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
    });

    it("returns 404 if not found", async () => {
        (prismaMock.user.findUnique as any).mockResolvedValue(null);

        const req = {
            user: { userId: 1 },
        } as any;

        const res = mockRes();

        await controller.me(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });
});

// ─────────────────────────────────────────────────────────────
// UPDATE USER
// ─────────────────────────────────────────────────────────────

describe("User Controller - updateUser", () => {
    beforeEach(() => vi.clearAllMocks());

    it("returns 400 if invalid id", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(null);

        const req = {
            params: { id: "x" },
            user: { userId: 1, role: "admin" },
            body: {},
        } as any;

        const res = mockRes();

        await controller.updateUser(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("denies access for non-admin updating other user", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(2);

        const req = {
            params: { id: "2" },
            user: { userId: 1, role: "user" },
            body: {},
        } as any;

        const res = mockRes();

        await controller.updateUser(req, res);

        expect(res.status).toHaveBeenCalledWith(403);
    });

    it("updates email and password", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);
        (validationMock.sanitizeString as any).mockReturnValue("new@mail.com");
        (validationMock.isValidEmail as any).mockReturnValue(true);
        (validationMock.isValidPassword as any).mockReturnValue(true);

        (prismaMock.user.findUnique as any)
            .mockResolvedValueOnce(null) // email check
            .mockResolvedValueOnce({ id: 1 });

        (bcryptMock.hash as any).mockResolvedValue("hashed");

        (prismaMock.user.update as any).mockResolvedValue({
            id: 1,
            email: "new@mail.com",
            role: "user",
        });

        const req = {
            params: { id: "1" },
            user: { userId: 1, role: "admin" },
            body: {
                email: "new@mail.com",
                password: "password123",
            },
        } as any;

        const res = mockRes();

        await controller.updateUser(req, res);

        expect(bcryptMock.hash).toHaveBeenCalled();
        expect(prismaMock.user.update).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(200);
    });

    it("returns 400 if no fields", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);

        const req = {
            params: { id: "1" },
            user: { userId: 1, role: "admin" },
            body: {},
        } as any;

        const res = mockRes();

        await controller.updateUser(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });
});

// ─────────────────────────────────────────────────────────────
// DELETE USER
// ─────────────────────────────────────────────────────────────

describe("User Controller - deleteUser", () => {
    beforeEach(() => vi.clearAllMocks());

    it("returns 400 if invalid id", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(null);

        const req = {
            params: { id: "x" },
            user: { userId: 1, role: "admin" },
        } as any;

        const res = mockRes();

        await controller.deleteUser(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("denies non-admin deleting other user", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(2);

        const req = {
            params: { id: "2" },
            user: { userId: 1, role: "user" },
        } as any;

        const res = mockRes();

        await controller.deleteUser(req, res);

        expect(res.status).toHaveBeenCalledWith(403);
    });

    it("deletes user and clears cookie if self", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);

        const req = {
            params: { id: "1" },
            user: { userId: 1, role: "user" },
        } as any;

        const res = mockRes();

        await controller.deleteUser(req, res);

        expect(prismaMock.user.delete).toHaveBeenCalled();
        expect(res.clearCookie).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(204);
    });
});