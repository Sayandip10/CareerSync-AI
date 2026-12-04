
import express from "express";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import authorizeRoles from "../middlewares/authorizeRoles.js";

import {
    getAdminJobs,
    getAllJobs,
    getJobById,
    postJob,
    updateJob
} from "../controllers/job.controller.js";

const router = express.Router();

// Recruiter-only routes
router.post(
    "/post",
    isAuthenticated,
    authorizeRoles("recruiter"),
    postJob
);

router.get(
    "/getadminjobs",
    isAuthenticated,
    authorizeRoles("recruiter"),
    getAdminJobs
);

router.put(
    "/update/:id",
    isAuthenticated,
    authorizeRoles("recruiter"),
    updateJob
);

// Job browsing for authenticated users
router.get(
    "/get",
    isAuthenticated,
    getAllJobs
);

router.get(
    "/get/:id",
    isAuthenticated,
    getJobById
);

export default router;
