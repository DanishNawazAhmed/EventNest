import { PrismaClient } from '@prisma/client';

// One shared Prisma client per server instance. Creating a new client in every
// route (and disconnecting after each request) exhausts database connections
// on serverless hosts like Vercel.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
