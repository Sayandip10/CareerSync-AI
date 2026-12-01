
import { User } from "../models/user.model.js";
import { Job } from "../models/job.model.js";
import { compareSkills } from "../utils/skillMatcher.js";
import mongoose from "mongoose";
import { PDFParse } from "pdf-parse";
const AI_SERVICE_URL =
    process.env.AI_SERVICE_URL ||
    "http://127.0.0.1:8001/analyze-neural-universal";
    const saveDetectedSkills = async (userId, skills) => {
    if (
        !Array.isArray(skills) ||
        !skills.every(skill => typeof skill === "string")
    ) {
        throw new Error("Invalid AI skills response");
    }

    const cleanedSkills = [
        ...new Map(
            skills
                .map(skill => skill.trim())
                .filter(skill => skill.length > 0 && skill.length <= 100)
                .map(skill => [skill.toLowerCase(), skill])
        ).values()
    ];

    const user = await User.findOneAndUpdate(
        {
            _id: userId,
            role: "student"
        },
        {
            $set: {
                "profile.aiDetectedSkills": cleanedSkills,
                "profile.aiAnalyzedAt": new Date()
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
export const analyzeResume = async (req, res) => {
    try {
        const { text } = req.body;

        if (typeof text !== "string" || !text.trim()) {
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

        const response = await fetch(AI_SERVICE_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ text: text.trim() }),
            signal: AbortSignal.timeout(30000)
        });

        if (!response.ok) {
            return res.status(502).json({
                success: false,
                message: "AI service returned an error"
            });
        }

        const result = await response.json();

        return res.status(200).json({
            success: true,
            message: "Resume analyzed successfully",
            skills: result.skills,
            total_skills: result.total_skills
        });

    } catch (error) {
        console.error("AI analysis error:", error.message);

        return res.status(503).json({
            success: false,
            message: "AI service is unavailable"
        });
    }
};


export const analyzeResumePDF = async (req, res) => {
    let parser;

    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload a PDF resume"
            });
        }

        // Verify PDF file signature
        if (req.file.buffer.subarray(0, 5).toString() !== "%PDF-") {
            return res.status(400).json({
                success: false,
                message: "Invalid PDF file"
            });
        }

        // Extract text from uploaded PDF
        parser = new PDFParse({
            data: new Uint8Array(req.file.buffer)
        });

        const pdfData = await parser.getText();
        const resumeText = pdfData.text?.trim();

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

        // Send extracted text to custom AI service
        const response = await fetch(
                AI_SERVICE_URL,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ text: resumeText }),
                signal: AbortSignal.timeout(30000)
            }
        );

        if (!response.ok) {
            return res.status(502).json({
                success: false,
                message: "AI service returned an error"
            });
        }

 const result = await response.json();

const savedAnalysis = await saveDetectedSkills(
    req.id,
    result.skills
);

if (!savedAnalysis) {
    return res.status(403).json({
        success: false,
        message: "Only student accounts can save resume analysis"
    });
}

return res.status(200).json({
    success: true,
    message: "PDF resume analyzed and skills saved successfully",
    filename: req.file.originalname,
    skills: savedAnalysis.skills,
    total_skills: savedAnalysis.skills.length,
    analyzedAt: savedAnalysis.analyzedAt,
    saved: true,
    savedToProfile: true
});

    } catch (error) {
        console.error("PDF analysis error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to analyze PDF resume"
        });

    } finally {
        if (parser) {
            await parser.destroy().catch(() => {});
        }
    }
};

export const compareResumeWithJob = async (req, res) => {
    try {
        const { jobId, resumeSkills } = req.body;

        if (
            !jobId ||
            !Array.isArray(resumeSkills) ||
            resumeSkills.length > 200 ||
            !resumeSkills.every(
                skill =>
                    typeof skill === "string" &&
                    skill.length <= 100
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid job ID and resume skills are required"
            });
        }

        if (!mongoose.isValidObjectId(jobId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await Job.findById(jobId)
            .select("title requirements company")
            .populate("company", "name");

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

        const suggestions = comparison.missingSkills.map(
            skill => `Consider learning or gaining experience with ${skill}.`
        );

        return res.status(200).json({
            success: true,
            message: "Resume compared with job successfully",
            job: {
                id: job._id,
                title: job.title,
                company: job.company?.name || "Unknown"
            },
            ...comparison,
            suggestions
        });

    } catch (error) {
        console.error("Job comparison error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to compare resume with job"
        });
    }
};


export const getMyAIAnalysis = async (req, res) => {
    try {
        const user = await User.findById(req.id)
            .select("role profile.aiDetectedSkills profile.aiAnalyzedAt");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (user.role !== "student") {
            return res.status(403).json({
                success: false,
                message: "AI resume analysis is available to students only"
            });
        }

        const skills = user.profile?.aiDetectedSkills || [];

        return res.status(200).json({
            success: true,
            skills,
            total_skills: skills.length,
            analyzedAt: user.profile?.aiAnalyzedAt || null
        });

    } catch (error) {
        console.error("Get AI analysis error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve AI analysis"
        });
    }
};



export const approveAISkills = async (req, res) => {
    try {
        const { skills } = req.body ?? {};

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
                message: "Select between 1 and 200 valid skills"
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
                message: "Only students can approve AI skills"
            });
        }

        const detected = user.profile?.aiDetectedSkills || [];

        const detectedMap = new Map(
            detected.map((skill) => [
                skill.trim().toLowerCase(),
                skill.trim()
            ])
        );

        const requestedKeys = [
            ...new Set(
                skills.map((skill) => skill.trim().toLowerCase())
            )
        ];

        const invalidSkills = requestedKeys.filter(
            (key) => !detectedMap.has(key)
        );

        if (invalidSkills.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Some selected skills were not detected in your resume"
            });
        }

        const existingSkills = user.profile?.skills || [];

        const mergedSkills = new Map(
            existingSkills.map((skill) => [
                skill.trim().toLowerCase(),
                skill.trim()
            ])
        );

        let addedCount = 0;

        for (const key of requestedKeys) {
            if (!mergedSkills.has(key)) {
                mergedSkills.set(key, detectedMap.get(key));
                addedCount++;
            }
        }

        user.profile.skills = [...mergedSkills.values()];

        await user.save();

        return res.status(200).json({
            success: true,
            message: `${addedCount} new skill(s) added to your profile`,
            skills: user.profile.skills,
            addedCount
        });

    } catch (error) {
        console.error("Approve AI skills error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to approve AI skills"
        });
    }
};


export const getRecommendedJobs = async (req, res) => {
    try {
        const user = await User.findById(req.id)
            .select("role profile.skills");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (user.role !== "student") {
            return res.status(403).json({
                success: false,
                message: "Recommendations are available to students only"
            });
        }

        const approvedSkills = Array.isArray(user.profile?.skills)
            ? user.profile.skills
            : [];

        if (approvedSkills.length === 0) {
            return res.status(200).json({
                success: true,
                message: "Add approved skills to receive recommendations",
                recommendations: [],
                total: 0
            });
        }

        // Limit processing while keeping the initial
        // implementation simple and predictable.
        const jobs = await Job.find({})
            .select(
                "title description requirements salary location jobType experienceLevel company createdAt"
            )
            .populate("company", "name")
            .sort({ createdAt: -1 })
            .limit(500)
            .lean();

        const recommendations = jobs.map((job) => {
            const comparison = compareSkills(
                approvedSkills,
                job.requirements || []
            );

            return {
                job: {
                    _id: job._id,
                    title: job.title,
                    description: job.description,
                    company: job.company?.name || "Unknown",
                    location: job.location,
                    salary: job.salary,
                    jobType: job.jobType,
                    experienceLevel: job.experienceLevel
                },
                ...comparison,
                suggestions: comparison.missingSkills.map(
                    (skill) =>
                        `Consider learning or gaining experience with ${skill}.`
                )
            };
        });

        // Jobs without recognized requirements are not
        // ranked as if they had a zero-percent match.
        const ranked = recommendations
            .filter((item) => item.matchPercentage !== null)
            .sort((a, b) => {
                return (
                    b.matchPercentage - a.matchPercentage ||
                    b.matchedCount - a.matchedCount
                );
            });

        return res.status(200).json({
            success: true,
            message: "Job recommendations generated successfully",
            total: ranked.length,
            recommendations: ranked.slice(0, 20)
        });

    } catch (error) {
        console.error(
            "Job recommendation error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Unable to generate job recommendations"
        });
    }
};


