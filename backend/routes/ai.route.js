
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

// Analyze uploaded PDF resume
router.post(
    "/analyze-pdf",
    isAuthenticated,
    resumeUpload,
    analyzeResumePDF
);

// Compare resume skills with job requirements
router.post(
    "/compare-job",
    isAuthenticated,
    compareResumeWithJob
);

// Retrieve saved AI-detected skills
router.get(
    "/my-analysis",
    isAuthenticated,
    getMyAIAnalysis
);

// Approve selected AI-detected skills
router.post(
    "/approve-skills",
    isAuthenticated,
    approveAISkills
);

router.get(
    "/recommended-jobs",
    isAuthenticated,
    getRecommendedJobs
);

export default router;
