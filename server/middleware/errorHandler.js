const multer = require('multer');

function notFoundHandler(req, res, next) {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ success: false, message: `API route not found: ${req.method} ${req.path}` });
  }
  return next();
}

function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ success: false, message: 'Image file is too large (max 5 MB per file).' });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ success: false, message: 'You can upload up to 6 images at once.' });
    }
    return res.status(400).json({ success: false, message: err.message });
  }

  if (err && err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({ success: false, message: 'A record with that unique value already exists.' });
  }

  if (err && err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
    return res.status(400).json({ success: false, message: 'Operation violates related record constraints.' });
  }

  const status = err.statusCode || 500;
  if (status >= 500) {
    console.error('[Server Error]', err);
  }
  return res.status(status).json({
    success: false,
    message: status >= 500 ? 'Something went wrong on the server. Please try again.' : err.message,
  });
}

module.exports = { notFoundHandler, errorHandler };
