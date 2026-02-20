// middleware/multerErrorHandler.js
export const multerErrorHandler = (err, req, res, next) => {
  if (err) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      try {
        const folder = req.url?.split('/').pop() || 'unknown';
        const sizeLimits = {
          pdfs: 50 * 1024 * 1024,       // 50 MB
          carousel: 10 * 1024 * 1024,   // 10 MB
          courses: 1 * 1024 * 1024,     // 1 MB
          blogs: 1 * 1024 * 1024,       // 1 MB
          services: 1 * 1024 * 1024,    // 1 MB
          images: 1 * 1024 * 1024       // 1 MB
        };

        const fileSizeLimit = sizeLimits[folder] || 70 * 1024;

        const toReadable = (bytes) => {
          if (!bytes || isNaN(bytes)) return 'unknown size';
          if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
          if (bytes >= 1024) return `${(bytes / 1024).toFixed(2)} KB`;
          return `${bytes} bytes`;
        };

        return res.status(413).json({
          success: false,
          message: `File size should not exceed ${toReadable(fileSizeLimit)}`,
          status: 413,
        });

      } catch (error) {
        // fallback in case anything goes wrong
        return res.status(413).json({
          success: false,
          message: 'File size should not exceed',
          status: 413,
        });
      }
    }

    // Other multer errors
    return res.status(400).json({
      success: false,
      message: err.message || 'Image upload failed.',
      status: 400,
    });
  }

  next();
};
