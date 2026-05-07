# Laser-Cut Products Shop — Backend

REST API backend pro e-shop prodávající laserově řezané produkty. Studentský projekt předmětu *Web Backend* (DVOP ZP 2025–2026).

---

## Obsah

- [Co aplikace dělá](#co-aplikace-dělá)
- [Architektura](#architektura)
- [Datový model](#datový-model)
- [API přehled](#api-přehled)
- [Autentizace a autorizace](#autentizace-a-autorizace)
- [Vývoj (development)](#vývoj-development)
- [Testování](#testování)
- [Nasazení (deployment)](#nasazení-deployment)
- [Rozšiřování aplikace](#rozšiřování-aplikace)
- [Bezpečnost](#bezpečnost)

---

## Co aplikace dělá

Backend poskytuje JSON REST API pro e-shop s laserově řezanými výrobky. Zahrnuje:

- **Správu produktů** — produkty s variantami (různé velikosti, materiály, …) a kategoriemi
- **Uživatelské účty** — registrace, přihlášení (JWT cookie), správa profilu
- **Objednávky** — tvorba objednávek, přidávání položek, správa stavů (`pending → paid → shipped`)
- **Oblíbené produkty** — každý uživatel si může uložit oblíbené produkty
- **Role** — `user` a `admin`; admin spravuje produkty, kategorie, objednávky a uživatele
- **Swagger UI** — interaktivní dokumentace API na `/open-api/`
- **Jednoduchý TUI klient** — terminálové rozhraní v `client/tui.ts`

---

## Architektura

```
dvop-zp-2025-2026-jozif/
├── src/
│   ├── index.ts              # Vstupní bod — Express app, middleware, routy
│   └── utils/
│       ├── logger.ts         # Jednoduchý logger
│       └── validation.ts     # Sanitizace a validace vstupů
├── controllers/              # Business logika (jeden soubor = jedna doména)
│   ├── auth.controller.ts
│   ├── categories.controller.ts
│   ├── favorites.controller.ts
│   ├── orders.controller.ts
│   ├── products.controller.ts
│   └── users.controller.ts
├── routes/                   # Express routery (mapují URL → controller)
│   ├── auth.routes.ts
│   ├── categories.routes.ts
│   ├── favorites.routes.ts
│   ├── orders.routes.ts
│   ├── products.routes.ts
│   └── users.routes.ts
├── middlewares/
│   └── Auth.middleware.ts    # JWT ověření + kontrola role admin
├── prisma/
│   ├── schema.prisma         # Definice databázového schématu
│   ├── prismaClient.ts       # Singleton instance Prisma klienta
│   └── migrations/           # SQL migrace (auto-generované)
├── src/generated/prisma/     # Generovaný Prisma klient (negitovat, negituje se)
├── tests/                    # Vitest unit testy pro každý controller
├── client/
│   ├── index.html            # Jednoduchý web klient
│   └── tui.ts                # Terminálové rozhraní
├── docs/
│   └── openapi.yaml          # OpenAPI 3.0 specifikace (načítá Swagger UI)
├── .env                      # Lokální proměnné prostředí (není v gitu)
└── package.json
```

### Stack

| Vrstva | Technologie |
|--------|-------------|
| Runtime | Node.js + TypeScript (`tsx` pro dev, `tsc` pro build) |
| HTTP framework | Express 5 |
| ORM / DB | Prisma + PostgreSQL |
| Autentizace | JWT (cookie `httpOnly`) + bcrypt |
| Bezpečnost | Helmet, CORS, express-rate-limit, cookie-parser |
| Dokumentace | Swagger UI + YAML (`docs/openapi.yaml`) |
| Testy | Vitest |

---

## Datový model

```
User
  id, email (unique), password (bcrypt), role (user|admin)
  → orders[], favoritedBy[]

Product
  id, name (unique), description?, basePrice (Decimal)
  → variants[], categories[], favorites[]

ProductVariant
  id, name (unique), price (Decimal), productId
  → orderItems[]

Category
  id, name (unique)
  → products[] (přes ProductCategory)

ProductCategory          ← vazební tabulka M:N
  productId, categoryId  ← složený PK

Order
  id, status (pending|paid|shipped), createdAt, userId
  → items[]

OrderItem
  id, quantity, orderId, productVariantId

UserFavorite             ← vazební tabulka M:N
  userId, productId      ← složený PK
```

Schéma je v `prisma/schema.prisma`. Migrace se spravují přes Prisma CLI.

---

## API přehled

Základní URL: `http://localhost:3000`

| Prefix | Doména |
|--------|--------|
| `/auth` | Registrace, přihlášení, odhlášení |
| `/products` | Produkty a jejich varianty |
| `/categories` | Kategorie produktů |
| `/orders` | Objednávky a jejich položky |
| `/favorites` | Oblíbené produkty přihlášeného uživatele |
| `/users` | Správa uživatelů |
| `/open-api` | Swagger UI dokumentace |
| `/web` | Statický web klient |

Kompletní dokumentace všech endpointů je dostupná na **`/open-api/`** po spuštění serveru, nebo v souboru `docs/openapi.yaml`.

### Příklady

```bash
# Registrace
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"heslo123"}'

# Přihlášení (vrátí cookie `token`)
curl -c cookies.txt -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"heslo123"}'

# Výpis produktů (veřejný endpoint)
curl http://localhost:3000/products

# Vytvoření produktu (vyžaduje admin cookie)
curl -b cookies.txt -X POST http://localhost:3000/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Dřevěný rámeček","basePrice":299.99}'
```

---

## Autentizace a autorizace

- Přihlášení vrátí `httpOnly` cookie `token` s JWT platným **7 dní**.
- Middleware `authenticate` ověřuje cookie na chráněných endpointech.
- Middleware `requireAdmin` blokuje přístup uživatelům bez role `admin`.
- JWT payload obsahuje `{ userId, role }`.

### Kdo co smí

| Operace | user | admin |
|---------|------|-------|
| Číst produkty / kategorie | ✅ | ✅ |
| Vytvářet / upravovat / mazat produkty | ❌ | ✅ |
| Vytvářet / upravovat / mazat kategorie | ❌ | ✅ |
| Zobrazit vlastní objednávky | ✅ | ✅ |
| Zobrazit všechny objednávky | ❌ | ✅ |
| Měnit stav objednávky | ❌ | ✅ |
| Spravovat vlastní profil | ✅ | ✅ |
| Měnit roli uživatele | ❌ | ✅ |
| Prohlížet oblíbené jiného uživatele | ❌ | ✅ |

---

## Vývoj (development)

### Požadavky

- Node.js 20+
- PostgreSQL (lokálně nebo Docker)

### Nastavení

1. **Naklonování a instalace závislostí**

```bash
git clone https://github.com/SSPS-Cajthaml-Trainee/dvop-zp-2025-2026-jozif.git
cd dvop-zp-2025-2026-jozif
npm install
```

2. **Konfigurace prostředí**

Zkopírujte `.env` a upravte hodnoty:

```env
DATABASE_URL="postgresql://postgres:heslo@localhost:5433/lsrc-shop-db"
CLIENT_ORIGIN="http://localhost:3000/web/"
JWT_SECRET=<náhodný dlouhý řetězec>
```

> **Nikdy nekopírujte produkční JWT_SECRET do repozitáře.**

3. **Databáze — migrace**

```bash
# Vytvoření databáze a aplikace migrací
npx prisma migrate dev

# Generování Prisma klienta (po každé změně schema.prisma)
npx prisma generate
```

4. **Spuštění vývojového serveru**

```bash
npm run dev
# Server běží na http://localhost:3000
# Swagger UI: http://localhost:3000/open-api/
```

5. **Volitelně — TUI klient**

```bash
# V jiném terminálu (server musí běžet)
npx tsx client/tui.ts
```

### Vývojové skripty

| Příkaz | Popis |
|--------|-------|
| `npm run dev` | Dev server s hot-reload (`tsx watch`) |
| `npm run build` | Kompilace TypeScriptu do `dist/` |
| `npm start` | Spuštění zkompilované aplikace |
| `npm test` | Spuštění Vitest testů |
| `npx prisma studio` | GUI pro prohlížení databáze |
| `npx prisma migrate dev` | Vytvoření a aplikace nové migrace |
| `npx prisma generate` | Regenerace Prisma klienta |

---

## Testování

Testy jsou ve složce `tests/` a pokrývají každý controller. Spuštění:

```bash
npm test
```

Pro sledování změn:

```bash
npm test -- --watch
```

Testy používají Vitest a testují validaci vstupů, HTTP kódy odpovědí a správnost business logiky.

---

## Nasazení (deployment)

### Produkční build

```bash
npm run build
# Výstup v dist/
```

### Proměnné prostředí (produkce)

Nastavte tyto proměnné na serveru (ne v souboru `.env`):

```env
DATABASE_URL=postgresql://user:password@db-host:5432/lsrc-shop
CLIENT_ORIGIN=https://vas-frontend.cz
JWT_SECRET=<velmi dlouhý náhodný řetězec>
NODE_ENV=production
```

### Spuštění

```bash
node dist/index.js
```

### Docker (doporučeno)

Příklad `Dockerfile`:

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY dist/ ./dist/
COPY docs/ ./docs/
COPY client/ ./client/
CMD ["node", "dist/index.js"]
```

Před buildem spusťte `npm run build` a aplikujte migrace:

```bash
npx prisma migrate deploy
```

### Reverzní proxy (nginx)

Doporučujeme nasadit za nginx nebo Caddy, které zajistí HTTPS.

---

## Rozšiřování aplikace

### Přidání nového endpointu

1. **Controller** — přidejte nebo rozšiřte soubor v `controllers/`. Každá funkce přijímá `(req, res)` a komunikuje přes Prisma.

2. **Route** — zaregistrujte handler v příslušném souboru `routes/`. Přidejte middleware `authenticate` nebo `requireAdmin` podle potřeby.

3. **Pokud jde o novou doménu** — vytvořte `controllers/nova-domena.controller.ts` a `routes/nova-domena.routes.ts`, pak zaregistrujte router v `src/index.ts`:
   ```ts
   import novaDomenaRoutes from "../routes/nova-domena.routes.ts";
   app.use("/nova-domena", novaDomenaRoutes);
   ```

4. **Dokumentace** — přidejte nový path do `docs/openapi.yaml`.

5. **Testy** — přidejte testovací soubor do `tests/`.

### Změna databázového schématu

1. Upravte `prisma/schema.prisma`.
2. Spusťte `npx prisma migrate dev --name nazev_migrace`.
3. Prisma automaticky vygeneruje SQL migraci a aktualizuje klienta.

### Přidání nové role

1. Rozšiřte enum `Role` v `prisma/schema.prisma`.
2. Vytvořte nový middleware v `middlewares/Auth.middleware.ts` (vzor viz `requireAdmin`).
3. Aplikujte na příslušné routy.

---

## Bezpečnost

- Hesla jsou hashována bcryptem (cost factor 12).
- JWT tokeny jsou uloženy v `httpOnly` cookie (nelze číst JavaScriptem).
- Helmet nastavuje bezpečnostní HTTP hlavičky.
- Rate limiting: 100 požadavků / 15 minut.
- Vstupní data jsou sanitizována (`sanitizeString`) a validována.
- Unifikovaná chybová hlášení u přihlášení (prevence user-enumeration útoku).
- Velikost těla požadavku omezena na 100 KB.

### Poznámky pro produkci

- Nastavte `NODE_ENV=production` — zapne `secure` flag pro cookie (HTTPS only).
- Používejte silný, náhodně generovaný `JWT_SECRET` (minimálně 64 znaků).
- Nasaďte za HTTPS reverzní proxy.
- Soubor `SECURITY.md` obsahuje postup hlášení bezpečnostních zranitelností.