
import mongoose from "mongoose";
import { Company } from "../models/company.model.js";
import getDataUri from "../utils/datauri.js";
import cloudinary from "../utils/cloudinary.js";

// REGISTER COMPANY
export const registerCompany = async (req, res) => {
    try {
        const { companyName } = req.body;

        if (
            typeof companyName !== "string" ||
            !companyName.trim() ||
            companyName.trim().length > 100
        ) {
            return res.status(400).json({
                message: "Enter a valid company name",
                success: false
            });
        }

        const name = companyName.trim();

        const existingCompany = await Company.findOne({
            name
        });

        if (existingCompany) {
            return res.status(409).json({
                message: "Company already exists",
                success: false
            });
        }

        const company = await Company.create({
            name,
            userId: req.id
        });

        return res.status(201).json({
            message: "Company registered successfully",
            company,
            success: true
        });

    } catch (error) {
        console.error("Register company error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Company already exists",
                success: false
            });
        }

        return res.status(500).json({
            message: "Failed to register company",
            success: false
        });
    }
};

// GET LOGGED-IN RECRUITER'S COMPANIES
export const getCompany = async (req, res) => {
    try {
        const companies = await Company.find({
            userId: req.id
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            companies,
            success: true
        });

    } catch (error) {
        console.error("Get companies error:", error);

        return res.status(500).json({
            message: "Failed to retrieve companies",
            success: false
        });
    }
};

// GET COMPANY BY ID
export const getCompanyById = async (req, res) => {
    try {
        const companyId = req.params.id;

        if (!mongoose.isValidObjectId(companyId)) {
            return res.status(400).json({
                message: "Invalid company ID",
                success: false
            });
        }

        // Only the company owner can access it
        const company = await Company.findOne({
            _id: companyId,
            userId: req.id
        });

        if (!company) {
            return res.status(404).json({
                message: "Company not found",
                success: false
            });
        }

        return res.status(200).json({
            company,
            success: true
        });

    } catch (error) {
        console.error("Get company error:", error);

        return res.status(500).json({
            message: "Failed to retrieve company",
            success: false
        });
    }
};

// UPDATE COMPANY
export const updateCompany = async (req, res) => {
    try {
        const companyId = req.params.id;

        if (!mongoose.isValidObjectId(companyId)) {
            return res.status(400).json({
                message: "Invalid company ID",
                success: false
            });
        }

        // Check ownership before making changes
        const company = await Company.findOne({
            _id: companyId,
            userId: req.id
        });

        if (!company) {
            return res.status(404).json({
                message: "Company not found",
                success: false
            });
        }

        const {
            name,
            description,
            website,
            location
        } = req.body;

        // Validate and update company name
        if (name !== undefined) {
            if (
                typeof name !== "string" ||
                !name.trim() ||
                name.trim().length > 100
            ) {
                return res.status(400).json({
                    message: "Enter a valid company name",
                    success: false
                });
            }

            company.name = name.trim();
        }

        // Validate and update description
        if (description !== undefined) {
            if (
                typeof description !== "string" ||
                description.length > 2000
            ) {
                return res.status(400).json({
                    message: "Invalid company description",
                    success: false
                });
            }

            company.description = description.trim();
        }

        // Validate and update website
        if (website !== undefined) {
            if (
                typeof website !== "string" ||
                website.length > 500
            ) {
                return res.status(400).json({
                    message: "Invalid company website",
                    success: false
                });
            }

            company.website = website.trim();
        }

        // Validate and update location
        if (location !== undefined) {
            if (
                typeof location !== "string" ||
                location.length > 200
            ) {
                return res.status(400).json({
                    message: "Invalid company location",
                    success: false
                });
            }

            company.location = location.trim();
        }

        // Upload logo only when a new file exists
        if (req.file) {
            const allowedTypes = [
                "image/jpeg",
                "image/png",
                "image/webp"
            ];

            const MAX_FILE_SIZE = 5 * 1024 * 1024;

            if (!allowedTypes.includes(req.file.mimetype)) {
                return res.status(400).json({
                    message: "Only JPG, PNG and WEBP logos are allowed",
                    success: false
                });
            }

            if (req.file.size > MAX_FILE_SIZE) {
                return res.status(413).json({
                    message: "Logo must be smaller than 5 MB",
                    success: false
                });
            }

            // Verify the actual file signature
            const buffer = req.file.buffer;

            if (!buffer) {
                return res.status(400).json({
                    message: "Invalid logo file",
                    success: false
                });
            }

            const isJPEG =
                buffer.length >= 3 &&
                buffer[0] === 0xff &&
                buffer[1] === 0xd8 &&
                buffer[2] === 0xff;

            const isPNG =
                buffer.length >= 8 &&
                buffer.subarray(0, 8).equals(
                    Buffer.from([
                        137, 80, 78, 71,
                        13, 10, 26, 10
                    ])
                );

            const isWEBP =
                buffer.length >= 12 &&
                buffer.toString("ascii", 0, 4) === "RIFF" &&
                buffer.toString("ascii", 8, 12) === "WEBP";

            const validImage =
                (req.file.mimetype === "image/jpeg" && isJPEG) ||
                (req.file.mimetype === "image/png" && isPNG) ||
                (req.file.mimetype === "image/webp" && isWEBP);

            if (!validImage) {
                return res.status(400).json({
                    message: "Invalid image file",
                    success: false
                });
            }

            const fileUri = getDataUri(req.file);

            const cloudResponse =
                await cloudinary.uploader.upload(
                    fileUri.content,
                    {
                        folder: "jobportal/company-logos",
                        resource_type: "image"
                    }
                );

            company.logo = cloudResponse.secure_url;
        }

        await company.save();

        return res.status(200).json({
            message: "Company information updated successfully",
            company,
            success: true
        });

    } catch (error) {
        console.error("Update company error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Company name already exists",
                success: false
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: "Invalid company details",
                success: false
            });
        }

        return res.status(500).json({
            message: "Failed to update company",
            success: false
        });
    }
};
