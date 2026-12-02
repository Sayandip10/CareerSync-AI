
import { User } from "../models/user.model.js";
import { Job } from "../models/job.model.js";
import { compareSkills } from "../utils/skillMatcher.js";

import mongoose from "mongoose";
import { PDFParse } from "pdf-parse";

const AI_SERVICE_URL =
    process.env.AI_SERVICE_URL ||
    "http://127.0.0.1:8001/analyze-neural-universal";

// Remove empty and duplicate skills
const cleanSkills = (skills) => {
    if (
        !Array.isArray(skills) ||
        !skills.every((skill) => typeof skill === "string")
    ) {
        throw new Error("Invalid AI skills response");
    }

    return [
        ...new Map(
            skills
                .map((skill) => skill.trim())
                .filter(
                    (skill) =>
                        skill.length > 0 &&
                        skill.length <= 100
                )
                .map((skill) => [
                    skill.toLowerCase(),
                    skill
                ])
        ).values()
    ];
};

// Save latest AI-detected resume skills
const saveDetectedSkills = async (userId, skills) => {
    const cleanedSkills = cleanSkills(skills);

    const user = await User.findOneAndUpdate(
        {
            _id: userId,
            role: "student"
        },
        {
            $set: {
                "profile.aiDetectedSkills": cleanedSkills,
                "profile.aiAnalyzedAt": new Date(),

                // Reset approval when a new resume is analyzed
                "profile.approvedResumeSkills": [],
                "profile.aiSkillsApprovedAt": null
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!user) {
        return null;
    }

    return {
        skills: user.profile.aiDetectedSkills,
        analyzedAt: user.profile.aiAnalyzedAt
    };
};

// Call custom FastAPI AI service
const requestAIAnalysis = async (text) => {
    const response = await fetch(AI_SERVICE_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            text
        }),
        signal: AbortSignal.timeout(30000)
    });

    if (!response.ok) {
        throw new Error(
            `AI service returned HTTP ${response.status}`
        );
    }

    const result = await response.json();

    const skills = cleanSkills(result.skills);

    return {
        skills,
        total_skills: skills.length
    };
};

// 1. Analyze pasted resume text
export const analyzeResume = async (req, res) => {
    try {
        const { text } = req.body ?? {};

        if (
            typeof text !== "string" ||
            !text.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Resume text is required"
            });
        }

        if (text.length > 100000) {
            return res.status(413).json({
                success: false,
                message: "Resume text is too long"
            });
        }

        const result = await requestAIAnalysis(
            text.trim()
        );

        // Preserve existing text-analysis behavior:
        // only PDF analysis saves skills to MongoDB.
        return res.status(200).json({
            success: true,
            message: "Resume analyzed successfully",
            skills: result.skills,
            total_skills: result.total_skills
        });

    } catch (error) {
        console.error(
            "AI text analysis error:",
            error
        );

        return res.status(503).json({
            success: false,
            message: "AI service is unavailable"
        });
    }
};

// 2. Analyze uploaded PDF resume
export const analyzeResumePDF = async (req, res) => {
    let parser;

    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload a PDF resume"
            });
        }

        // Verify PDF signature
        if (
            !req.file.buffer ||
            req.file.buffer
                .subarray(0, 5)
                .toString() !== "%PDF-"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid PDF file"
            });
        }

        parser = new PDFParse({
            data: new Uint8Array(
                req.file.buffer
            )
        });

        const pdfData = await parser.getText();

        const resumeText =
            pdfData.text?.trim();

        if (!resumeText) {
            return res.status(422).json({
                success: false,
                message: "No readable text found in PDF"
            });
        }

        if (resumeText.length > 100000) {
            return res.status(413).json({
                success: false,
                message: "Resume text is too long"
            });
        }

        const result = await requestAIAnalysis(
            resumeText
        );

        const savedAnalysis =
            await saveDetectedSkills(
                req.id,
                result.skills
            );

        if (!savedAnalysis) {
            return res.status(403).json({
                success: false,
                message:
                    "Only student accounts can save resume analysis"
            });
        }

        return res.status(200).json({
            success: true,
            message:
                "PDF resume analyzed and skills saved successfully",
            filename: req.file.originalname,
            skills: savedAnalysis.skills,
            total_skills:
                savedAnalysis.skills.length,
            analyzedAt:
                savedAnalysis.analyzedAt,
            saved: true,
            savedToProfile: true
        });

    } catch (error) {
        console.error(
            "PDF analysis error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Unable to analyze PDF resume"
        });

    } finally {
        if (parser) {
            await parser.destroy().catch(
                () => {}
            );
        }
    }
};

// 3. Compare resume skills with a job
export const compareResumeWithJob = async (req, res) => {
    try {
        const {
            jobId,
            resumeSkills
        } = req.body ?? {};

        if (
            !jobId ||
            !Array.isArray(resumeSkills) ||
            resumeSkills.length > 200 ||
            !resumeSkills.every(
                (skill) =>
                    typeof skill === "string" &&
                    skill.length <= 100
            )
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Valid job ID and resume skills are required"
            });
        }

        if (!mongoose.isValidObjectId(jobId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await Job.findById(jobId)
            .select(
                "title requirements company"
            )
            .populate(
                "company",
                "name"
            );

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        const comparison = compareSkills(
            resumeSkills,
            job.requirements || []
        );

        const suggestions =
            comparison.missingSkills.map(
                (skill) =>
                    `Consider learning or gaining experience with ${skill}.`
            );

        return res.status(200).json({
            success: true,
            message:
                "Resume compared with job successfully",
            job: {
                id: job._id,
                title: job.title,
                company:
                    job.company?.name || "Unknown"
            },
            ...comparison,
            suggestions
        });

    } catch (error) {
        console.error(
            "Job comparison error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Unable to compare resume with job"
        });
    }
};

// 4. Get saved AI analysis
export const getMyAIAnalysis = async (req, res) => {
    try {
        const user = await User.findById(req.id)
            .select(
                "role profile.aiDetectedSkills " +
                "profile.aiAnalyzedAt " +
                "profile.approvedResumeSkills " +
                "profile.aiSkillsApprovedAt"
            );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (user.role !== "student") {
            return res.status(403).json({
                success: false,
                message:
                    "AI resume analysis is available to students only"
            });
        }

        const profile = user.profile || {};

        const skills =
            profile.aiDetectedSkills || [];

        return res.status(200).json({
            success: true,
            skills,
            total_skills: skills.length,
            analyzedAt:
                profile.aiAnalyzedAt || null,
            approvedResumeSkills:
                profile.approvedResumeSkills || [],
            aiSkillsApprovedAt:
                profile.aiSkillsApprovedAt || null
        });

    } catch (error) {
        console.error(
            "Get AI analysis error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Unable to retrieve AI analysis"
        });
    }
};

// 5. Approve skills from latest resume
export const approveAISkills = async (req, res) => {
    try {
        const {
            skills,
            analyzedAt
        } = req.body ?? {};

        if (
            !Array.isArray(skills) ||
            skills.length === 0 ||
            skills.length > 200 ||
            !skills.every(
                (skill) =>
                    typeof skill === "string" &&
                    skill.trim().length > 0 &&
                    skill.trim().length <= 100
            )
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Select between 1 and 200 valid skills"
            });
        }

        const user = await User.findById(req.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (user.role !== "student") {
            return res.status(403).json({
                success: false,
                message:
                    "Only students can approve AI skills"
            });
        }

        const profile = user.profile || {};

        const currentAnalysisDate =
            profile.aiAnalyzedAt;

        if (!currentAnalysisDate) {
            return res.status(400).json({
                success: false,
                message:
                    "Analyze a resume before approving skills"
            });
        }

        const submittedDate = Date.parse(
            analyzedAt || ""
        );

        if (
            !Number.isFinite(submittedDate) ||
            submittedDate !==
                new Date(
                    currentAnalysisDate
                ).getTime()
        ) {
            return res.status(409).json({
                success: false,
                message:
                    "Resume analysis has changed. Refresh the detected skills."
            });
        }

        const detected =
            profile.aiDetectedSkills || [];

        const detectedMap = new Map(
            detected.map((skill) => [
                skill.trim().toLowerCase(),
                skill.trim()
            ])
        );

        const requestedKeys = [
            ...new Set(
                skills.map(
                    (skill) =>
                        skill.trim().toLowerCase()
                )
            )
        ];

        const invalidSkills =
            requestedKeys.filter(
                (key) =>
                    !detectedMap.has(key)
            );

        if (invalidSkills.length > 0) {
            return res.status(400).json({
                success: false,
                message:
                    "Some selected skills were not detected in your resume"
            });
        }

        const approvedSkills =
            requestedKeys.map(
                (key) =>
                    detectedMap.get(key)
            );

        // Atomic update prevents approval of an
        // outdated resume analysis.
        const updatedUser =
            await User.findOneAndUpdate(
                {
                    _id: req.id,
                    role: "student",
                    "profile.aiAnalyzedAt":
                        currentAnalysisDate
                },
                {
                    $set: {
                        "profile.approvedResumeSkills":
                            approvedSkills,
                        "profile.aiSkillsApprovedAt":
                            new Date()
                    }
                },
                {
                    new: true,
                    runValidators: true
                }
            );

        if (!updatedUser) {
            return res.status(409).json({
                success: false,
                message:
                    "Resume analysis changed. Please refresh and approve again."
            });
        }

        return res.status(200).json({
            success: true,
            message:
                `${approvedSkills.length} resume skills approved successfully`,
            skills:
                updatedUser.profile.skills || [],
            approvedResumeSkills:
                approvedSkills,
            aiSkillsApprovedAt:
                updatedUser.profile.aiSkillsApprovedAt
        });

    } catch (error) {
        console.error(
            "Approve AI skills error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Unable to approve AI skills"
        });
    }
};

// 6. Personalized job recommendations
export const getRecommendedJobs = async (req, res) => {
    try {
        const user = await User.findById(req.id)
            .select(
                "role profile.skills " +
                "profile.aiAnalyzedAt " +
                "profile.approvedResumeSkills " +
                "profile.aiSkillsApprovedAt"
            );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (user.role !== "student") {
            return res.status(403).json({
                success: false,
                message:
                    "Recommendations are available to students only"
            });
        }

        const profile = user.profile || {};

        const hasAnalysis =
            Boolean(profile.aiAnalyzedAt);

        // Require approval for the latest analysis
        const awaitingApproval =
            hasAnalysis &&
            (
                !profile.aiSkillsApprovedAt ||
                new Date(
                    profile.aiSkillsApprovedAt
                ).getTime() <
                new Date(
                    profile.aiAnalyzedAt
                ).getTime()
            );

        if (awaitingApproval) {
            return res.status(200).json({
                success: true,
                message:
                    "Approve the skills from your latest resume to update recommendations",
                recommendations: [],
                total: 0,
                awaitingApproval: true
            });
        }

        // After resume analysis, use ONLY the
        // latest approved resume-specific skills.
        // Before the first analysis, preserve
        // the original profile-skills behavior.
        const recommendationSkills = hasAnalysis
            ? (
                profile.approvedResumeSkills || []
            )
            : (
                profile.skills || []
            );

        if (recommendationSkills.length === 0) {
            return res.status(200).json({
                success: true,
                message:
                    "Add approved skills to receive recommendations",
                recommendations: [],
                total: 0,
                awaitingApproval: false
            });
        }

        const jobs = await Job.find({})
            .select(
                "title description requirements " +
                "salary location jobType " +
                "experienceLevel company createdAt"
            )
            .populate(
                "company",
                "name"
            )
            .sort({
                createdAt: -1
            })
            .limit(500)
            .lean();

        const recommendations = jobs.map(
            (job) => {
                const comparison = compareSkills(
                    recommendationSkills,
                    job.requirements || []
                );

                return {
                    job: {
                        _id: job._id,
                        title: job.title,
                        description:
                            job.description,
                        company:
                            job.company?.name ||
                            "Unknown",
                        location:
                            job.location,
                        salary:
                            job.salary,
                        jobType:
                            job.jobType,
                        experienceLevel:
                            job.experienceLevel
                    },
                    ...comparison,
                    suggestions:
                        comparison.missingSkills.map(
                            (skill) =>
                                `Consider learning or gaining experience with ${skill}.`
                        )
                };
            }
        );

        const ranked = recommendations
            .filter(
                (item) =>
                    item.matchPercentage !== null
            )
            .sort(
                (a, b) =>
                    b.matchPercentage -
                        a.matchPercentage ||
                    b.matchedCount -
                        a.matchedCount
            );

        return res.status(200).json({
            success: true,
            message:
                "Job recommendations generated successfully",
            total: ranked.length,
            recommendations:
                ranked.slice(0, 20),
            awaitingApproval: false
        });

    } catch (error) {
        console.error(
            "Job recommendation error:",
            error
        );

        return res.status(500).json({
            success: false,
            message:
                "Unable to generate job recommendations"
        });
    }
};
