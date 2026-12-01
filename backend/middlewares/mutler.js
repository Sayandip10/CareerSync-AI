
import multer from "multer";

const storage = multer.memoryStorage();

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedMimeTypes = [
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp"
];

const fileFilter = (req, file, cb) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
        return cb(
            new Error("Only PDF, JPG, PNG and WEBP files are allowed")
        );
    }

    cb(null, true);
};

const upload = multer({
    storage,
    limits: {
        fileSize: MAX_FILE_SIZE,
        files: 2
    },
    fileFilter
});

// Existing registration route: one profile photo.
// Keep this export for backward compatibility.
export const singleUpload = upload.single("file");

// Profile update route: resume and profile photo.
export const profileUpload = upload.fields([
    { name: "file", maxCount: 1 },
    { name: "profilePhoto", maxCount: 1 }
]);
