import { Job } from "../models/job.model.js";

// admin post krega job
export const postJob = async (req, res) => {
    try {
        const { title, description, requirements, salary, location, jobType, experience, position, companyId } = req.body;
        const userId = req.id;

        if (!title || !description || !requirements || !salary || !location || !jobType || !experience || !position || !companyId) {
            return res.status(400).json({
                message: "Somethin is missing.",
                success: false
            })
        };
        const job = await Job.create({
            title,
            description,
            requirements: requirements.split(","),
            salary: Number(salary),
            location,
            jobType,
            experienceLevel: experience,
            position,
            company: companyId,
            created_by: userId
        });
        return res.status(201).json({
            message: "New job created successfully.",
            job,
            success: true
        });
    } catch (error) {
        console.log(error);
    }
}
// student k liye
export const getAllJobs = async (req, res) => {
    try {
        const keyword = req.query.keyword || "";
        const query = {
            $or: [
                { title: { $regex: keyword, $options: "i" } },
                { description: { $regex: keyword, $options: "i" } },
            ]
        };
        const jobs = await Job.find(query).populate({
            path: "company"
        }).sort({ createdAt: -1 });
        if (!jobs) {
            return res.status(404).json({
                message: "Jobs not found.",
                success: false
            })
        };
        return res.status(200).json({
            jobs,
            success: true
        })
    } catch (error) {
        console.log(error);
    }
}
// student
export const getJobById = async (req, res) => {
    try {
        const jobId = req.params.id;
        const job = await Job.findById(jobId).populate({
            path:"applications"
        });
        if (!job) {
            return res.status(404).json({
                message: "Jobs not found.",
                success: false
            })
        };
        return res.status(200).json({ job, success: true });
    } catch (error) {
        console.log(error);
    }
}
// admin kitne job create kra hai abhi tk
export const getAdminJobs = async (req, res) => {
    try {
        const adminId = req.id;
        const jobs = await Job.find({ created_by: adminId }).populate({
            path:'company',
            createdAt:-1
        });
        if (!jobs) {
            return res.status(404).json({
                message: "Jobs not found.",
                success: false
            })
        };
        return res.status(200).json({
            jobs,
            success: true
        })
    } catch (error) {
        console.log(error);
    }
}


export const updateJob = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            title,
            description,
            requirements,
            salary,
            location,
            jobType,
            experience,
            position
        } = req.body;

        const job = await Job.findById(id);

        if (!job) {
            return res.status(404).json({
                message: "Job not found",
                success: false
            });
        }

        // Only the recruiter who posted the job can edit it
        if (job.created_by.toString() !== req.id.toString()) {
            return res.status(403).json({
                message: "You are not allowed to edit this job",
                success: false
            });
        }

        const salaryNumber = Number(salary);
        const experienceNumber = Number(experience);
        const positionNumber = Number(position);

        if (
            !title?.trim() ||
            !description?.trim() ||
            !location?.trim() ||
            !jobType?.trim() ||
            !requirements?.trim() ||
            salary === "" ||
            experience === "" ||
            position === "" ||
            !Number.isFinite(salaryNumber) ||
            salaryNumber < 0 ||
            !Number.isFinite(experienceNumber) ||
            experienceNumber < 0 ||
            !Number.isFinite(positionNumber) ||
            !Number.isInteger(positionNumber) ||
            positionNumber < 1
        ) {
            return res.status(400).json({
                message: "Please enter valid job details",
                success: false
            });
        }

        job.title = title.trim();
        job.description = description.trim();
        job.requirements = requirements
            .split(",")
            .map(item => item.trim())
            .filter(Boolean);
        job.salary = salaryNumber;
        job.location = location.trim();
        job.jobType = jobType.trim();
        job.experienceLevel = experienceNumber;
        job.position = positionNumber;

        await job.save();

        return res.status(200).json({
            message: "Job updated successfully",
            job,
            success: true
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: "Failed to update job",
            success: false
        });
    }
};

