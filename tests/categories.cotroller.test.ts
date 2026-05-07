import { describe, it, expect, vi, beforeEach } from "vitest";

// ─────────────────────────────────────────────────────────────
// mocks
// ─────────────────────────────────────────────────────────────

const prismaMock = vi.hoisted(() => ({
    category: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
    },
    product: {
        findUnique: vi.fn(),
    },
    productCategory: {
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
    sanitizeString: vi.fn(),
    parsePositiveInt: vi.fn(),
}));

vi.mock("../src/utils/validation.ts", () => validationMock);

// ─────────────────────────────────────────────────────────────
// import controller AFTER mocks
// ─────────────────────────────────────────────────────────────

const controller = await import("../controllers/categories.controller.ts");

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
// LIST
// ─────────────────────────────────────────────────────────────

describe("Categories Controller - listCategories", () => {
    beforeEach(() => vi.clearAllMocks());

    it("returns categories", async () => {
        (prismaMock.category.findMany as any).mockResolvedValue([
            { id: 1, name: "Cat1" },
        ]);

        const req = {} as any;
        const res = mockRes();

        await controller.listCategories(req, res);

        expect(prismaMock.category.findMany).toHaveBeenCalledOnce();
        expect(res.json).toHaveBeenCalledWith([
            { id: 1, name: "Cat1" },
        ]);
    });

    it("handles error", async () => {
        (prismaMock.category.findMany as any).mockRejectedValue(
            new Error("fail")
        );

        const req = {} as any;
        const res = mockRes();

        await controller.listCategories(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });
});

// ─────────────────────────────────────────────────────────────
// GET
// ─────────────────────────────────────────────────────────────

describe("Categories Controller - getCategory", () => {
    beforeEach(() => vi.clearAllMocks());

    it("returns 400 if invalid id", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(null);

        const req = { params: { id: "x" } } as any;
        const res = mockRes();

        await controller.getCategory(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("returns 404 if not found", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);

        (prismaMock.category.findUnique as any).mockResolvedValue(null);

        const req = { params: { id: "1" } } as any;
        const res = mockRes();

        await controller.getCategory(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    it("returns category", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);

        (prismaMock.category.findUnique as any).mockResolvedValue({
            id: 1,
            name: "Cat",
        });

        const req = { params: { id: "1" } } as any;
        const res = mockRes();

        await controller.getCategory(req, res);

        expect(res.json).toHaveBeenCalled();
    });
});

// ─────────────────────────────────────────────────────────────
// CREATE
// ─────────────────────────────────────────────────────────────

describe("Categories Controller - createCategory", () => {
    beforeEach(() => vi.clearAllMocks());

    it("returns 400 if no name", async () => {
        (validationMock.sanitizeString as any).mockReturnValue("");

        const req = { body: { name: "" } } as any;
        const res = mockRes();

        await controller.createCategory(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("creates category", async () => {
        (validationMock.sanitizeString as any).mockReturnValue("Books");

        (prismaMock.category.create as any).mockResolvedValue({
            id: 1,
            name: "Books",
        });

        const req = { body: { name: "Books" } } as any;
        const res = mockRes();

        await controller.createCategory(req, res);

        expect(prismaMock.category.create).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(201);
    });

    it("handles error", async () => {
        (validationMock.sanitizeString as any).mockReturnValue("Books");

        (prismaMock.category.create as any).mockRejectedValue(
            new Error("fail")
        );

        const req = { body: { name: "Books" } } as any;
        const res = mockRes();

        await controller.createCategory(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });
});

// ─────────────────────────────────────────────────────────────
// UPDATE
// ─────────────────────────────────────────────────────────────

describe("Categories Controller - updateCategory", () => {
    beforeEach(() => vi.clearAllMocks());

    it("returns 400 if invalid id", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(null);

        const req = { params: { id: "x" }, body: { name: "A" } } as any;
        const res = mockRes();

        await controller.updateCategory(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("returns 404 if not found", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);
        (validationMock.sanitizeString as any).mockReturnValue("A");

        (prismaMock.category.findUnique as any).mockResolvedValue(null);

        const req = { params: { id: "1" }, body: { name: "A" } } as any;
        const res = mockRes();

        await controller.updateCategory(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    it("updates category", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);
        (validationMock.sanitizeString as any).mockReturnValue("Updated");

        (prismaMock.category.findUnique as any).mockResolvedValue({
            id: 1,
        });

        (prismaMock.category.update as any).mockResolvedValue({
            id: 1,
            name: "Updated",
        });

        const req = { params: { id: "1" }, body: { name: "Updated" } } as any;
        const res = mockRes();

        await controller.updateCategory(req, res);

        expect(prismaMock.category.update).toHaveBeenCalled();
        expect(res.json).toHaveBeenCalled();
    });
});

// ─────────────────────────────────────────────────────────────
// DELETE
// ─────────────────────────────────────────────────────────────

describe("Categories Controller - deleteCategory", () => {
    beforeEach(() => vi.clearAllMocks());

    it("returns 404 if not found", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);

        (prismaMock.category.findUnique as any).mockResolvedValue(null);

        const req = { params: { id: "1" } } as any;
        const res = mockRes();

        await controller.deleteCategory(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    it("deletes category", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);

        (prismaMock.category.findUnique as any).mockResolvedValue({ id: 1 });

        const req = { params: { id: "1" } } as any;
        const res = mockRes();

        await controller.deleteCategory(req, res);

        expect(prismaMock.category.delete).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(204);
    });
});

// ─────────────────────────────────────────────────────────────
// ADD PRODUCT
// ─────────────────────────────────────────────────────────────

describe("Categories Controller - addProductToCategory", () => {
    beforeEach(() => vi.clearAllMocks());

    it("returns 400 for invalid ids", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(null);

        const req = { params: {} } as any;
        const res = mockRes();

        await controller.addProductToCategory(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("creates relation", async () => {
        (validationMock.parsePositiveInt as any)
            .mockReturnValueOnce(1)
            .mockReturnValueOnce(2);

        (prismaMock.category.findUnique as any).mockResolvedValue({ id: 1 });
        (prismaMock.product.findUnique as any).mockResolvedValue({ id: 2 });

        (prismaMock.productCategory.create as any).mockResolvedValue({
            categoryId: 1,
            productId: 2,
        });

        const req = {
            params: { categoryId: "1", productId: "2" },
        } as any;

        const res = mockRes();

        await controller.addProductToCategory(req, res);

        expect(prismaMock.productCategory.create).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(201);
    });
});

// ─────────────────────────────────────────────────────────────
// REMOVE PRODUCT
// ─────────────────────────────────────────────────────────────

describe("Categories Controller - removeProductFromCategory", () => {
    beforeEach(() => vi.clearAllMocks());

    it("returns 400 for invalid ids", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(null);

        const req = { params: {} } as any;
        const res = mockRes();

        await controller.removeProductFromCategory(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("deletes relation", async () => {
        (validationMock.parsePositiveInt as any)
            .mockReturnValueOnce(1)
            .mockReturnValueOnce(2);

        (prismaMock.productCategory.delete as any).mockResolvedValue({});

        const req = {
            params: { categoryId: "1", productId: "2" },
        } as any;

        const res = mockRes();

        await controller.removeProductFromCategory(req, res);

        expect(prismaMock.productCategory.delete).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(204);
    });
});