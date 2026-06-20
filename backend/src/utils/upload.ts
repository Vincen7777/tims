import multer from "multer";
import path from "path";
import { ApiError } from "../middleware/errorHandler";

const ALLOWED_EXTENSIONS = [".xlsx", ".xls", ".csv"];
const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB

const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 2,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_EXTENSIONS.includes(ext)) {
      cb(null, true);
    } else {
      cb(
        new ApiError(
          400,
          `Format file tidak didukung: ${ext}. Gunakan .xlsx, .xls, atau .csv`,
        ),
      );
    }
  },
});
