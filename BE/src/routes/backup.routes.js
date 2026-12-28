const express = require('express');
const multer = require('multer');
const { downloadBackup, restoreBackup } = require('../controllers/backup.controller');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB
  },
});

router.get('/download', downloadBackup);
router.post('/restore', upload.single('file'), restoreBackup);

module.exports = router;
