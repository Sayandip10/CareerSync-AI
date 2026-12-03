import path from "node:path";

const getDataUri = (file) => {
    if (!file?.buffer) {
        throw new Error("File buffer is missing");
    }

    const extension = path.extname(file.originalname || "").toLowerCase();

    const mimeTypes = {
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".webp": "image/webp",
        ".gif": "image/gif",
        ".pdf": "application/pdf"
    };

    const mimeType = mimeTypes[extension] || "application/octet-stream";

    return {
        content: `data:${mimeType};base64,${file.buffer.toString("base64")}`
    };
};

export default getDataUri;