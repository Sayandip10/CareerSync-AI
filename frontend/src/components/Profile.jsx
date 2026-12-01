
import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Contact, Mail, Pen } from "lucide-react";

import Navbar from "./shared/Navbar";
import { Avatar, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Label } from "./ui/label";

import AppliedJobTable from "./AppliedJobTable";
import UpdateProfileDialog from "./UpdateProfileDialog";
import AIResumeAnalyzer from "./AIResumeAnalyzer";
import AIDetectedSkills from "./AIDetectedSkills";
import AIJobRecommendations from "./AIJobRecommendations";

import useGetAppliedJobs from "@/hooks/useGetAppliedJobs";
import { setUser } from "@/redux/authSlice";

const Profile = () => {
    useGetAppliedJobs();

    const dispatch = useDispatch();
    const { user } = useSelector((store) => store.auth);

    // Profile edit dialog
    const [open, setOpen] = useState(false);

    // Refresh AI-detected skills after resume analysis
    const [analysisRefreshKey, setAnalysisRefreshKey] = useState(0);

    // Refresh job recommendations after skills are approved
    const [
        recommendationsRefreshKey,
        setRecommendationsRefreshKey
    ] = useState(0);

    // Manual and AI-approved profile skills
    const manualSkills = Array.isArray(user?.profile?.skills)
        ? user.profile.skills
        : [];

    // Existing uploaded resume
    const resumeUrl = user?.profile?.resume;
    const resumeName = user?.profile?.resumeOriginalName;

    // Called after successful PDF analysis and MongoDB save
    const handleAnalysisComplete = () => {
        setAnalysisRefreshKey((prev) => prev + 1);
    };

    // Called after AI-detected skills are approved
    const handleSkillsApproved = (approvedSkills) => {
        if (!Array.isArray(approvedSkills) || !user) {
            return;
        }

        // Update Redux user data
        const updatedUser = {
            ...user,
            profile: {
                ...(user.profile || {}),
                skills: approvedSkills
            }
        };

        dispatch(setUser(updatedUser));

        // Refresh personalized job recommendations
        setRecommendationsRefreshKey((prev) => prev + 1);
    };

    return (
        <div>
            <Navbar />

            {/* Profile Information */}
            <div className="max-w-4xl mx-auto bg-white border border-gray-200 rounded-2xl my-5 p-8">

                {/* Profile Header */}
                <div className="flex justify-between items-start gap-4">

                    <div className="flex items-center gap-4">

                        <Avatar className="h-24 w-24">
                            <AvatarImage
                                src={
                                    user?.profile?.profilePhoto ||
                                    "https://www.shutterstock.com/image-vector/circle-line-simple-design-logo-600nw-2174926871.jpg"
                                }
                                alt="Profile"
                            />
                        </Avatar>

                        <div>
                            <h1 className="font-medium text-xl">
                                {user?.fullname || "User"}
                            </h1>

                            <p className="text-gray-600">
                                {user?.profile?.bio || "No bio added"}
                            </p>
                        </div>
                    </div>

                    <Button
                        onClick={() => setOpen(true)}
                        variant="outline"
                        aria-label="Edit profile"
                    >
                        <Pen className="h-4 w-4" />
                    </Button>
                </div>

                {/* Contact Information */}
                <div className="my-5">

                    <div className="flex items-center gap-3 my-2">
                        <Mail className="h-5 w-5" />

                        <span>
                            {user?.email || "NA"}
                        </span>
                    </div>

                    <div className="flex items-center gap-3 my-2">
                        <Contact className="h-5 w-5" />

                        <span>
                            {user?.phoneNumber || "NA"}
                        </span>
                    </div>
                </div>

                {/* My Skills */}
                <div className="my-5">

                    <h2 className="font-semibold text-lg mb-3">
                        My Skills
                    </h2>

                    <div className="flex flex-wrap items-center gap-2">

                        {manualSkills.length > 0 ? (
                            manualSkills.map((skill, index) => (
                                <Badge
                                    key={`${skill}-${index}`}
                                    className="px-3 py-1"
                                >
                                    {skill}
                                </Badge>
                            ))
                        ) : (
                            <span className="text-gray-500">
                                No skills added yet
                            </span>
                        )}

                    </div>
                </div>

                {/* Existing Resume */}
                <div className="grid w-full max-w-sm items-center gap-1.5">

                    <Label className="text-md font-bold">
                        Resume
                    </Label>

                    {resumeUrl ? (
                        <a
                            href={resumeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-500 hover:underline break-all"
                        >
                            {resumeName || "View Resume"}
                        </a>
                    ) : (
                        <span className="text-gray-500">
                            No resume uploaded
                        </span>
                    )}
                </div>
            </div>

            {/* AI Features - Students Only */}
            {user?.role === "student" && (
                <>
                    {/* Step 91: AI Resume Analyzer */}
                    <AIResumeAnalyzer
                        onAnalysisComplete={handleAnalysisComplete}
                    />

                    {/* Step 92: AI Skill Approval */}
                    <AIDetectedSkills
                        refreshKey={analysisRefreshKey}
                        onSkillsApproved={handleSkillsApproved}
                    />

                    {/* Step 93: Personalized Job Recommendations */}
                    <AIJobRecommendations
                        refreshKey={recommendationsRefreshKey}
                    />
                </>
            )}

            {/* Applied Jobs */}
            <div className="max-w-4xl mx-auto bg-white rounded-2xl my-5">

                <h2 className="font-bold text-lg my-5">
                    Applied Jobs
                </h2>

                <AppliedJobTable />
            </div>

            {/* Update Profile Dialog */}
            <UpdateProfileDialog
                open={open}
                setOpen={setOpen}
            />
        </div>
    );
};

export default Profile;
