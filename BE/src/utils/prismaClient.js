const path = require('path');
const { PrismaClient } = require('@prisma/client');

let prismaInstance = null;

function getPrisma() {
  if (!prismaInstance) {
    prismaInstance = new PrismaClient();
  }
  return prismaInstance;
}

async function disconnectPrisma() {
  if (prismaInstance) {
    await prismaInstance.$disconnect();
    prismaInstance = null;
  }
}

async function reconnectPrisma() {
  await disconnectPrisma();
  prismaInstance = new PrismaClient();
  await prismaInstance.$connect();
  return prismaInstance;
}

function resolveDbPath() {
  const dbUrl = process.env.DATABASE_URL || 'file:./rice_shop.db';
  if (!dbUrl.startsWith('file:')) {
    throw new Error('DATABASE_URL must be a SQLite file URL');
  }
  const rawPath = dbUrl.slice('file:'.length);
  if (path.isAbsolute(rawPath)) {
    return rawPath;
  }
  const prismaDir = path.resolve(__dirname, '../../prisma');
  return path.resolve(prismaDir, rawPath);
}

module.exports = {
  getPrisma,
  disconnectPrisma,
  reconnectPrisma,
  resolveDbPath,
};
