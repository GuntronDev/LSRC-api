import { describe, expect, it } from "vitest";

/**
 * Unit tests for src/utils/validation.ts
 *
 * Run with: npx jest (or your configured test runner)
 */
import {
    sanitizeString,
    parsePositiveInt,
    parsePositiveDecimal,
    isValidEmail,
    isValidPassword,
} from "../src/utils/validation.ts";

// ─── sanitizeString ────────────────────────────────────────────────────────────
describe("sanitizeString", () => {
    it("strips HTML tags (leaves text content between tags)", () => {
        expect(sanitizeString("<script>alert(1)</script>Hello")).toBe("alert(1)Hello");
    });

    it("trims whitespace", () => {
        expect(sanitizeString("  hello  ")).toBe("hello");
    });

    it("returns empty string for non-string input", () => {
        expect(sanitizeString(123 as unknown as string)).toBe("");
        expect(sanitizeString(null as unknown as string)).toBe("");
    });

    it("leaves clean strings unchanged", () => {
        expect(sanitizeString("Normal text")).toBe("Normal text");
    });

    it("removes nested tags", () => {
        expect(sanitizeString("<b><i>text</i></b>")).toBe("text");
    });
});

// ─── parsePositiveInt ─────────────────────────────────────────────────────────
describe("parsePositiveInt", () => {
    it("parses a positive integer string", () => {
        expect(parsePositiveInt("5")).toBe(5);
    });

    it("parses a positive integer number", () => {
        expect(parsePositiveInt(10)).toBe(10);
    });

    it("returns null for zero", () => {
        expect(parsePositiveInt(0)).toBeNull();
    });

    it("returns null for negative numbers", () => {
        expect(parsePositiveInt(-3)).toBeNull();
    });

    it("returns null for non-numeric strings", () => {
        expect(parsePositiveInt("abc")).toBeNull();
    });

    it("returns null for undefined", () => {
        expect(parsePositiveInt(undefined)).toBeNull();
    });

    it("truncates floats to int", () => {
        expect(parsePositiveInt("3.9")).toBe(3);
    });
});

// ─── parsePositiveDecimal ─────────────────────────────────────────────────────
describe("parsePositiveDecimal", () => {
    it("parses a positive float string", () => {
        expect(parsePositiveDecimal("9.99")).toBe(9.99);
    });

    it("returns null for zero", () => {
        expect(parsePositiveDecimal(0)).toBeNull();
    });

    it("returns null for negative values", () => {
        expect(parsePositiveDecimal(-1.5)).toBeNull();
    });

    it("returns null for NaN strings", () => {
        expect(parsePositiveDecimal("not-a-number")).toBeNull();
    });
});

// ─── isValidEmail ─────────────────────────────────────────────────────────────
describe("isValidEmail", () => {
    it("accepts a valid email", () => {
        expect(isValidEmail("user@example.com")).toBe(true);
    });

    it("accepts emails with subdomains", () => {
        expect(isValidEmail("user@mail.example.co.uk")).toBe(true);
    });

    it("rejects missing @", () => {
        expect(isValidEmail("userexample.com")).toBe(false);
    });

    it("rejects missing domain", () => {
        expect(isValidEmail("user@")).toBe(false);
    });

    it("rejects non-string input", () => {
        expect(isValidEmail(42)).toBe(false);
    });

    it("rejects empty string", () => {
        expect(isValidEmail("")).toBe(false);
    });

    it("rejects email with spaces", () => {
        expect(isValidEmail("user @example.com")).toBe(false);
    });
});

// ─── isValidPassword ──────────────────────────────────────────────────────────
describe("isValidPassword", () => {
    it("accepts a password of exactly 8 characters", () => {
        expect(isValidPassword("12345678")).toBe(true);
    });

    it("accepts longer passwords", () => {
        expect(isValidPassword("supersecretpassword!")).toBe(true);
    });

    it("rejects passwords shorter than 8 characters", () => {
        expect(isValidPassword("short")).toBe(false);
    });

    it("rejects empty string", () => {
        expect(isValidPassword("")).toBe(false);
    });

    it("rejects non-string input", () => {
        expect(isValidPassword(12345678)).toBe(false);
    });
});