
import React, { useEffect, useState } from "react";
import Navbar from "../shared/Navbar";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Button } from "../ui/button";
import axios from "axios";
import { toast } from "sonner";
import { useNavigate, useParams } from "react-router-dom";
import { JOB_API_END_POINT } from "@/utils/constant";

const EditJob = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [input, setInput] = useState({
        title: "",
        description: "",
        requirements: "",
        salary: "",
        location: "",
        jobType: "",
        experience: "",
        position: ""
    });

    useEffect(() => {
        const fetchJob = async () => {
            try {
                const res = await axios.get(
                    `${JOB_API_END_POINT}/get/${id}`,
                    { withCredentials: true }
                );

                if (res.data.success) {
                    const job = res.data.job;

                    setInput({
                        title: job.title || "",
                        description: job.description || "",
                        requirements: job.requirements?.join(", ") || "",
                        salary: String(job.salary ?? ""),
                        location: job.location || "",
                        jobType: job.jobType || "",
                        experience: String(job.experienceLevel ?? ""),
                        position: String(job.position ?? "")
                    });
                }
            } catch (error) {
                toast.error(
                    error.response?.data?.message ||
                    "Unable to load job"
                );
            } finally {
                setLoading(false);
            }
        };

        fetchJob();
    }, [id]);

    const changeHandler = (e) => {
        setInput({
            ...input,
            [e.target.name]: e.target.value
        });
    };

    const submitHandler = async (e) => {
        e.preventDefault();
        setSaving(true);

        try {
            const res = await axios.put(
                `${JOB_API_END_POINT}/update/${id}`,
                input,
                { withCredentials: true }
            );

            if (res.data.success) {
                toast.success("Job updated successfully");
                navigate("/admin/jobs");
            }
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to update job"
            );
        } finally {
            setSaving(false);
        }
    };

    const fields = [
        { label: "Job Title", name: "title", type: "text" },
        { label: "Description", name: "description", type: "text" },
        { label: "Requirements (comma separated)", name: "requirements", type: "text" },
        { label: "Salary", name: "salary", type: "number" },
        { label: "Location", name: "location", type: "text" },
        { label: "Job Type", name: "jobType", type: "text" },
        { label: "Experience (years)", name: "experience", type: "number" },
        { label: "Number of Positions", name: "position", type: "number" }
    ];

    return (
        <div>
            <Navbar />

            <div className="max-w-3xl mx-auto my-10 p-8 border rounded-lg shadow-md">
                <h1 className="text-2xl font-bold mb-6">
                    Edit Job
                </h1>

                {loading ? (
                    <p>Loading job details...</p>
                ) : (
                    <form onSubmit={submitHandler}>
                        <div className="grid grid-cols-2 gap-4">
                            {fields.map((field) => (
                                <div key={field.name}>
                                    <Label>{field.label}</Label>
                                    <Input
                                        type={field.type}
                                        name={field.name}
                                        value={input[field.name]}
                                        onChange={changeHandler}
                                        min={field.type === "number" ? "0" : undefined}
                                        required
                                        className="my-2"
                                    />
                                </div>
                            ))}
                        </div>

                        <div className="flex gap-4 mt-6">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => navigate("/admin/jobs")}
                            >
                                Cancel
                            </Button>

                            <Button type="submit" disabled={saving}>
                                {saving ? "Saving..." : "Update Job"}
                            </Button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};

export default EditJob;
