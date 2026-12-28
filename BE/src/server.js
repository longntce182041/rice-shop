require('dotenv').config();
const createApp = require('./app');
const { disconnectPrisma } = require('./utils/prismaClient');

const PORT = Number(process.env.PORT) || 3001;
const app = createApp();

const server = app.listen(PORT, () => {
  console.log(`Cua Hang Mong Tham server running at http://localhost:${PORT}`);
});

async function shutdown() {
  server.close(async () => {
    await disconnectPrisma();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
