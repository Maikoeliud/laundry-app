# Laundry Manager

Manage laundry clients, orders, prices, payments and pickup messages in a multi-tenant, authenticated workspace.

## Requirements
Node.js 20 or newer (https://nodejs.org).

## Getting started
1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and replace `JWT_SECRET`.
3. Start PostgreSQL: `docker compose up -d`
4. Initialize the schema: `npm run db:init`
5. Start the API: `npm run dev:api`
6. In another terminal, start the UI: `npm run dev`

Open the address shown in the terminal (usually http://localhost:5173).

## Scripts
- `npm run dev`: development server
- `npm run dev:api`: PostgreSQL API server
- `npm run db:init`: initialize the PostgreSQL schema
- `npm run build`: type check and build into `dist/`
- `npm run preview`: preview the build

## Structure
- `src/components/`: general building blocks (Button, Card, Field, Tabs)
- `src/features/`: order form and order card
- `src/pages/`: one file per tab
- `src/useLaundry.ts`: data and storage
- `src/types.ts`: data shapes
- `src/utils.ts`: business name, money and message helpers

## Adding a page
1. Create `src/pages/MyPage.tsx`.
2. Import it in `src/App.tsx`.
3. Add its name to the `Tabs` list and render it when selected.

## Good to know
- Data is stored in PostgreSQL and isolated by laundry workspace.
- Authentication uses email/password accounts and 12-hour signed sessions.
- SMS and WhatsApp buttons open a prepared message; you press send.
- M-Pesa codes are typed in by hand and are not verified.
