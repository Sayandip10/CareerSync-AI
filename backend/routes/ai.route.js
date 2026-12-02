
import express from "express";

import {
    analyzeResume,
    analyzeResumePDF,
    compareResumeWithJob,
    getMyAIAnalysis,
    approveAISkills,
    getRecommendedJobs
} from "../controllers/ai.controller.js";

import isAuthenticated from "../middlewares/isAuthenticated.js";
import { resumeUpload } from "../middlewares/resumeUpload.js";

const router = express.Router();

// Analyze pasted resume text
router.post(
    "/analyze",
    isAuthenticated,
    analyzeResume
);

// Analyze uploaded PDF
router.post(
    "/analyze-pdf",
    isAuthenticated,
    resumeUpload,
    analyzeResumePDF
);

// Compare resume with job
router.post(
    "/compare-job",
    isAuthenticated,
    compareResumeWithJob
);

// Get detected skills
router.get(
    "/my-analysis",
    isAuthenticated,
    getMyAIAnalysis
);

// Approve detected skills
router.post(
    "/approve-skills",
    isAuthenticated,
    approveAISkills
);

// Get personalized recommendations
router.get(
    "/recommended-jobs",
    isAuthenticated,
    getRecommendedJobs
);

export default router;
