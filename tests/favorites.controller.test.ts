import { describe, it, expect, vi, beforeEach } from "vitest";

// ─────────────────────────────────────────────────────────────
// mocks
// ─────────────────────────────────────────────────────────────

const prismaMock = vi.hoisted(() => ({
    user: {
        findUnique: vi.fn(),
    },
    product: {
        findUnique: vi.fn(),
    },
    userFavorite: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        delete: vi.fn(),
    },
}));

vi.mock("../prisma/prismaClient.ts", () => ({
    default: prismaMock,
}));

vi.mock("../src/utils/logger.ts", () => ({
    logger: {
        info: vi.fn(),
        error: vi.fn(),
    },
}));

const validationMock = vi.hoisted(() => ({
    parsePositiveInt: vi.fn(),
}));

vi.mock("../src/utils/validation.ts", () => validationMock);

// ─────────────────────────────────────────────────────────────
// import controller AFTER mocks
// ─────────────────────────────────────────────────────────────

const controller = await import("../controllers/favorites.controller.ts");

// ─────────────────────────────────────────────────────────────
// helper
// ─────────────────────────────────────────────────────────────

function mockRes() {
    const res: any = {};
    res.status = vi.fn(() => res);
    res.json = vi.fn(() => res);
    res.send = vi.fn(() => res);
    return res;
}

// ─────────────────────────────────────────────────────────────
// LIST FAVORITES
// ─────────────────────────────────────────────────────────────

describe("Favorites Controller - listFavorites", () => {
    beforeEach(() => vi.clearAllMocks());

    it("returns favorites", async () => {
        (prismaMock.userFavorite.findMany as any).mockResolvedValue([
            {
                product: { id: 1, name: "P1", variants: [] },
            },
        ]);

        const req = { user: { userId: 1 } } as any;
        const res = mockRes();

        await controller.listFavorites(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith([
            { id: 1, name: "P1", variants: [] },
        ]);
    });

    it("handles error", async () => {
        (prismaMock.userFavorite.findMany as any).mockRejectedValue(
            new Error("fail")
        );

        const req = { user: { userId: 1 } } as any;
        const res = mockRes();

        await controller.listFavorites(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });
});

// ─────────────────────────────────────────────────────────────
// GET USER FAVORITES
// ─────────────────────────────────────────────────────────────

describe("Favorites Controller - getUserFavorite", () => {
    beforeEach(() => vi.clearAllMocks());

    it("returns 400 invalid userId", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(null);

        const req = { params: { userId: "x" } } as any;
        const res = mockRes();

        await controller.getUserFavorite(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("returns 404 user not found", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);
        (prismaMock.user.findUnique as any).mockResolvedValue(null);

        const req = { params: { userId: "1" } } as any;
        const res = mockRes();

        await controller.getUserFavorite(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    it("returns favorites list", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);

        (prismaMock.user.findUnique as any).mockResolvedValue({
            id: 1,
        });

        (prismaMock.userFavorite.findMany as any).mockResolvedValue([
            {
                product: { id: 1, name: "P1", variants: [] },
            },
        ]);

        const req = { params: { userId: "1" } } as any;
        const res = mockRes();

        await controller.getUserFavorite(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalled();
    });
});

// ─────────────────────────────────────────────────────────────
// ADD FAVORITE
// ─────────────────────────────────────────────────────────────

describe("Favorites Controller - addFavorite", () => {
    beforeEach(() => vi.clearAllMocks());

    it("returns 400 invalid productId", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(null);

        const req = {
            user: { userId: 1 },
            params: { productId: "x" },
        } as any;

        const res = mockRes();

        await controller.addFavorite(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("returns 404 product not found", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);
        (prismaMock.product.findUnique as any).mockResolvedValue(null);

        const req = {
            user: { userId: 1 },
            params: { productId: "1" },
        } as any;

        const res = mockRes();

        await controller.addFavorite(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    it("returns 409 if already favorited", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);
        (prismaMock.product.findUnique as any).mockResolvedValue({ id: 1 });

        (prismaMock.userFavorite.findUnique as any).mockResolvedValue({
            userId: 1,
            productId: 1,
        });

        const req = {
            user: { userId: 1 },
            params: { productId: "1" },
        } as any;

        const res = mockRes();

        await controller.addFavorite(req, res);

        expect(res.status).toHaveBeenCalledWith(409);
    });

    it("creates favorite", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);

        (prismaMock.product.findUnique as any).mockResolvedValue({ id: 1 });

        (prismaMock.userFavorite.findUnique as any).mockResolvedValue(null);

        (prismaMock.userFavorite.create as any).mockResolvedValue({
            userId: 1,
            productId: 1,
        });

        const req = {
            user: { userId: 1 },
            params: { productId: "1" },
        } as any;

        const res = mockRes();

        await controller.addFavorite(req, res);

        expect(prismaMock.userFavorite.create).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(201);
    });
});

// ─────────────────────────────────────────────────────────────
// DELETE FAVORITE
// ─────────────────────────────────────────────────────────────

describe("Favorites Controller - deleteFavorite", () => {
    beforeEach(() => vi.clearAllMocks());

    it("returns 400 invalid productId", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(null);

        const req = {
            user: { userId: 1 },
            params: { productId: "x" },
        } as any;

        const res = mockRes();

        await controller.deleteFavorite(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("returns 404 product not found", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);
        (prismaMock.product.findUnique as any).mockResolvedValue(null);

        const req = {
            user: { userId: 1 },
            params: { productId: "1" },
        } as any;

        const res = mockRes();

        await controller.deleteFavorite(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    it("deletes favorite", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);
        (prismaMock.product.findUnique as any).mockResolvedValue({ id: 1 });

        (prismaMock.userFavorite.delete as any).mockResolvedValue({});

        const req = {
            user: { userId: 1 },
            params: { productId: "1" },
        } as any;

        const res = mockRes();

        await controller.deleteFavorite(req, res);

        expect(prismaMock.userFavorite.delete).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(204);
    });
});