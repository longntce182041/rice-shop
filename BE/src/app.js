const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');

const productRoutes = require('./routes/product.routes');
const invoiceRoutes = require('./routes/invoice.routes');
const reportRoutes = require('./routes/report.routes');
const backupRoutes = require('./routes/backup.routes');
const errorHandler = require('./middlewares/errorHandler');

function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', shop: 'Cửa Hàng Mộng Thắm' });
  });

  app.use('/api/products', productRoutes);
  app.use('/api/invoices', invoiceRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/backup', backupRoutes);

  // Unknown API routes return JSON 404
  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Không tìm thấy đường dẫn API.' });
  });

  // Serve built Frontend (FE/dist) on the same port when present
  const feDistDir = path.resolve(__dirname, '../../FE/dist');
  const feIndexFile = path.join(feDistDir, 'index.html');
  if (fs.existsSync(feIndexFile)) {
    app.use(express.static(feDistDir));
    app.get('*', (req, res) => {
      res.sendFile(feIndexFile);
    });
  }

  app.use(errorHandler);
  return app;
}

module.exports = createApp;
