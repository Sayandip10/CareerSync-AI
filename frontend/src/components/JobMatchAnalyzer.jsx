
import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import {
    AI_API_END_POINT,
    JOB_API_END_POINT
} from "@/utils/constant";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Loader2, Target } from "lucide-react";

const JobMatchAnalyzer = ({ resumeSkills }) => {
    const [jobs, setJobs] = useState([]);
    const [selectedJobId, setSelectedJobId] = useState("");
    const [loadingJobs, setLoadingJobs] = useState(true);
    const [matching, setMatching] = useState(false);
    const [comparison, setComparison] = useState(null);

    useEffect(() => {
        const controller = new AbortController();

        const fetchJobs = async () => {
            try {
                setLoadingJobs(true);

                const response = await axios.get(
                    `${JOB_API_END_POINT}/get`,
                    {
                        withCredentials: true,
                        signal: controller.signal
                    }
                );

                if (response.data.success) {
                    setJobs(response.data.jobs || []);
                }
            } catch (error) {
                if (
                    error.code !== "ERR_CANCELED"
                ) {
                    toast.error("Unable to load jobs");
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoadingJobs(false);
                }
            }
        };

        fetchJobs();

        return () => controller.abort();
    }, []);

    const handleCompare = async () => {
        if (!selectedJobId) {
            toast.error("Please select a job");
            return;
        }

        if (!resumeSkills?.length) {
            toast.error("Analyze your resume first");
            return;
        }

        try {
            setMatching(true);
            setComparison(null);

            const response = await axios.post(
                `${AI_API_END_POINT}/compare-job`,
                {
                    jobId: selectedJobId,
                    resumeSkills
                },
                {
                    withCredentials: true,
                    timeout: 30000
                }
            );

            if (response.data.success) {
                setComparison(response.data);
                toast.success("Job comparison completed!");
            }
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to compare resume with job"
            );
        } finally {
            setMatching(false);
        }
    };

    return (
        <div className="mt-6 border-t pt-5">
            <div className="flex items-center gap-2 mb-3">
                <Target className="text-purple-600" />
                <h3 className="font-semibold text-lg">
                    AI Job Matching
                </h3>
            </div>

            <p className="text-sm text-gray-600 mb-4">
                Compare your extracted resume skills
                with a job's technical requirements.
            </p>

            <label
                htmlFor="job-match-select"
                className="block text-sm font-medium mb-2"
            >
                Select a Job
            </label>

            <select
                id="job-match-select"
                value={selectedJobId}
                onChange={(e) => {
                    setSelectedJobId(e.target.value);
                    setComparison(null);
                }}
                disabled={loadingJobs || matching}
                className="w-full border rounded-md p-2 mb-4 bg-white"
            >
                <option value="">
                    {loadingJobs
                        ? "Loading jobs..."
                        : "Choose a job"}
                </option>

                {jobs.map((job) => (
                    <option key={job._id} value={job._id}>
                        {job.title}
                        {job.company?.name
                            ? ` - ${job.company.name}`
                            : ""}
                    </option>
                ))}
            </select>

            <Button
                onClick={handleCompare}
                disabled={
                    matching ||
                    loadingJobs ||
                    !selectedJobId ||
                    !resumeSkills?.length
                }
                className="bg-purple-600 hover:bg-purple-700"
            >
                {matching ? (
                    <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Comparing...
                    </>
                ) : (
                    "Compare Resume With Job"
                )}
            </Button>

            {comparison && (
                <div className="mt-6 border rounded-lg p-4">
                    <h4 className="font-bold text-lg mb-1">
                        {comparison.job?.title}
                    </h4>

                    <p className="text-sm text-gray-500 mb-4">
                        {comparison.job?.company}
                    </p>

                    <p className="font-semibold mb-2">
                        Requirement Match:{" "}
                        {comparison.matchPercentage === null
                            ? "N/A"
                            : `${comparison.matchPercentage}%`}
                    </p>

                    {comparison.matchPercentage !== null && (
                        <div className="w-full bg-gray-200 rounded-full h-3 mb-5">
                            <div
                                className="bg-purple-600 h-3 rounded-full"
                                style={{
                                    width: `${Math.min(
                                        100,
                                        Math.max(
                                            0,
                                            comparison.matchPercentage
                                        )
                                    )}%`
                                }}
                            />
                        </div>
                    )}

                    <p className="text-sm text-gray-600 mb-5">
                        {comparison.matchedCount} of{" "}
                        {comparison.totalRequirements} recognized
                        technical requirements matched.
                    </p>

                    <h5 className="font-semibold mb-2">
                        Matching Skills
                    </h5>

                    <div className="flex flex-wrap gap-2 mb-5">
                        {comparison.matchingSkills?.length ? (
                            comparison.matchingSkills.map((skill) => (
                                <Badge
                                    key={skill}
                                    className="bg-green-100 text-green-800"
                                >
                                    {skill}
                                </Badge>
                            ))
                        ) : (
                            <p className="text-sm text-gray-500">
                                No matching skills found.
                            </p>
                        )}
                    </div>

                    <h5 className="font-semibold mb-2">
                        Missing Skills
                    </h5>

                    <div className="flex flex-wrap gap-2 mb-5">
                        {comparison.missingSkills?.length ? (
                            comparison.missingSkills.map((skill) => (
                                <Badge
                                    key={skill}
                                    className="bg-red-100 text-red-800"
                                >
                                    {skill}
                                </Badge>
                            ))
                        ) : (
                            <p className="text-sm text-gray-500">
                                No missing recognized skills.
                            </p>
                        )}
                    </div>

                    <h5 className="font-semibold mb-2">
                        Improvement Suggestions
                    </h5>

                    {comparison.suggestions?.length ? (
                        <ul className="list-disc pl-5 space-y-2 text-sm text-gray-700">
                            {comparison.suggestions.map(
                                (suggestion, index) => (
                                    <li key={index}>
                                        {suggestion}
                                    </li>
                                )
                            )}
                        </ul>
                    ) : (
                        <p className="text-sm text-gray-500">
                            No additional skill suggestions.
                        </p>
                    )}

                    <p className="text-xs text-gray-500 mt-5">
                        This score measures recognized skill
                        overlap, not hiring probability.
                    </p>
                </div>
            )}
        </div>
    );
};

export default JobMatchAnalyzer;
