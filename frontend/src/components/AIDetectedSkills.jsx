
import React, {
    useCallback,
    useEffect,
    useState
} from "react";

import axios from "axios";
import { toast } from "sonner";
import {
    Loader2,
    RefreshCw
} from "lucide-react";

import {
    AI_API_END_POINT
} from "@/utils/constant";

import { Button } from "./ui/button";

const AIDetectedSkills = ({
    refreshKey = 0,
    onSkillsApproved
}) => {
    const [skills, setSkills] = useState([]);
    const [selected, setSelected] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [analyzedAt, setAnalyzedAt] =
        useState(null);

    const [
        approvedResumeSkills,
        setApprovedResumeSkills
    ] = useState([]);

    const fetchSkills = useCallback(async () => {
        try {
            setLoading(true);

            const { data } = await axios.get(
                `${AI_API_END_POINT}/my-analysis`,
                {
                    withCredentials: true
                }
            );

            if (data.success) {
                setSkills(
                    Array.isArray(data.skills)
                        ? data.skills
                        : []
                );

                setAnalyzedAt(
                    data.analyzedAt || null
                );

                setApprovedResumeSkills(
                    Array.isArray(
                        data.approvedResumeSkills
                    )
                        ? data.approvedResumeSkills
                        : []
                );

                setSelected([]);
            }

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to load detected skills"
            );

        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchSkills();
    }, [fetchSkills, refreshKey]);

    const toggleSkill = (skill) => {
        setSelected((previous) =>
            previous.includes(skill)
                ? previous.filter(
                    (item) => item !== skill
                )
                : [...previous, skill]
        );
    };

    const toggleAll = () => {
        setSelected(
            selected.length === skills.length
                ? []
                : [...skills]
        );
    };

    const approveSkills = async () => {
        if (selected.length === 0) {
            toast.error(
                "Please select at least one skill"
            );
            return;
        }

        if (!analyzedAt) {
            toast.error(
                "Please analyze a resume first"
            );
            return;
        }

        try {
            setSaving(true);

            const { data } = await axios.post(
                `${AI_API_END_POINT}/approve-skills`,
                {
                    skills: selected,
                    analyzedAt
                },
                {
                    withCredentials: true
                }
            );

            if (data.success) {
                toast.success(data.message);

                setApprovedResumeSkills(
                    data.approvedResumeSkills || []
                );

                setSelected([]);

                if (
                    typeof onSkillsApproved ===
                    "function"
                ) {
                    onSkillsApproved(
                        data.skills || []
                    );
                }
            }

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to approve skills"
            );

            if (
                error.response?.status === 409
            ) {
                await fetchSkills();
            }

        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto bg-white border border-gray-200 rounded-2xl my-6 p-6">

            <div className="flex items-center justify-between gap-3 mb-4">
                <h2 className="text-xl font-bold">
                    Review AI-Detected Skills
                </h2>

                <Button
                    variant="outline"
                    onClick={fetchSkills}
                    disabled={loading || saving}
                >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Refresh
                </Button>
            </div>

            <p className="text-gray-600 mb-4">
                Select the skills you actually possess
                and approve them for your latest resume.
            </p>

            {analyzedAt && (
                <p className="text-sm text-gray-500 mb-4">
                    Last analyzed:{" "}
                    {new Date(
                        analyzedAt
                    ).toLocaleString()}
                </p>
            )}

            {approvedResumeSkills.length > 0 && (
                <div className="mb-4">
                    <p className="text-sm font-medium text-green-700 mb-2">
                        Approved resume skills:
                        {" "}
                        {approvedResumeSkills.length}
                    </p>

                    <div className="flex flex-wrap gap-2">
                        {approvedResumeSkills.map(
                            (skill) => (
                                <span
                                    key={skill}
                                    className="bg-green-100 text-green-800 text-xs px-3 py-1 rounded-full"
                                >
                                    {skill}
                                </span>
                            )
                        )}
                    </div>
                </div>
            )}

            {loading ? (
                <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading detected skills...
                </div>

            ) : skills.length === 0 ? (
                <p className="text-gray-500">
                    No saved AI-detected skills found.
                    Analyze a PDF resume first.
                </p>

            ) : (
                <>
                    <div className="flex items-center justify-between mb-3">
                        <span className="text-sm text-gray-600">
                            {selected.length} of{" "}
                            {skills.length} selected
                        </span>

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={toggleAll}
                            disabled={saving}
                        >
                            {selected.length ===
                            skills.length
                                ? "Deselect All"
                                : "Select All"}
                        </Button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {skills.map((skill) => (
                            <label
                                key={skill}
                                className="flex items-center gap-3 border rounded-lg p-3 cursor-pointer hover:bg-gray-50"
                            >
                                <input
                                    type="checkbox"
                                    checked={
                                        selected.includes(
                                            skill
                                        )
                                    }
                                    onChange={() =>
                                        toggleSkill(skill)
                                    }
                                    disabled={saving}
                                    className="h-4 w-4"
                                />

                                <span className="text-sm">
                                    {skill}
                                </span>
                            </label>
                        ))}
                    </div>

                    <Button
                        onClick={approveSkills}
                        disabled={
                            saving ||
                            selected.length === 0
                        }
                        className="mt-5 bg-purple-600 hover:bg-purple-700"
                    >
                        {saving && (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        )}

                        Approve {selected.length} Selected Skills
                    </Button>
                </>
            )}
        </div>
    );
};

export default AIDetectedSkills;
