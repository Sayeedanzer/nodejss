import multer from 'multer';
import path from 'path';

export const getUploader = (folder) => {
  // Define file size limits per folder in bytes
  const sizeLimits = {
    pdfs: 50 * 1024 * 1024,         // 50 MB
    carousel: 10 * 1024 * 1024,     // 10 MB
    courses: 1 * 1024 * 1024,       // 1 MB
    blogs: 1 * 1024 * 1024,         // 1 MB
    services: 1 * 1024 * 1024,      // 1 MB
  };

  // Default to 50 KB if not explicitly listed
  const fileSizeLimit = sizeLimits[folder] || 70 * 1024;

  return multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => {
        const uploadPath = path.resolve(`public/uploads/${folder}`);
        cb(null, uploadPath);
      },
      filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        const unique = `${folder}_${Date.now()}${ext}`;
        cb(null, unique);
      },
    }),
    limits: {
      fileSize: fileSizeLimit,
    },
  });
};
