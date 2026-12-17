# EventNest – Event Management System

A full-stack event marketplace with three roles. **Users** browse event vendors (catering, florists, decoration, lighting), order services and manage a guest list. **Vendors** list products and process orders. **Admins** manage everyone.

**Live demo:** https://eventnest-planner.vercel.app

| Demo account | Email | Password |
| --- | --- | --- |
| Shopper | `demo.user@eventnest.test` | `demo1234` |
| Vendor | `demo.vendor@eventnest.test` | `demo1234` |

The login page also has one-click demo buttons. All vendors and products are sample data, and no real payment is taken.

## Screenshots

| Login | Admin dashboard |
| --- | --- |
| ![Login page](loginPage.png) | ![Admin dashboard](AdminPage.png) |

## Features

**Users**
- Browse vendors by category, or search all products with sorting by price, name or newest
- Cart that survives a page refresh, with quantity controls and per-vendor grouping
- Checkout with address and pin code validation, Cash on Delivery or UPI
- My Orders with a step-by-step progress tracker, status filters, and cancel while the order is still pending
- Guest List: add guests, track RSVP (invited / attending / declined), search, export to CSV

**Vendors**
- Dashboard with product count, total orders, orders waiting, and revenue
- Add, edit and delete products with a live image preview
- Order inbox with customer, delivery address and items, a status filter, and status updates (including cancel)

**Admins**
- Manage users and vendors (with order and product counts), search, and delete
- All-orders overview with total order value

## Tech stack

- **Next.js 15** (App Router) with **TypeScript** and **React 19**
- **Tailwind CSS** for styling, responsive on phones
- **PostgreSQL** (Neon) via **Prisma ORM**
- **Zustand** for login and cart state, saved in the browser
- **JWT** login tokens and **bcrypt** password hashing
- Deployed on **Vercel**

## Security

- Every private API route checks the login token and the user's role, and the role is re-read from the database on each request.
- Users can only see their own orders and guests. Vendors can only change their own products and orders.
- Order prices and totals are calculated on the server from the database, never trusted from the browser.
- Passwords are hashed, and password hashes are never returned by the API.
- Admin sign-up needs a secret code stored in an environment variable, not in the source code.
- All inputs are validated (IDs, prices, emails, pin codes, image URLs, quantities).

## Run it locally

Requirements: Node.js 20+ and a PostgreSQL database (a free [Neon](https://neon.tech) database works).

```bash
cd app
cp .env.example .env        # then fill in your database URLs and secrets
npm install                 # also generates the Prisma client
npx prisma migrate deploy   # creates the tables
npm run db:seed             # optional: demo accounts, vendors and products
npm run dev                 # http://localhost:3000
```

### Environment variables

| Name | Purpose |
| --- | --- |
| `DATABASE_URL` | Pooled PostgreSQL connection string used by the app |
| `DATABASE_URL_UNPOOLED` | Direct connection string used for migrations |
| `JWT_SECRET` | Long random string for signing login tokens (required in production) |
| `ADMIN_SIGNUP_CODE` | Secret code needed to register an admin. Leave empty to disable admin sign-up |

### Useful scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run lint` | Run ESLint |
| `npm run db:migrate` | Create a new migration after changing `schema.prisma` |
| `npm run db:seed` | Add the demo data (safe to run more than once) |
| `npm run db:studio` | Browse the database in Prisma Studio |

## Deploy on Vercel

1. Import the repository in Vercel and set the **Root Directory** to `app`.
2. Add a Postgres database (for example Neon from the Vercel Marketplace). It provides `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
3. Add `JWT_SECRET` and, if you want admin sign-up, `ADMIN_SIGNUP_CODE`.
4. Deploy. The `vercel-build` script runs the database migrations before building.

## Project structure

```
app/
├── prisma/
│   ├── schema.prisma        # Database models
│   ├── migrations/          # SQL migrations
│   └── seed.ts              # Demo data
└── src/
    ├── app/
    │   ├── api/             # REST API routes (auth, products, orders, vendors, guests, admin)
    │   ├── admin/           # Admin dashboard
    │   ├── vendor/          # Vendor dashboard and product editor
    │   ├── user/            # Marketplace, cart, checkout, orders, guest list
    │   ├── sign-up/         # User and vendor sign-up
    │   └── login/
    ├── components/          # Shared UI (page shell, product card, order tracker...)
    ├── lib/                 # Auth, validation, Prisma client, API helpers
    └── store/               # Zustand stores (auth, cart)
```

## Changelog: bug fixes and improvements

**Security fixes**
- API routes had no login checks: anyone could list all users (including password hashes), delete users and vendors, edit any product, or read anyone's orders. All routes now require the right role and ownership.
- Orders trusted the price, total and user ID sent by the browser. They are now computed on the server.
- The admin sign-up code was hard-coded in the source, and the JWT secret had a weak fallback. Both now come from environment variables.
- Upgraded Next.js to 15.5.31 to fix known critical vulnerabilities, and aligned the Prisma client and CLI versions.

**Bug fixes**
- Refreshing the page logged users out and left checkout and dashboards stuck on "Loading". Login and cart are now saved in the browser.
- The edit-product page always loaded the wrong product.
- The delivery address entered at checkout was never saved.
- Deleting a product deleted it from past orders too. Orders now keep a copy of the product name.
- Deleting a vendor left behind a vendor login with no shop.
- Product delete errors were silently ignored.
- The Guest List button did nothing, and order status badges were always yellow.
- The order success page promised confirmation emails that are never sent.
- SQLite cannot store data on Vercel, so the app moved to PostgreSQL.
