
import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Loader2, Upload, FileSearch } from "lucide-react";

import JobMatchAnalyzer from "./JobMatchAnalyzer";
import { AI_API_END_POINT } from "@/utils/constant";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";

// Allows the backend time for one retry during AI cold starts.
// Hosting platforms may impose shorter request limits.
const AI_REQUEST_TIMEOUT = 250000;

const AIResumeAnalyzer = ({ onAnalysisComplete }) => {
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);

    useEffect(() => {
        if (!loading) return;

        const interval = setInterval(() => {
            setElapsedSeconds((previous) => previous + 1);
        }, 1000);

        return () => clearInterval(interval);
    }, [loading]);

    // Handle PDF selection
    const handleFileChange = (e) => {
        const selectedFile = e.target.files?.[0];

        setResult(null);
        setFile(null);

        if (!selectedFile) return;

        const isPDF =
            selectedFile.type === "application/pdf" ||
            selectedFile.name.toLowerCase().endsWith(".pdf");

        if (!isPDF) {
            e.target.value = "";
            toast.error("Please select a valid PDF file");
            return;
        }

        if (selectedFile.size > 5 * 1024 * 1024) {
            e.target.value = "";
            toast.error("PDF file must be smaller than 5 MB");
            return;
        }

        setFile(selectedFile);
    };

    // Analyze uploaded resume
    const handleAnalyze = async () => {
        if (!file || loading) {
            if (!file) {
                toast.error("Please select a PDF resume");
            }
            return;
        }

        const formData = new FormData();
        formData.append("resume", file);

        try {
            setLoading(true);
            setElapsedSeconds(0);
            setResult(null);

            const response = await axios.post(
                `${AI_API_END_POINT}/analyze-pdf`,
                formData,
                {
                    withCredentials: true,
                    timeout: AI_REQUEST_TIMEOUT
                }
            );

            if (response.data?.success) {
                const analysisData = response.data;

                setResult(analysisData);

                toast.success(
                    "Resume analyzed successfully!"
                );

                // Notify Profile.jsx to refresh saved skills
                if (
                    analysisData.saved === true &&
                    typeof onAnalysisComplete === "function"
                ) {
                    onAnalysisComplete();
                }
            } else {
                toast.error(
                    response.data?.message ||
                    "Resume analysis failed"
                );
            }
        } catch (error) {
            console.error("Resume analysis error:", error);

            let message =
                error.response?.data?.message ||
                "Unable to analyze resume. Please try again.";

            if (
                error.code === "ECONNABORTED" ||
                error.code === "ETIMEDOUT"
            ) {
                message =
                    "AI analysis is taking too long. Please try again.";
            } else if (!error.response) {
                message =
                    "Unable to connect to the server. Please check your connection and try again.";
            }

            toast.error(message, {
                duration: 6000
            });
        } finally {
            setLoading(false);
        }
    };

    const loadingMessage =
        elapsedSeconds >= 30
            ? "The AI service may be waking up. Please wait..."
            : "Our AI is reading your resume and detecting skills...";

    return (
        <div className="max-w-4xl mx-auto bg-white border border-gray-200 rounded-2xl my-6 p-6">

            {/* Heading */}
            <div className="flex items-center gap-3 mb-4">
                <FileSearch className="text-purple-600" />

                <h2 className="text-xl font-bold">
                    AI Resume Analyzer
                </h2>
            </div>

            <p className="text-gray-600 mb-5">
                Upload your PDF resume to identify technical
                and nontechnical skills using our custom AI
                resume analysis system.
            </p>

            {/* PDF Upload */}
            <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                disabled={loading}
                className="block w-full text-sm mb-4"
            />

            {file && (
                <p className="text-sm text-gray-600 mb-4">
                    Selected: {file.name}
                </p>
            )}

            {/* Analyze Button */}
            <Button
                onClick={handleAnalyze}
                disabled={loading || !file}
                className="bg-purple-600 hover:bg-purple-700"
            >
                {loading ? (
                    <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Analyzing...
                    </>
                ) : (
                    <>
                        <Upload className="mr-2 h-4 w-4" />
                        Analyze Resume
                    </>
                )}
            </Button>

            {/* Loading Feedback */}
            {loading && (
                <div
                    className="mt-5 rounded-lg border border-purple-200 bg-purple-50 p-4"
                    role="status"
                    aria-live="polite"
                >
                    <div className="flex items-start gap-3">
                        <Loader2
                            className="h-5 w-5 animate-spin text-purple-600 mt-0.5"
                            aria-hidden="true"
                        />

                        <div>
                            <p className="font-medium text-purple-900">
                                {loadingMessage}
                            </p>

                            <p className="text-sm text-purple-700 mt-1">
                                Elapsed time: {elapsedSeconds} seconds
                            </p>

                            <p className="text-xs text-purple-600 mt-2">
                                Please keep this page open while
                                the analysis is running.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Analysis Results */}
            {result && (
                <div className="mt-6 border-t pt-5">

                    <h3 className="font-semibold text-lg mb-2">
                        Analysis Results
                    </h3>

                    <p className="text-sm text-gray-600 mb-3">
                        Total Skills Detected:{" "}
                        <strong>
                            {result.total_skills ??
                                result.skills?.length ??
                                0}
                        </strong>
                    </p>

                    {/* Detected Skill Badges */}
                    <div className="flex flex-wrap gap-2">
                        {result.skills?.length > 0 ? (
                            result.skills.map((skill, index) => (
                                <Badge
                                    key={`${skill}-${index}`}
                                    className="bg-purple-100 text-purple-800 hover:bg-purple-200"
                                >
                                    {skill}
                                </Badge>
                            ))
                        ) : (
                            <p className="text-gray-500">
                                No skills detected in this resume.
                            </p>
                        )}
                    </div>

                    {/* Job Matching */}
                    {result.skills?.length > 0 && (
                        <JobMatchAnalyzer
                            resumeSkills={result.skills}
                        />
                    )}
                </div>
            )}
        </div>
    );
};

export default AIResumeAnalyzer;
