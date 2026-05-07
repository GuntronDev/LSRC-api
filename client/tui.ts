#!/usr/bin/env node
// Simple LSRC TUI — no dependencies, just Node.js built-ins
// Usage: node tui.js

import http from "http";
import readline from "readline";

const BASE = "http://localhost:3000";
let token: string | null = null;

// ── HTTP helper ──────────────────────────────────────────────────────────────
function request(method: string, path: string, body: object | null = null) {
  return new Promise((resolve) => {
    const bodyStr = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: "localhost",
      port: 3000,
      path,
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: "",
      } as Record<string, string | number>,
    };
    if (token) opts.headers["Authorization"] = "Bearer " + token;
    if (bodyStr) opts.headers["Content-Length"] = Buffer.byteLength(bodyStr);

    const req = http.request(opts, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => {
        try {
          console.log("Status:", res.statusCode);
          console.log(JSON.stringify(JSON.parse(data), null, 2));
        } catch {
          console.log(data);
        }
        rl.prompt();
      });
    });

    req.on("error", (e) => {
      console.log("Error:", e.message);
      rl.prompt();
    });

    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

// ── Command handler ──────────────────────────────────────────────────────────

async function handle(line: any) {
  const parts = line.trim().split(/\s+/);
  const cmd = parts[0];

  if (!cmd) return;

  if (cmd === "help") {
    console.log(`
Commands:
  login <email> <password>
  register <email> <password> [role]
  logout

  list products
  get product <id>
  create product <name> <basePrice>
  delete product <id>

  list variants <productId>
  create variant <productId> <name> <price>
  delete variant <productId> <variantId>

  list categories
  get category <id>
  create category <name>
  delete category <id>
  link <categoryId> <productId>
  unlink <categoryId> <productId>

  list orders
  get order <id>
  new order
  set status <orderId> <pending|paid|shipped>
  delete order <id>

  list items <orderId>
  add item <orderId> <variantId> <qty>
  remove item <orderId> <itemId>

  list favorites
  add favorite <productId>
  remove favorite <productId>

  get user <id>

  exit
    `);
    return;
  }

  if (cmd === "exit") process.exit(0);

  if (cmd === "logout") {
    token = null;
    console.log("Logged out");
    return;
  }

  // AUTH
  if (cmd === "login") {
    const res = await new Promise<{
      status: number;
      data: any;
      error?: string;
    }>((resolve) => {
      const body = JSON.stringify({ email: parts[1], password: parts[2] });
      const opts = {
        hostname: "localhost",
        port: 3000,
        path: "/auth/login",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
        },
      };
      const req = http.request(opts, (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () =>
          resolve({ status: res.statusCode ?? 0, data: JSON.parse(data) }),
        );
      });
      req.on("error", (e) =>
        resolve({ status: 0, data: null, error: e.message }),
      );
      req.write(body);
      req.end();
    });
    if (res.data?.token) {
      token = res.data.token;
      console.log(
        "Logged in as",
        res.data.user.email,
        "[" + res.data.user.role + "]",
      );
    } else {
      console.log("Failed:", res.data?.error || "unknown error");
    }
    return;
  }

  if (cmd === "register") {
    await request("POST", "/auth/register", {
      email: parts[1],
      password: parts[2],
      role: parts[3] || "user",
    });
    return;
  }

  // PRODUCTS
  if (cmd === "list" && parts[1] === "products") {
    await request(
      "GET",
      "/products" + (parts[2] ? "?categoryId=" + parts[2] : ""),
    );
    return;
  }
  if (cmd === "get" && parts[1] === "product") {
    await request("GET", "/products/" + parts[2]);
    return;
  }
  if (cmd === "create" && parts[1] === "product") {
    await request("POST", "/products", {
      name: parts[2],
      basePrice: parseFloat(parts[3]),
    });
    return;
  }
  if (cmd === "delete" && parts[1] === "product") {
    await request("DELETE", "/products/" + parts[2]);
    return;
  }

  // VARIANTS
  if (cmd === "list" && parts[1] === "variants") {
    await request("GET", "/products/" + parts[2] + "/variants");
    return;
  }
  if (cmd === "create" && parts[1] === "variant") {
    await request("POST", "/products/" + parts[2] + "/variants", {
      name: parts[3],
      price: parseFloat(parts[4]),
    });
    return;
  }
  if (cmd === "delete" && parts[1] === "variant") {
    await request("DELETE", "/products/" + parts[2] + "/variants/" + parts[3]);
    return;
  }

  // CATEGORIES
  if (cmd === "list" && parts[1] === "categories") {
    await request("GET", "/categories");
    return;
  }
  if (cmd === "get" && parts[1] === "category") {
    await request("GET", "/categories/" + parts[2]);
    return;
  }
  if (cmd === "create" && parts[1] === "category") {
    await request("POST", "/categories", { name: parts[2] });
    return;
  }
  if (cmd === "delete" && parts[1] === "category") {
    await request("DELETE", "/categories/" + parts[2]);
    return;
  }
  if (cmd === "link") {
    await request("POST", "/categories/" + parts[1] + "/products/" + parts[2]);
    return;
  }
  if (cmd === "unlink") {
    await request(
      "DELETE",
      "/categories/" + parts[1] + "/products/" + parts[2],
    );
    return;
  }

  // ORDERS
  if (cmd === "list" && parts[1] === "orders") {
    await request("GET", "/orders");
    return;
  }
  if (cmd === "get" && parts[1] === "order") {
    await request("GET", "/orders/" + parts[2]);
    return;
  }
  if (cmd === "new" && parts[1] === "order") {
    await request("POST", "/orders", {});
    return;
  }
  if (cmd === "set" && parts[1] === "status") {
    await request("PUT", "/orders/" + parts[2], { status: parts[3] });
    return;
  }
  if (cmd === "delete" && parts[1] === "order") {
    await request("DELETE", "/orders/" + parts[2]);
    return;
  }

  // ORDER ITEMS
  if (cmd === "list" && parts[1] === "items") {
    await request("GET", "/orders/" + parts[2] + "/items");
    return;
  }
  if (cmd === "add" && parts[1] === "item") {
    await request("POST", "/orders/" + parts[2] + "/items", {
      product_variant_id: parseInt(parts[3]),
      quantity: parseInt(parts[4]),
    });
    return;
  }
  if (cmd === "remove" && parts[1] === "item") {
    await request("DELETE", "/orders/" + parts[2] + "/items/" + parts[3]);
    return;
  }

  // FAVORITES
  if (cmd === "list" && parts[1] === "favorites") {
    await request("GET", "/favorites");
    return;
  }
  if (cmd === "add" && parts[1] === "favorite") {
    await request("POST", "/favorites/" + parts[2]);
    return;
  }
  if (cmd === "remove" && parts[1] === "favorite") {
    await request("DELETE", "/favorites/" + parts[2]);
    return;
  }

  // USERS
  if (cmd === "get" && parts[1] === "user") {
    await request("GET", "/users/" + parts[2]);
    return;
  }

  console.log("Unknown command. Type 'help' for a list.");
}

// ── REPL ─────────────────────────────────────────────────────────────────────
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  prompt: "lsrc> ",
});

console.log("LSRC client — type 'help' for commands");
rl.prompt();

rl.on("line", async (line) => {
  await handle(line);
  rl.prompt();
});

rl.on("close", () => process.exit(0));
