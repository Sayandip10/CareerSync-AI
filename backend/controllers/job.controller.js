
import mongoose from "mongoose";
import { Job } from "../models/job.model.js";
import { Company } from "../models/company.model.js";

// Validate job form data
const validateJobData = (data) => {
    const {
        title,
        description,
        requirements,
        salary,
        location,
        jobType,
        experience,
        position
    } = data;

    const textFields = [
        title,
        description,
        requirements,
        location,
        jobType
    ];

    if (
        textFields.some(
            value =>
                typeof value !== "string" ||
                !value.trim()
        )
    ) {
        return null;
    }

    const validNumber = (value) =>
        (typeof value === "string" ||
            typeof value === "number") &&
        String(value).trim() !== "" &&
        Number.isFinite(Number(value));

    if (
        !validNumber(salary) ||
        !validNumber(experience) ||
        !validNumber(position)
    ) {
        return null;
    }

    const salaryNumber = Number(salary);
    const experienceNumber = Number(experience);
    const positionNumber = Number(position);

    if (
        salaryNumber < 0 ||
        experienceNumber < 0 ||
        positionNumber < 1 ||
        !Number.isInteger(positionNumber)
    ) {
        return null;
    }

    const requirementsArray = requirements
        .split(",")
        .map(item => item.trim())
        .filter(Boolean);

    if (requirementsArray.length === 0) {
        return null;
    }

    return {
        title: title.trim(),
        description: description.trim(),
        requirements: requirementsArray,
        salary: salaryNumber,
        location: location.trim(),
        jobType: jobType.trim(),
        experienceLevel: experienceNumber,
        position: positionNumber
    };
};

// POST JOB - RECRUITER ONLY
export const postJob = async (req, res) => {
    try {
        const { companyId } = req.body;

        const jobData = validateJobData(req.body);

        if (
            !jobData ||
            !mongoose.isValidObjectId(companyId)
        ) {
            return res.status(400).json({
                message: "Please provide valid job details",
                success: false
            });
        }

        // Recruiter must own the selected company
        const company = await Company.findOne({
            _id: companyId,
            userId: req.id
        });

        if (!company) {
            return res.status(403).json({
                message: "You cannot post jobs for this company",
                success: false
            });
        }

        const job = await Job.create({
            ...jobData,
            company: company._id,
            created_by: req.id
        });

        return res.status(201).json({
            message: "New job created successfully",
            job,
            success: true
        });

    } catch (error) {
        console.error("Post job error:", error);

        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: "Invalid job details",
                success: false
            });
        }

        return res.status(500).json({
            message: "Failed to create job",
            success: false
        });
    }
};

// GET ALL JOBS - STUDENTS / AUTHENTICATED USERS
export const getAllJobs = async (req, res) => {
    try {
        const keyword =
            typeof req.query.keyword === "string"
                ? req.query.keyword.trim()
                : "";

        if (keyword.length > 100) {
            return res.status(400).json({
                message: "Search keyword is too long",
                success: false
            });
        }

        const query = {};

        if (keyword) {
            // Escape special regex characters
            const escapedKeyword = keyword.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            query.$or = [
                {
                    title: {
                        $regex: escapedKeyword,
                        $options: "i"
                    }
                },
                {
                    description: {
                        $regex: escapedKeyword,
                        $options: "i"
                    }
                }
            ];
        }

        const jobs = await Job.find(query)
            .populate("company")
            .sort({ createdAt: -1 })
            .limit(100);

        return res.status(200).json({
            jobs,
            success: true
        });

    } catch (error) {
        console.error("Get all jobs error:", error);

        return res.status(500).json({
            message: "Failed to retrieve jobs",
            success: false
        });
    }
};

// GET JOB BY ID
export const getJobById = async (req, res) => {
    try {
        const jobId = req.params.id;

        if (!mongoose.isValidObjectId(jobId)) {
            return res.status(400).json({
                message: "Invalid job ID",
                success: false
            });
        }

        const job = await Job.findById(jobId)
            .populate("company");

        if (!job) {
            return res.status(404).json({
                message: "Job not found",
                success: false
            });
        }

        return res.status(200).json({
            job,
            success: true
        });

    } catch (error) {
        console.error("Get job error:", error);

        return res.status(500).json({
            message: "Failed to retrieve job",
            success: false
        });
    }
};

// GET RECRUITER'S JOBS
export const getAdminJobs = async (req, res) => {
    try {
        const jobs = await Job.find({
            created_by: req.id
        })
            .populate("company")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            jobs,
            success: true
        });

    } catch (error) {
        console.error("Get recruiter jobs error:", error);

        return res.status(500).json({
            message: "Failed to retrieve recruiter jobs",
            success: false
        });
    }
};

// UPDATE JOB - OWNER ONLY
export const updateJob = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid job ID",
                success: false
            });
        }

        const jobData = validateJobData(req.body);

        if (!jobData) {
            return res.status(400).json({
                message: "Please enter valid job details",
                success: false
            });
        }

        // Atomic ownership check and update
        const job = await Job.findOneAndUpdate(
            {
                _id: id,
                created_by: req.id
            },
            {
                $set: jobData
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!job) {
            return res.status(404).json({
                message: "Job not found or access denied",
                success: false
            });
        }

        return res.status(200).json({
            message: "Job updated successfully",
            job,
            success: true
        });

    } catch (error) {
        console.error("Update job error:", error);

        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: "Invalid job details",
                success: false
            });
        }

        return res.status(500).json({
            message: "Failed to update job",
            success: false
        });
    }
};
