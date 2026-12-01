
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

            // Manually entered or approved skills
            skills: [{
                type: String
            }],

            // Skills detected by our custom AI analyzer
            aiDetectedSkills: {
                type: [String],
                default: []
            },

            // Timestamp of the most recent AI analysis
            aiAnalyzedAt: {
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
