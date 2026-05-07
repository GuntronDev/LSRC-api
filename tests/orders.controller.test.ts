import { describe, it, expect, vi, beforeEach } from "vitest";

// ─────────────────────────────────────────────────────────────
// mocks
// ─────────────────────────────────────────────────────────────

const prismaMock = vi.hoisted(() => ({
    order: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
    },
    orderItem: {
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
    },
    productVariant: {
        findUnique: vi.fn(),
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

const controller = await import("../controllers/orders.controller.ts");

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
// ORDERS
// ─────────────────────────────────────────────────────────────

describe("Orders Controller - core", () => {
    beforeEach(() => vi.clearAllMocks());

    it("getAllOrders returns orders", async () => {
        (prismaMock.order.findMany as any).mockResolvedValue([{ id: 1 }]);

        const res = mockRes();

        await controller.getAllOrders({} as any, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalled();
    });

    it("listUserOrders returns user orders", async () => {
        (prismaMock.order.findMany as any).mockResolvedValue([{ id: 1 }]);

        const req = { user: { userId: 1 } } as any;
        const res = mockRes();

        await controller.listUserOrders(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
    });

    it("createOrder creates order", async () => {
        (prismaMock.order.create as any).mockResolvedValue({ id: 1 });

        const req = { user: { userId: 1 } } as any;
        const res = mockRes();

        await controller.createOrder(req, res);

        expect(prismaMock.order.create).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(201);
    });

    it("getOrder returns 400 invalid id", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(null);

        const req = { params: { id: "x" }, user: { role: "user", userId: 1 } } as any;
        const res = mockRes();

        await controller.getOrder(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("getOrder returns 404", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);
        (prismaMock.order.findUnique as any).mockResolvedValue(null);

        const req = { params: { id: "1" }, user: { role: "admin", userId: 1 } } as any;
        const res = mockRes();

        await controller.getOrder(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    it("getOrder denies access", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);

        (prismaMock.order.findUnique as any).mockResolvedValue({
            id: 1,
            userId: 2,
        });

        const req = { params: { id: "1" }, user: { role: "user", userId: 1 } } as any;
        const res = mockRes();

        await controller.getOrder(req, res);

        expect(res.status).toHaveBeenCalledWith(403);
    });

    it("updateOrderStatus updates", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);

        (prismaMock.order.findUnique as any).mockResolvedValue({ id: 1 });

        (prismaMock.order.update as any).mockResolvedValue({
            id: 1,
            status: "paid",
        });

        const req = { params: { id: "1" }, body: { status: "paid" } } as any;
        const res = mockRes();

        await controller.updateOrderStatus(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
    });

    it("deleteOrder deletes", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);

        (prismaMock.order.findUnique as any).mockResolvedValue({ id: 1 });

        const req = { params: { id: "1" } } as any;
        const res = mockRes();

        await controller.deleteOrder(req, res);

        expect(prismaMock.order.delete).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(204);
    });
});

// ─────────────────────────────────────────────────────────────
// ORDER ITEMS
// ─────────────────────────────────────────────────────────────

describe("Orders Controller - items", () => {
    beforeEach(() => vi.clearAllMocks());

    it("listOrderItems returns items", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);

        (prismaMock.order.findUnique as any).mockResolvedValue({
            id: 1,
            userId: 1,
            items: [],
        });

        const req = { params: { orderId: "1" }, user: { role: "user", userId: 1 } } as any;
        const res = mockRes();

        await controller.listOrderItems(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
    });

    it("addOrderItem returns 400 invalid productVariantId", async () => {
        (validationMock.parsePositiveInt as any)
            .mockReturnValueOnce(1)
            .mockReturnValueOnce(null);

        const req = {
            params: { orderId: "1" },
            body: { productVariantId: "x", quantity: 1 },
            user: { role: "admin", userId: 1 },
        } as any;

        const res = mockRes();

        await controller.addOrderItem(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    it("addOrderItem creates item", async () => {
        (validationMock.parsePositiveInt as any)
            .mockReturnValueOnce(1)
            .mockReturnValueOnce(2)
            .mockReturnValueOnce(1);

        (prismaMock.order.findUnique as any).mockResolvedValue({
            id: 1,
            userId: 1,
            status: "pending",
        });

        (prismaMock.productVariant.findUnique as any).mockResolvedValue({
            id: 2,
        });

        (prismaMock.orderItem.create as any).mockResolvedValue({
            id: 1,
        });

        const req = {
            params: { orderId: "1" },
            body: { productVariantId: 2, quantity: 1 },
            user: { role: "user", userId: 1 },
        } as any;

        const res = mockRes();

        await controller.addOrderItem(req, res);

        expect(res.status).toHaveBeenCalledWith(201);
    });

    it("getOrderItem returns item", async () => {
        (validationMock.parsePositiveInt as any).mockReturnValue(1);

        (prismaMock.orderItem.findUnique as any).mockResolvedValue({
            id: 1,
            orderId: 1,
        });

        (prismaMock.order.findUnique as any).mockResolvedValue({
            id: 1,
            userId: 1,
        });

        const req = {
            params: { id: "1" },
            user: { role: "user", userId: 1 },
        } as any;

        const res = mockRes();

        await controller.getOrderItem(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
    });

    it("updateOrderItem updates item", async () => {
        (validationMock.parsePositiveInt as any)
            .mockReturnValueOnce(1)
            .mockReturnValueOnce(1);

        (prismaMock.order.findUnique as any).mockResolvedValue({ id: 1 });

        (prismaMock.orderItem.update as any).mockResolvedValue({
            id: 1,
        });

        const req = {
            params: { orderId: "1", id: "1" },
            body: { quantity: 2 },
        } as any;

        const res = mockRes();

        await controller.updateOrderItem(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
    });

    it("deleteOrderItem deletes item", async () => {
        (validationMock.parsePositiveInt as any)
            .mockReturnValueOnce(1)
            .mockReturnValueOnce(1);

        (prismaMock.order.findUnique as any).mockResolvedValue({
            id: 1,
            userId: 1,
            status: "pending",
        });

        const req = {
            params: { orderId: "1", id: "1" },
            user: { role: "user", userId: 1 },
        } as any;

        const res = mockRes();

        await controller.deleteOrderItem(req, res);

        expect(prismaMock.orderItem.delete).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(204);
    });
});