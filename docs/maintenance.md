# Database Management, Dependency Updates, and Long-Term Maintenance

This document supplements the README with practical information for administrators and developers responsible for running the application long-term.

---

## Database Management

### Migrations

The application uses **Prisma Migrate** — all schema changes must go through migrations; the database should never be modified manually.

```bash
# Development environment: create and apply a migration
npx prisma migrate dev --name change_description

# Production: apply only existing migrations (never create new ones)
npx prisma migrate deploy

# Check migration status (which are applied, which are pending)
npx prisma migrate status
```

> **Important:** In production, always run `prisma migrate deploy` before starting a new application version. The Docker CMD handles this automatically.

### Backups

Back up the database regularly using `pg_dump`:

```bash
# Manual backup
pg_dump -U lsrc -h localhost -d lsrc-shop-db -F c -f backup_$(date +%Y%m%d_%H%M).dump

# Restore from backup
pg_restore -U lsrc -h localhost -d lsrc-shop-db backup_20260507_1200.dump
```

**Production recommendations:**

* Set up automated daily backups (cron job or hosting provider functionality)
* Store backups off-server (S3, Backblaze B2)
* Test backup restoration on a staging instance at least once per month

### Viewing the Database

```bash
# Graphical interface (local/dev only)
npx prisma studio

# Direct access via psql
psql -U lsrc -d lsrc-shop-db
```

### Database Reset (Dev/Test Only!)

```bash
# DANGEROUS: deletes everything and recreates the database
npx prisma migrate reset
```

### Performance Tips

* `Product` and `Order` tables will likely become the largest — add indexes as the application scales:

  ```sql
  CREATE INDEX ON "Order"("userId");
  CREATE INDEX ON "OrderItem"("orderId");
  CREATE INDEX ON "ProductVariant"("productId");
  ```

* Monitor slow queries using the `pg_stat_statements` extension in PostgreSQL

* Run `ANALYZE` / `VACUUM` regularly (PostgreSQL handles this automatically, but manual execution may help with older datasets)

---

## Dependency Updates

### Regular Checks

```bash
# Show outdated packages
npm outdated

# Interactive upgrade assistant
npx npm-check-updates -i

# Update everything at once (WARNING — test thoroughly afterward!)
npx npm-check-updates -u && npm install
```

### Things to Watch Out For

| Package                     | Update Risk                                                                       |
| --------------------------- | --------------------------------------------------------------------------------- |
| `prisma` + `@prisma/client` | Always update together (same version). Run `npx prisma generate` after updating.  |
| `express`                   | Express 5 is still in beta — monitor breaking changes.                            |
| `jsonwebtoken`              | Check whether the API or default algorithm has changed.                           |
| `bcryptjs`                  | Apply security updates promptly.                                                  |
| `helmet`                    | New versions may introduce or modify default headers — test client compatibility. |

### Security Audit

```bash
# Check for known vulnerabilities
npm audit

# Automatically fix security issues (where possible)
npm audit fix
```

**Recommendation:** Run `npm audit` at least once per month, or enable GitHub Dependabot (automatically opens PRs for security updates).

### After Every Update

1. `npm install` — update `node_modules` and `package-lock.json`
2. `npx prisma generate` — if the Prisma version changed
3. `npm run build` — verify TypeScript compiles successfully
4. `npm test` — ensure tests pass
5. Manually test critical endpoints (auth, products, orders)

---

## Long-Term Maintenance — Things to Watch

### Security

* **JWT_SECRET** — never change it without a transition period. Changing it immediately invalidates all active sessions (all users will be logged out).
* **Cookie secure flag** — production must run over HTTPS; otherwise `NODE_ENV=production` sets `secure: true`, and cookies will not work over HTTP.
* **Rate limiting** — currently set to 100 requests per 15 minutes per IP. If you have many legitimate users behind NAT/proxy, consider increasing limits or switching to user-based rate limiting.
* **Database backups** — see the Backups section above.

### Monitoring

Minimum recommended production monitoring:

* **Uptime monitoring** — UptimeRobot (free), BetterUptime, etc. — monitor `/open-api/` availability
* **Logs** — review logs at least once per week and monitor for 5xx errors
* **Disk space** — PostgreSQL data and logs may grow over time

### Scaling

The application is **single-instance** (one Node.js process). Under higher load:

* Add nginx as a reverse proxy with static file caching
* Increase the number of instances (but configure Prisma connection pooling — add `?connection_limit=5` to `DATABASE_URL`)
* Consider Redis for session storage / caching

### PostgreSQL Version

The application is tested with PostgreSQL 16. When upgrading the database:

1. Create a backup (`pg_dump`)
2. Start the new PostgreSQL version
3. Restore the backup (`pg_restore`)
4. Verify functionality (`npx prisma migrate status`)

### Node.js Version

The application requires Node.js 20+. Node.js LTS releases are supported for approximately 3 years. Monitor Node.js release schedules and upgrade before LTS end-of-life.

---

## Production Deployment Checklist

* [ ] `NODE_ENV=production` is set
* [ ] `JWT_SECRET` is a random string with at least 64 characters (never committed in `.env`)
* [ ] `DATABASE_URL` points to the production database
* [ ] HTTPS is configured (nginx/Caddy/hosting provider)
* [ ] `CLIENT_ORIGIN` matches the actual frontend URL
* [ ] Database backups are configured
* [ ] `npm audit` reports no critical vulnerabilities
* [ ] `npx prisma migrate deploy` has been executed
* [ ] Uptime monitoring is configured


## Database Relationships and Data Model

The database uses a **relational structure** with PostgreSQL and Prisma ORM. Understanding relationships is important before modifying the schema or writing queries.

### Entity Relationships Overview

```text
User
 ├── Orders (1:N)
 └── Favorites (M:N with Product)

Product
 ├── Variants (1:N)
 ├── Categories (M:N)
 └── Favorited by Users (M:N)

Order
 └── OrderItems (1:N)

ProductVariant
 └── OrderItems (1:N)
```

### User → Order (One-to-Many)

One user can have many orders.

```prisma
model User {
  orders Order[]
}

model Order {
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  userId Int
}
```

**How it works:**

* A single `User` can own multiple `Order` records.
* Every `Order` belongs to exactly one `User`.
* `onDelete: Cascade` means deleting a user automatically deletes all their orders.

Example:

```text
User(id=1)
 ├── Order(id=100)
 ├── Order(id=101)
 └── Order(id=102)
```

### Product → ProductVariant (One-to-Many)

A product can have multiple variants.

Example:

* Product: **T-Shirt**

  * Small — €20
  * Medium — €22
  * Large — €25

```prisma
model Product {
  variants ProductVariant[]
}

model ProductVariant {
  product Product @relation(fields: [productId], references: [id], onDelete: Cascade)
  productId Int
}
```

**How it works:**

* One `Product` can have many `ProductVariant` records.
* Every variant belongs to exactly one product.
* Deleting a product deletes all variants automatically (`Cascade`).

### Product ↔ Category (Many-to-Many)

Products and categories are connected through a **junction table** (`ProductCategory`).

```prisma
model ProductCategory {
  productId Int
  categoryId Int

  @@id([productId, categoryId])
}
```

Example:

```text
Product: Gaming Laptop
 ├── Electronics
 ├── Computers
 └── Gaming
```

Why a join table?

Because:

* One product can belong to many categories
* One category can contain many products

This is a classic **many-to-many relationship**.

The composite key:

```prisma
@@id([productId, categoryId])
```

prevents duplicate relationships.

This means:

```text
(productId=5, categoryId=2)
```

can only exist once.

### User ↔ Product Favorites (Many-to-Many)

Favorites also use a junction table (`UserFavorite`).

```prisma
model UserFavorite {
  userId Int
  productId Int

  @@id([userId, productId])
}
```

**How it works:**

* One user can favorite many products.
* One product can be favorited by many users.
* Duplicate favorites are impossible because of the composite primary key.

Example:

```text
User A
 ├── Product 1
 ├── Product 2

User B
 └── Product 1
```

### Order → OrderItem (One-to-Many)

Orders contain items.

```prisma
model Order {
  items OrderItem[]
}
```

```prisma
model OrderItem {
  order Order @relation(fields: [orderId], references: [id], onDelete: Cascade)
}
```

**How it works:**

* One order can contain multiple items.
* Every item belongs to exactly one order.
* Deleting an order deletes its items automatically.

Example:

```text
Order #100
 ├── Variant: Red Shirt ×2
 ├── Variant: Blue Shirt ×1
```

### OrderItem → ProductVariant (Many-to-One)

Each order item references a specific product variant.

```prisma
productVariant ProductVariant
  @relation(fields: [productVariantId], references: [id], onDelete: Restrict)
```

**Important:** `onDelete: Restrict`

This means:

* You **cannot delete a product variant** if it exists in an order.
* This preserves historical order integrity.

Without this rule, old orders could break after product deletion.

### Cascade vs Restrict

The schema uses two deletion strategies:

#### `Cascade`

Deleting the parent automatically deletes related records.

Used for:

* `User → Order`
* `Product → Variant`
* `Order → OrderItem`
* Junction tables (`Favorites`, `Categories`)

Example:

```text
Delete Product #10
    ↓
Deletes all ProductVariants
    ↓
Deletes ProductCategory links
```

#### `Restrict`

Prevents deletion when related data exists.

Used for:

* `OrderItem → ProductVariant`

Example:

```text
Variant exists in OrderItem
    ↓
Delete blocked
```

This protects historical order data.

### Querying Relationships in Prisma

Example: fetch product with variants and categories:

```ts
const product = await prisma.product.findUnique({
  where: { id: 1 },
  include: {
    variants: true,
    categories: {
      include: {
        category: true,
      },
    },
  },
});
```

Example: fetch user with orders:

```ts
const user = await prisma.user.findUnique({
  where: { id: 1 },
  include: {
    orders: {
      include: {
        items: true,
      },
    },
  },
});
```

---

## Scaling the Application

The application currently runs as a **single-instance Node.js server**, which is sufficient for small to medium traffic.

As traffic grows, scale progressively rather than prematurely.

### Stage 1 — Small Production (0–1k daily users)

Recommended setup:

```text
nginx
   ↓
Node.js app
   ↓
PostgreSQL
```

Recommended improvements:

* Enable gzip/brotli compression in nginx
* Cache static assets
* Configure HTTPS
* Enable automatic backups
* Monitor CPU, RAM, and disk usage

No major architecture changes are needed at this stage.

### Stage 2 — Medium Scale (1k–10k daily users)

At higher traffic:

#### Run Multiple App Instances

Instead of:

```text
1 Node process
```

run:

```text
nginx load balancer
    ├── App Instance 1
    ├── App Instance 2
    └── App Instance 3
```

Use:

* Docker replicas
* PM2 cluster mode
* Kubernetes (optional)

#### Configure Prisma Connection Limits

Each Node instance creates DB connections.

Without limits, PostgreSQL can run out of connections.

Add to `DATABASE_URL`:

```env
DATABASE_URL="postgresql://user:password@localhost/db?connection_limit=5"
```

This prevents connection exhaustion.

#### Add Redis

Use Redis for:

* API response caching
* Frequently requested products
* Rate limiting storage
* Temporary sessions

Example:

```text
Client
   ↓
Redis cache
   ↓ (cache miss)
PostgreSQL
```

### Stage 3 — Large Scale (10k+ daily users)

For larger systems:

#### Add PostgreSQL Read Replicas

Separate reads from writes.

```text
Writes → Primary DB
Reads  → Replica DB
```

Useful for:

* Product listings
* Search
* Analytics
* Reporting

#### Introduce Background Jobs

Heavy operations should not run inside HTTP requests.

Move tasks to queues:

* Emails
* Payment processing
* Inventory sync
* Analytics

Popular tools:

* BullMQ
* RabbitMQ
* Redis queues

#### CDN for Assets

Move images/static assets to:

* Cloudflare
* BunnyCDN
* AWS CloudFront

This reduces server bandwidth usage.

