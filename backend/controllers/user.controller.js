
import { User } from "../models/user.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import getDataUri from "../utils/datauri.js";
import cloudinary from "../utils/cloudinary.js";

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/"
};

const publicUser = (user) => ({
    _id: user._id,
    fullname: user.fullname,
    email: user.email,
    phoneNumber: user.phoneNumber,
    role: user.role,
    profile: user.profile
});

const uploadToCloudinary = async (file, options = {}) => {
    const fileUri = getDataUri(file);

    return cloudinary.uploader.upload(fileUri.content, {
        resource_type: "auto",
        ...options
    });
};

const validImage = (file) => {
    if (!file?.buffer) return false;

    const buffer = file.buffer;

    if (file.mimetype === "image/jpeg") {
        return (
            buffer.length >= 3 &&
            buffer[0] === 0xff &&
            buffer[1] === 0xd8 &&
            buffer[2] === 0xff
        );
    }

    if (file.mimetype === "image/png") {
        return (
            buffer.length >= 8 &&
            buffer.subarray(0, 8).equals(
                Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
            )
        );
    }

    if (file.mimetype === "image/webp") {
        return (
            buffer.length >= 12 &&
            buffer.toString("ascii", 0, 4) === "RIFF" &&
            buffer.toString("ascii", 8, 12) === "WEBP"
        );
    }

    return false;
};

const validPDF = (file) =>
    file?.mimetype === "application/pdf" &&
    file.buffer?.subarray(0, 5).toString() === "%PDF-";

// REGISTER
export const register = async (req, res) => {
    try {
        const {
            fullname,
            email,
            phoneNumber,
            password,
            role
        } = req.body;

        if (
            typeof fullname !== "string" ||
            !fullname.trim() ||
            typeof email !== "string" ||
            !email.trim() ||
            !phoneNumber ||
            typeof password !== "string" ||
            !password ||
            !["student", "recruiter"].includes(role)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required details"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid email"
            });
        }

        if (!/^\d{10,15}$/.test(String(phoneNumber).trim())) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid phone number"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters"
            });
        }

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "User already exists with this email"
            });
        }

        let profilePhoto = "";

        if (req.file) {
            if (!validImage(req.file)) {
                return res.status(400).json({
                    success: false,
                    message: "Select a valid JPG, PNG or WEBP photo"
                });
            }

            const uploaded = await uploadToCloudinary(req.file, {
                folder: "jobportal/profile-photos",
                resource_type: "image"
            });

            profilePhoto = uploaded.secure_url;
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await User.create({
            fullname: fullname.trim(),
            email: normalizedEmail,
            phoneNumber: String(phoneNumber).trim(),
            password: hashedPassword,
            role,
            profile: {
                profilePhoto
            }
        });

        return res.status(201).json({
            success: true,
            message: "Account created successfully"
        });

    } catch (error) {
        console.error("Registration error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to register user"
        });
    }
};

// LOGIN
export const login = async (req, res) => {
    try {
        const { email, password, role } = req.body;

        if (!email || !password || !role) {
            return res.status(400).json({
                success: false,
                message: "Email, password and role are required"
            });
        }

        const user = await User.findOne({
            email: String(email).trim().toLowerCase()
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Incorrect email or password"
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatches) {
            return res.status(401).json({
                success: false,
                message: "Incorrect email or password"
            });
        }

        if (user.role !== role) {
            return res.status(403).json({
                success: false,
                message: "Account does not belong to the selected role"
            });
        }

        const token = jwt.sign(
            { userId: user._id },
            process.env.SECRET_KEY,
            { expiresIn: "1d" }
        );

        return res
            .status(200)
            .cookie("token", token, {
                ...cookieOptions,
                maxAge: 24 * 60 * 60 * 1000
            })
            .json({
                success: true,
                message: `Welcome back ${user.fullname}`,
                user: publicUser(user)
            });

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to log in"
        });
    }
};

// LOGOUT
export const logout = async (req, res) => {
    try {
        return res
            .status(200)
            .clearCookie("token", cookieOptions)
            .json({
                success: true,
                message: "Logged out successfully"
            });

    } catch (error) {
        console.error("Logout error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to log out"
        });
    }
};

// UPDATE PROFILE
export const updateProfile = async (req, res) => {
    try {
        const {
            fullname,
            email,
            phoneNumber,
            bio,
            skills
        } = req.body;

        const user = await User.findById(req.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        // Validate name
        if (fullname !== undefined) {
            if (
                typeof fullname !== "string" ||
                !fullname.trim() ||
                fullname.trim().length > 100
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Enter a valid full name"
                });
            }
        }

        // Validate email
        let normalizedEmail;

        if (email !== undefined) {
            if (typeof email !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid email"
                });
            }

            normalizedEmail = email.trim().toLowerCase();

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
                return res.status(400).json({
                    success: false,
                    message: "Enter a valid email"
                });
            }

            if (normalizedEmail !== user.email) {
                const existingUser = await User.findOne({
                    email: normalizedEmail,
                    _id: { $ne: user._id }
                });

                if (existingUser) {
                    return res.status(409).json({
                        success: false,
                        message: "Email already belongs to another account"
                    });
                }
            }
        }

        // Validate phone number
        if (
            phoneNumber !== undefined &&
            !/^\d{10,15}$/.test(String(phoneNumber).trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid phone number"
            });
        }

        // Validate bio
        if (
            bio !== undefined &&
            (typeof bio !== "string" || bio.length > 1000)
        ) {
            return res.status(400).json({
                success: false,
                message: "Bio must be under 1000 characters"
            });
        }

        // Normalize skills
        let skillsArray;

        if (skills !== undefined) {
            if (typeof skills !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Skills must be comma-separated text"
                });
            }

            const uniqueSkills = new Map();

            for (const skill of skills.split(",")) {
                const cleaned = skill.trim();

                if (!cleaned) continue;

                if (cleaned.length > 100) {
                    return res.status(400).json({
                        success: false,
                        message: "Each skill must be under 100 characters"
                    });
                }

                const key = cleaned.toLowerCase();

                if (!uniqueSkills.has(key)) {
                    uniqueSkills.set(key, cleaned);
                }
            }

            skillsArray = [...uniqueSkills.values()];

            if (skillsArray.length > 200) {
                return res.status(400).json({
                    success: false,
                    message: "Maximum 200 skills are allowed"
                });
            }
        }

        // profileUpload uses multer.fields(), not multer.single().
        const resumeFile = req.files?.file?.[0];
        const photoFile = req.files?.profilePhoto?.[0];

        const MAX_FILE_SIZE = 5 * 1024 * 1024;

        // Validate all files before uploading.
        if (resumeFile) {
            if (!validPDF(resumeFile)) {
                return res.status(400).json({
                    success: false,
                    message: "Only valid PDF resumes are allowed"
                });
            }

            if (resumeFile.size > MAX_FILE_SIZE) {
                return res.status(413).json({
                    success: false,
                    message: "Resume must be smaller than 5 MB"
                });
            }
        }

        if (photoFile) {
            if (!validImage(photoFile)) {
                return res.status(400).json({
                    success: false,
                    message: "Only valid JPG, PNG or WEBP photos are allowed"
                });
            }

            if (photoFile.size > MAX_FILE_SIZE) {
                return res.status(413).json({
                    success: false,
                    message: "Profile photo must be smaller than 5 MB"
                });
            }
        }

        let uploadedResume = null;
        let uploadedPhoto = null;

        // Upload PDF only when a new resume is selected.
        if (resumeFile) {
            uploadedResume = await uploadToCloudinary(resumeFile, {
                folder: "jobportal/resumes",
                resource_type: "image",
                format: "pdf",
                type: "upload"
            });
        }

        // Upload image only when a new photo is selected.
        if (photoFile) {
            uploadedPhoto = await uploadToCloudinary(photoFile, {
                folder: "jobportal/profile-photos",
                resource_type: "image",
                type: "upload"
            });
        }

        // Update text fields.
        if (fullname !== undefined) {
            user.fullname = fullname.trim();
        }

        if (normalizedEmail !== undefined) {
            user.email = normalizedEmail;
        }

        if (phoneNumber !== undefined) {
            user.phoneNumber = String(phoneNumber).trim();
        }

        if (bio !== undefined) {
            user.profile.bio = bio.trim();
        }

        if (skillsArray !== undefined) {
            user.profile.skills = skillsArray;
        }

        // Update resume only when uploaded.
        if (uploadedResume) {
            user.profile.resume = uploadedResume.secure_url;
            user.profile.resumeOriginalName =
                resumeFile.originalname;
        }

        // Update photo only when uploaded.
        if (uploadedPhoto) {
            user.profile.profilePhoto = uploadedPhoto.secure_url;
        }

        // AI fields are deliberately preserved:
        // user.profile.aiDetectedSkills
        // user.profile.aiAnalyzedAt

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: publicUser(user)
        });

    } catch (error) {
        console.error("Profile update error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email already belongs to another account"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to update profile"
        });
    }
};
