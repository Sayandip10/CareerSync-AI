
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

const isAuthenticated = (req, res, next) => {
    try {
        const token = req.cookies?.token;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "User not authenticated"
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.SECRET_KEY,
            { algorithms: ["HS256"] }
        );

        if (
            !decoded ||
            !mongoose.isValidObjectId(decoded.userId)
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token"
            });
        }

        req.id = decoded.userId;
        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }
};

export default isAuthenticated;
