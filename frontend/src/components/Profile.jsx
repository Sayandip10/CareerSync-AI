
import React, { useState } from "react";

import {
    useDispatch,
    useSelector
} from "react-redux";

import {
    Contact,
    Mail,
    Pen
} from "lucide-react";

import Navbar from "./shared/Navbar";
import {
    Avatar,
    AvatarImage
} from "./ui/avatar";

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

    const { user } = useSelector(
        (store) => store.auth
    );

    const [open, setOpen] = useState(false);

    const [
        analysisRefreshKey,
        setAnalysisRefreshKey
    ] = useState(0);

    const [
        recommendationsRefreshKey,
        setRecommendationsRefreshKey
    ] = useState(0);

    const manualSkills = Array.isArray(
        user?.profile?.skills
    )
        ? user.profile.skills
        : [];

    const resumeUrl =
        user?.profile?.resume;

    const resumeName =
        user?.profile?.resumeOriginalName;

    // Called after successful PDF analysis
    const handleAnalysisComplete = () => {
        setAnalysisRefreshKey(
            (prev) => prev + 1
        );

        // Immediately refresh recommendations
        // to reflect the pending approval state.
        setRecommendationsRefreshKey(
            (prev) => prev + 1
        );
    };

    // Called after skills are approved
    const handleSkillsApproved = (
        approvedProfileSkills
    ) => {
        if (
            Array.isArray(approvedProfileSkills) &&
            user
        ) {
            const updatedUser = {
                ...user,
                profile: {
                    ...(user.profile || {}),
                    skills: approvedProfileSkills
                }
            };

            dispatch(
                setUser(updatedUser)
            );
        }

        // Fetch newly calculated job matches
        setRecommendationsRefreshKey(
            (prev) => prev + 1
        );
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
                                {user?.profile?.bio ||
                                    "No bio added"}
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

                {/* Existing Profile Skills */}
                <div className="my-5">

                    <h2 className="font-semibold text-lg mb-3">
                        My Skills
                    </h2>

                    <div className="flex flex-wrap items-center gap-2">
                        {manualSkills.length > 0 ? (
                            manualSkills.map(
                                (skill, index) => (
                                    <Badge
                                        key={`${skill}-${index}`}
                                        className="px-3 py-1"
                                    >
                                        {skill}
                                    </Badge>
                                )
                            )
                        ) : (
                            <span className="text-gray-500">
                                No skills added yet
                            </span>
                        )}
                    </div>
                </div>

                {/* Uploaded Resume */}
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
                            {resumeName ||
                                "View Resume"}
                        </a>
                    ) : (
                        <span className="text-gray-500">
                            No resume uploaded
                        </span>
                    )}
                </div>
            </div>

            {/* AI Features — Students Only */}
            {user?.role === "student" && (
                <>
                    {/* AI Resume Analyzer */}
                    <AIResumeAnalyzer
                        onAnalysisComplete={
                            handleAnalysisComplete
                        }
                    />

                    {/* AI Skill Approval */}
                    <AIDetectedSkills
                        refreshKey={
                            analysisRefreshKey
                        }
                        onSkillsApproved={
                            handleSkillsApproved
                        }
                    />

                    {/* Job Recommendations */}
                    <AIJobRecommendations
                        refreshKey={
                            recommendationsRefreshKey
                        }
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

            {/* Profile Update Dialog */}
            <UpdateProfileDialog
                open={open}
                setOpen={setOpen}
            />
        </div>
    );
};

export default Profile;
