import { describe, it, expect, vi, beforeEach } from "vitest";
import * as controller from "../controllers/products.controller";
import prisma from "../prisma/prismaClient";

// ─────────────────────────────────────────────────────────────
// mocks
// ─────────────────────────────────────────────────────────────

const prismaMock = vi.hoisted(() => {
    return {
        product: {
            findMany: vi.fn(),
            create: vi.fn(),
            findUnique: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
        },
        productVariant: {
            findMany: vi.fn(),
            create: vi.fn(),
            findUnique: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
        },
    };
});

vi.mock("../prisma/prismaClient", () => ({
    default: prismaMock,
}));

vi.mock("../src/utils/logger", () => ({
    logger: {
        info: vi.fn(),
        error: vi.fn(),
    },
}));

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
// PRODUCTS
// ─────────────────────────────────────────────────────────────

describe("Products Controller", () => {
    beforeEach(() => vi.clearAllMocks());

    it("listProducts returns products", async () => {
        (prisma.product.findMany as any).mockResolvedValue([{ id: 1 }]);

        const res = mockRes();

        await controller.listProducts({} as any, res);

        expect(prisma.product.findMany).toHaveBeenCalledOnce();
        expect(res.json).toHaveBeenCalledWith([{ id: 1 }]);
    });

    it("createProduct returns 400 if invalid basePrice", async () => {
        const req = {
            body: { name: "Test", basePrice: -1 },
        } as any;

        const res = mockRes();

        await controller.createProduct(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("createProduct creates product", async () => {
        (prisma.product.create as any).mockResolvedValue({
            id: 1,
            name: "Test",
        });

        const req = {
            body: { name: "Test", basePrice: 10 },
        } as any;

        const res = mockRes();

        await controller.createProduct(req, res);

        expect(prisma.product.create).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(201);
    });

    it("getProduct returns 404 if missing", async () => {
        (prisma.product.findUnique as any).mockResolvedValue(null);

        const req = { params: { id: "1" } } as any;
        const res = mockRes();

        await controller.getProduct(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    it("updateProduct returns 400 if no fields", async () => {
        const req = { params: { id: "1" }, body: {} } as any;
        const res = mockRes();

        await controller.updateProduct(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("deleteProduct deletes product", async () => {
        (prisma.product.delete as any).mockResolvedValue({});

        const req = { params: { id: "1" } } as any;
        const res = mockRes();

        await controller.deleteProduct(req, res);

        expect(prisma.product.delete).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(204);
    });
});

// ─────────────────────────────────────────────────────────────
// VARIANTS
// ─────────────────────────────────────────────────────────────

describe("Variants Controller", () => {
    beforeEach(() => vi.clearAllMocks());

    it("listVariants returns variants", async () => {
        (prisma.product.findUnique as any).mockResolvedValue({ id: 1 });
        (prisma.productVariant.findMany as any).mockResolvedValue([{ id: 1 }]);

        const req = { params: { productId: "1" } } as any;
        const res = mockRes();

        await controller.listVariants(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toBeDefined();
    });

    it("createVariant returns 400 if invalid price", async () => {
        const req = {
            params: { productId: "1" },
            body: { name: "v1", price: -1 },
        } as any;

        const res = mockRes();

        await controller.createVariant(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("createVariant creates variant", async () => {
        (prisma.product.findUnique as any).mockResolvedValue({ id: 1 });
        (prisma.productVariant.findUnique as any).mockResolvedValue(null);
        (prisma.productVariant.create as any).mockResolvedValue({ id: 1 });

        const req = {
            params: { productId: "1" },
            body: { name: "v1", price: 10 },
        } as any;

        const res = mockRes();

        await controller.createVariant(req, res);

        expect(prisma.productVariant.create).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(201);
    });

    it("updateVariant returns 400 if no fields", async () => {
        const req = { params: { id: "1" }, body: {} } as any;
        const res = mockRes();

        await controller.updateVariant(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("deleteVariant deletes variant", async () => {
        (prisma.productVariant.findUnique as any).mockResolvedValue({
            id: 1,
            productId: 1,
        });
        (prisma.productVariant.delete as any).mockResolvedValue({});

        const req = {
            params: { productId: "1", id: "1" },
        } as any;

        const res = mockRes();

        await controller.deleteVariant(req, res);

        expect(prisma.productVariant.delete).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(204);
    });
});