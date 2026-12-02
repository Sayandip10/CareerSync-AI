
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        fullname: {
            type: String,
            required: true
        },

        email: {
            type: String,
            required: true,
            unique: true
        },

        phoneNumber: {
            type: Number,
            required: true
        },

        password: {
            type: String,
            required: true
        },

        role: {
            type: String,
            enum: ["student", "recruiter"],
            required: true
        },

        profile: {
            bio: {
                type: String
            },

            // Existing profile skills (preserved)
            skills: {
                type: [String],
                default: []
            },

            // Skills detected from the latest resume
            aiDetectedSkills: {
                type: [String],
                default: []
            },

            // Latest resume analysis timestamp
            aiAnalyzedAt: {
                type: Date,
                default: null
            },

            // Skills approved from the latest resume
            approvedResumeSkills: {
                type: [String],
                default: []
            },

            // Approval timestamp
            aiSkillsApprovedAt: {
                type: Date,
                default: null
            },

            resume: {
                type: String
            },

            resumeOriginalName: {
                type: String
            },

            company: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Company"
            },

            profilePhoto: {
                type: String,
                default: ""
            }
        }
    },
    {
        timestamps: true
    }
);

export const User = mongoose.model("User", userSchema);
