
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import dotenv from "dotenv";

import connectDB from "./utils/db.js";

import userRoute from "./routes/user.route.js";
import companyRoute from "./routes/company.route.js";
import jobRoute from "./routes/job.route.js";
import applicationRoute from "./routes/application.route.js";
import aiRoute from "./routes/ai.route.js";
import verifyOrigin from "./middlewares/verifyOrigin.js";

// Load environment variables
dotenv.config();

const app = express();

const PORT = Number(process.env.PORT) || 8000;
const isProduction = process.env.NODE_ENV === "production";

// Trust Render's reverse proxy
if (isProduction) {
    app.set("trust proxy", 1);
}

// Disable Express signature
app.disable("x-powered-by");

// Allowed frontend origins
const allowedOrigins = (
    process.env.FRONTEND_URLS ||
    process.env.FRONTEND_URL ||
    (isProduction ? "" : "http://localhost:5173")
)
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

// Validate production configuration
const validateEnvironment = () => {
    const required = [
        "MONGO_URI",
        "SECRET_KEY"
    ];

    if (isProduction) {
        required.push(
            "CLOUD_NAME",
            "API_KEY",
            "API_SECRET",
            "AI_SERVICE_URL"
        );

        if (allowedOrigins.length === 0) {
            throw new Error(
                "FRONTEND_URL or FRONTEND_URLS is required in production"
            );
        }
    }

    for (const key of required) {
        if (!process.env[key]?.trim()) {
            throw new Error(
                `Missing required environment variable: ${key}`
            );
        }
    }
};

// CORS configuration
const corsOptions = {
    origin(origin, callback) {
        // Allow requests without Origin (e.g. server-to-server)
        if (!origin) {
            return callback(null, true);
        }

        const normalizedOrigin =
            origin.replace(/\/+$/, "");

        if (allowedOrigins.includes(normalizedOrigin)) {
            return callback(null, true);
        }

        const error = new Error(
            "Origin not allowed by CORS"
        );

        error.status = 403;

        return callback(error);
    },

    credentials: true,

    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS"
    ],

    allowedHeaders: [
        "Content-Type",
        "Authorization"
    ],

    optionsSuccessStatus: 204
};

// Apply CORS before routes
app.use(cors(corsOptions));

// Request body parsers
app.use(
    express.json({
        limit: "1mb"
    })
);

app.use(
    express.urlencoded({
        extended: true,
        limit: "1mb"
    })
);

// Cookie parser
app.use(cookieParser());

// Protect state-changing API requests against CSRF
app.use("/api/v1", verifyOrigin);

// Health check
app.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Job Portal API is running",
        environment: isProduction
            ? "production"
            : "development"
    });
});

// API routes
app.use("/api/v1/user", userRoute);

app.use("/api/v1/company", companyRoute);

app.use("/api/v1/job", jobRoute);

app.use("/api/v1/application", applicationRoute);

app.use("/api/v1/ai", aiRoute);

// Unknown API routes
app.use((req, res) => {
    return res.status(404).json({
        success: false,
        message: "API endpoint not found"
    });
});

// Centralized error handler
app.use((err, req, res, next) => {
    console.error(
        "Express error:",
        err.message
    );

    // Invalid JSON
    if (
        err instanceof SyntaxError &&
        err.status === 400 &&
        "body" in err
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON request body"
        });
    }

    // Multer upload errors
    if (err.name === "MulterError") {
        let message = "Invalid file upload";

        if (err.code === "LIMIT_FILE_SIZE") {
            message = "Uploaded file is too large";
        }

        if (err.code === "LIMIT_UNEXPECTED_FILE") {
            message = "Unexpected upload field";
        }

        return res.status(400).json({
            success: false,
            message
        });
    }

    // CORS errors
    if (err.status === 403) {
        return res.status(403).json({
            success: false,
            message: "Origin not allowed"
        });
    }

    // Other request errors
    if (
        Number.isInteger(err.status) &&
        err.status >= 400 &&
        err.status < 500
    ) {
        return res.status(err.status).json({
            success: false,
            message: isProduction
                ? "Invalid request"
                : err.message
        });
    }

    // Internal server errors
    return res.status(500).json({
        success: false,
        message: "Internal server error"
    });
});

// Start backend after MongoDB connection
const startServer = async () => {
    try {
        validateEnvironment();

        await connectDB();

        const server = app.listen(
            PORT,
            "0.0.0.0",
            () => {
                console.log(
                    `Job Portal backend running on port ${PORT}`
                );

                console.log(
                    `Environment: ${
                        isProduction
                            ? "production"
                            : "development"
                    }`
                );
            }
        );

        server.on("error", (error) => {
            console.error(
                "HTTP server error:",
                error.message
            );

            process.exit(1);
        });

    } catch (error) {
        console.error(
            "Server startup failed:",
            error.message
        );

        process.exit(1);
    }
};

startServer();
