require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const DEFAULT_PRODUCTS = [
  'Gạo ST25',
  'Gạo Đài Thơm 8',
  'Gạo OM 5451',
  'Gạo Nàng Hoa',
  'Gạo Hương Lài',
  'Gạo Nếp',
  'Lúa',
  'Tấm',
  'Cám',
  'Bọc nilon 1kg',
  'Bọc nilon 2kg',
  'Bọc nilon 5kg',
  'Bọc nilon 10kg',
  'Bọc xốp các loại',
  'Lưới',
  'Cao su',
  'Pơ nhựa',
  'Chiếu',
];

async function main() {
  for (const name of DEFAULT_PRODUCTS) {
    await prisma.product.upsert({
      where: { name },
      update: {},
      create: {
        name,
        defaultPrice: 0,
        unit: '',
      },
    });
  }
  console.log(`Seeded ${DEFAULT_PRODUCTS.length} default products.`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
