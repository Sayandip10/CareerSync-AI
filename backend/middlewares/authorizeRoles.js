
import { User } from "../models/user.model.js";

const authorizeRoles = (...allowedRoles) => {
    return async (req, res, next) => {
        try {
            if (!req.id) {
                return res.status(401).json({
                    success: false,
                    message: "User not authenticated"
                });
            }

            const user = await User.findById(req.id)
                .select("role")
                .lean();

            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: "User account not found"
                });
            }

            if (!allowedRoles.includes(user.role)) {
                return res.status(403).json({
                    success: false,
                    message: "Access denied for your account role"
                });
            }

            req.userRole = user.role;
            next();

        } catch (error) {
            console.error(
                "Role authorization error:",
                error.message
            );

            return res.status(500).json({
                success: false,
                message: "Unable to verify account permissions"
            });
        }
    };
};

export default authorizeRoles;
