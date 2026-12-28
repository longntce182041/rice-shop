const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const dayjs = require('dayjs');
const {
  getPrisma,
  disconnectPrisma,
  reconnectPrisma,
  resolveDbPath,
} = require('../utils/prismaClient');

const SQLITE_HEADER = Buffer.from('SQLite format 3\0', 'utf8');

function cleanupFileQuietly(filePath) {
  try {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // ignore cleanup error
  }
}

async function downloadBackup(req, res, next) {
  const randomSuffix = crypto.randomBytes(6).toString('hex');
  const tempPath = path.join(os.tmpdir(), `mong_tham_snapshot_${Date.now()}_${randomSuffix}.db`);
  const downloadName = `mong_tham_backup_${dayjs().format('YYYYMMDD_HHmm')}.db`;

  try {
    const prisma = getPrisma();
    const escapedPath = tempPath.replace(/\\/g, '/').replace(/'/g, "''");
    await prisma.$executeRawUnsafe(`VACUUM INTO '${escapedPath}'`);

    res.download(tempPath, downloadName, (err) => {
      cleanupFileQuietly(tempPath);
      if (err && !res.headersSent) {
        next(err);
      }
    });
  } catch (err) {
    cleanupFileQuietly(tempPath);
    next(err);
  }
}

async function restoreBackup(req, res, next) {
  if (!req.file || !req.file.buffer || req.file.buffer.length < 100) {
    return res.status(400).json({ error: 'Vui lòng chọn file sao lưu (.db) hợp lệ.' });
  }

  const headerSlice = req.file.buffer.subarray(0, SQLITE_HEADER.length);
  if (!headerSlice.equals(SQLITE_HEADER)) {
    return res.status(400).json({
      error: 'File tải lên không phải là cơ sở dữ liệu SQLite hợp lệ (.db).',
    });
  }

  const dbPath = resolveDbPath();
  const backupDir = path.join(path.dirname(dbPath), 'backups');
  const preRestoreName = `pre_restore_${dayjs().format('YYYYMMDD_HHmmss')}.db`;
  const preRestorePath = path.join(backupDir, preRestoreName);

  try {
    fs.mkdirSync(backupDir, { recursive: true });

    // Create a clean pre-restore snapshot first while Prisma is connected
    try {
      const currentPrisma = getPrisma();
      const escapedPre = preRestorePath.replace(/\\/g, '/').replace(/'/g, "''");
      await currentPrisma.$executeRawUnsafe(`VACUUM INTO '${escapedPre}'`);
    } catch {
      if (fs.existsSync(dbPath)) {
        fs.copyFileSync(dbPath, preRestorePath);
      }
    }

    await disconnectPrisma();

    // Remove SQLite sidecar files before swapping
    cleanupFileQuietly(`${dbPath}-wal`);
    cleanupFileQuietly(`${dbPath}-shm`);
    cleanupFileQuietly(`${dbPath}-journal`);

    fs.writeFileSync(dbPath, req.file.buffer);

    const freshPrisma = await reconnectPrisma();

    try {
      const [products, invoices, items] = await Promise.all([
        freshPrisma.product.count(),
        freshPrisma.invoice.count(),
        freshPrisma.invoiceItem.count(),
      ]);

      return res.json({
        message: 'Khôi phục dữ liệu thành công.',
        backupFile: preRestoreName,
        counts: { products, invoices, items },
      });
    } catch {
      // Schema mismatch or corrupted DB -> rollback automatically
      await disconnectPrisma();
      cleanupFileQuietly(`${dbPath}-wal`);
      cleanupFileQuietly(`${dbPath}-shm`);
      cleanupFileQuietly(`${dbPath}-journal`);

      if (fs.existsSync(preRestorePath)) {
        fs.copyFileSync(preRestorePath, dbPath);
      }
      await reconnectPrisma();

      return res.status(400).json({
        error:
          'File khôi phục không đúng cấu trúc dữ liệu của Cửa Hàng Mộng Thắm. Hệ thống đã tự động giữ nguyên dữ liệu cũ.',
      });
    }
  } catch (err) {
    try {
      await reconnectPrisma();
    } catch {
      // ignore reconnect error in catch
    }
    next(err);
  }
}

module.exports = {
  downloadBackup,
  restoreBackup,
};
