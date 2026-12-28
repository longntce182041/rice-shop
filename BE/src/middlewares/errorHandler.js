function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err && err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File tải lên vượt quá dung lượng cho phép (tối đa 50MB).' });
    }
    return res.status(400).json({ error: `Lỗi tải file: ${err.message}` });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode >= 500
      ? 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại.'
      : err.message || 'Yêu cầu không hợp lệ.';

  if (statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  return res.status(statusCode).json({ error: message });
}

module.exports = errorHandler;
