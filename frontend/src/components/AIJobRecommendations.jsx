
import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Loader2, RefreshCw, Target } from "lucide-react";

import { AI_API_END_POINT } from "@/utils/constant";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";

const AIJobRecommendations = ({ refreshKey = 0 }) => {
    const [recommendations, setRecommendations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");

    const fetchRecommendations = useCallback(
        async (signal) => {
            try {
                setLoading(true);

                const { data } = await axios.get(
                    `${AI_API_END_POINT}/recommended-jobs`,
                    {
                        withCredentials: true,
                        signal,
                        timeout: 30000
                    }
                );

                if (signal?.aborted) return;

                if (data.success) {
                    setRecommendations(data.recommendations || []);
                    setMessage(data.message || "");
                }
            } catch (error) {
                if (
                    error.code === "ERR_CANCELED" ||
                    signal?.aborted
                ) {
                    return;
                }

                toast.error(
                    error.response?.data?.message ||
                    "Unable to load job recommendations"
                );
            } finally {
                if (!signal?.aborted) {
                    setLoading(false);
                }
            }
        },
        []
    );

    useEffect(() => {
        const controller = new AbortController();

        fetchRecommendations(controller.signal);

        return () => controller.abort();
    }, [fetchRecommendations, refreshKey]);

    return (
        <div className="max-w-4xl mx-auto bg-white border border-gray-200 rounded-2xl my-6 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                    <Target className="text-purple-600" />
                    <h2 className="text-xl font-bold">
                        Recommended Jobs For You
                    </h2>
                </div>

                <Button
                    variant="outline"
                    onClick={() => fetchRecommendations()}
                    disabled={loading}
                >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Refresh
                </Button>
            </div>

            <p className="text-sm text-gray-600 mb-5">
                Jobs ranked by how closely their recognized
                skill requirements match your approved profile skills.
            </p>

            {loading ? (
                <div className="flex items-center gap-2 py-5">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Finding suitable jobs...
                </div>
            ) : recommendations.length === 0 ? (
                <p className="text-gray-500">
                    {message || "No recommendations available yet."}
                </p>
            ) : (
                <div className="space-y-5">
                    {recommendations.map((item) => (
                        <div
                            key={item.job._id}
                            className="border rounded-xl p-5"
                        >
                            <div className="flex flex-wrap justify-between items-start gap-3">
                                <div>
                                    <h3 className="text-lg font-semibold">
                                        {item.job.title}
                                    </h3>

                                    <p className="text-sm text-gray-500">
                                        {item.job.company}
                                        {" · "}
                                        {item.job.location}
                                    </p>
                                </div>

                                <Badge className="bg-purple-100 text-purple-800">
                                    {item.matchPercentage}% Match
                                </Badge>
                            </div>

                            <div className="w-full bg-gray-200 rounded-full h-2 mt-4 mb-3">
                                <div
                                    className="bg-purple-600 h-2 rounded-full"
                                    style={{
                                        width: `${Math.min(
                                            100,
                                            Math.max(
                                                0,
                                                item.matchPercentage ?? 0
                                            )
                                        )}%`
                                    }}
                                />
                            </div>

                            <p className="text-sm text-gray-600 mb-4">
                                {item.matchedCount} of{" "}
                                {item.totalRequirements} recognized
                                skills matched.
                            </p>

                            <h4 className="font-semibold text-sm mb-2">
                                Matching Skills
                            </h4>

                            <div className="flex flex-wrap gap-2 mb-4">
                                {item.matchingSkills?.length ? (
                                    item.matchingSkills.map((skill) => (
                                        <Badge
                                            key={skill}
                                            className="bg-green-100 text-green-800"
                                        >
                                            {skill}
                                        </Badge>
                                    ))
                                ) : (
                                    <span className="text-sm text-gray-500">
                                        No matching skills found
                                    </span>
                                )}
                            </div>

                            <h4 className="font-semibold text-sm mb-2">
                                Missing Skills
                            </h4>

                            <div className="flex flex-wrap gap-2 mb-4">
                                {item.missingSkills?.length ? (
                                    item.missingSkills.map((skill) => (
                                        <Badge
                                            key={skill}
                                            className="bg-red-100 text-red-800"
                                        >
                                            {skill}
                                        </Badge>
                                    ))
                                ) : (
                                    <span className="text-sm text-green-700">
                                        All recognized requirements matched
                                    </span>
                                )}
                            </div>

                            {item.suggestions?.length > 0 && (
                                <>
                                    <h4 className="font-semibold text-sm mb-2">
                                        Improvement Suggestions
                                    </h4>

                                    <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1">
                                        {item.suggestions.map(
                                            (suggestion, index) => (
                                                <li key={index}>
                                                    {suggestion}
                                                </li>
                                            )
                                        )}
                                    </ul>
                                </>
                            )}

                            <p className="text-xs text-gray-500 mt-4">
                                Match percentage measures recognized
                                skill overlap, not hiring probability.
                            </p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default AIJobRecommendations;
