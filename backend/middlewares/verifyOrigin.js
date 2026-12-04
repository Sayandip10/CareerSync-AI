
const isProduction = process.env.NODE_ENV === "production";

const allowedOrigins = (
    process.env.FRONTEND_URLS ||
    process.env.FRONTEND_URL ||
    (isProduction ? "" : "http://localhost:5173")
)
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

const safeMethods = new Set([
    "GET",
    "HEAD",
    "OPTIONS"
]);

const verifyOrigin = (req, res, next) => {
    if (safeMethods.has(req.method)) {
        return next();
    }

    const origin = req.get("Origin");

    // Browsers normally include Origin for cross-site
    // POST, PUT, PATCH and DELETE requests.
    // Reject missing Origin for cookie-authenticated
    // state-changing browser requests.
    if (!origin) {
        return res.status(403).json({
            success: false,
            message: "Origin header is required"
        });
    }

    const normalizedOrigin =
        origin.replace(/\/+$/, "");

    if (!allowedOrigins.includes(normalizedOrigin)) {
        return res.status(403).json({
            success: false,
            message: "Request origin is not allowed"
        });
    }

    next();
};

export default verifyOrigin;
