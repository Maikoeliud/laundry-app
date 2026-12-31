import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
await client.query(fs.readFileSync(path.join(process.cwd(), "server/schema.sql"), "utf8"));
await client.end();
console.log("PostgreSQL schema initialized.");
