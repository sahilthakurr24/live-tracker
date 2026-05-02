import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import pg from "pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required to connect Prisma to NeonDB/Postgres.");
}

const globalForPrisma = globalThis;

// Create a pg.Pool instance
const pool = new pg.Pool({
  connectionString,
  ssl: {
    rejectUnauthorized: true
  }
});

// Pass the pool to the adapter
const adapter = new PrismaPg(pool);

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}