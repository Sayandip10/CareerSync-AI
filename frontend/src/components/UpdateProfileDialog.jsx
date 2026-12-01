
import React, { useEffect, useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle
} from "./ui/dialog";

import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "./ui/avatar";
import { Loader2, Camera } from "lucide-react";

import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import { toast } from "sonner";

import { USER_API_END_POINT } from "@/utils/constant";
import { setUser } from "@/redux/authSlice";

const initialValues = (user) => ({
    fullname: user?.fullname || "",
    email: user?.email || "",
    phoneNumber: String(user?.phoneNumber ?? ""),
    bio: user?.profile?.bio || "",
    skills: Array.isArray(user?.profile?.skills)
        ? user.profile.skills.join(", ")
        : "",
    file: null,
    profilePhoto: null
});

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const UpdateProfileDialog = ({ open, setOpen }) => {
    const dispatch = useDispatch();
    const { user } = useSelector((store) => store.auth);

    const [loading, setLoading] = useState(false);
    const [input, setInput] = useState(() => initialValues(user));
    const [photoPreview, setPhotoPreview] = useState("");

    useEffect(() => {
        if (open) {
            setInput(initialValues(user));
        }
    }, [open, user]);

    useEffect(() => {
        if (!(input.profilePhoto instanceof File)) {
            setPhotoPreview("");
            return;
        }

        const objectUrl = URL.createObjectURL(input.profilePhoto);
        setPhotoPreview(objectUrl);

        return () => URL.revokeObjectURL(objectUrl);
    }, [input.profilePhoto]);

    const changeHandler = (e) => {
        const { name, value } = e.target;

        setInput((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const resumeHandler = (e) => {
        const file = e.target.files?.[0];

        if (!file) {
            setInput((prev) => ({ ...prev, file: null }));
            return;
        }

        if (
            file.type !== "application/pdf" ||
            file.size > MAX_FILE_SIZE
        ) {
            toast.error("Select a PDF resume smaller than 5 MB");
            e.target.value = "";
            setInput((prev) => ({ ...prev, file: null }));
            return;
        }

        setInput((prev) => ({
            ...prev,
            file
        }));
    };

    const photoHandler = (e) => {
        const file = e.target.files?.[0];

        if (!file) {
            setInput((prev) => ({
                ...prev,
                profilePhoto: null
            }));
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            toast.error("Select a JPG, PNG or WEBP image");
            e.target.value = "";
            return;
        }

        if (file.size > MAX_FILE_SIZE) {
            toast.error("Profile photo must be smaller than 5 MB");
            e.target.value = "";
            return;
        }

        setInput((prev) => ({
            ...prev,
            profilePhoto: file
        }));
    };

    const submitHandler = async (e) => {
        e.preventDefault();

        if (!input.fullname.trim()) {
            toast.error("Full name is required");
            return;
        }

        if (!/^\d{10,15}$/.test(input.phoneNumber.trim())) {
            toast.error("Enter a valid phone number");
            return;
        }

        const formData = new FormData();

        formData.append("fullname", input.fullname.trim());
        formData.append("email", input.email.trim());
        formData.append("phoneNumber", input.phoneNumber.trim());
        formData.append("bio", input.bio);
        formData.append("skills", input.skills);

        if (input.file instanceof File) {
            formData.append("file", input.file);
        }

        if (input.profilePhoto instanceof File) {
            formData.append("profilePhoto", input.profilePhoto);
        }

        try {
            setLoading(true);

            const response = await axios.post(
                `${USER_API_END_POINT}/profile/update`,
                formData,
                {
                    withCredentials: true,
                    timeout: 60000
                }
            );

            if (response.data?.success) {
                dispatch(setUser(response.data.user));
                toast.success(
                    response.data.message ||
                    "Profile updated successfully"
                );
                setOpen(false);
            } else {
                toast.error(
                    response.data?.message ||
                    "Unable to update profile"
                );
            }
        } catch (error) {
            console.error("Profile update failed:", error);

            toast.error(
                error.response?.data?.message ||
                "Unable to update profile"
            );
        } finally {
            setLoading(false);
        }
    };

    const displayedPhoto =
        photoPreview ||
        user?.profile?.profilePhoto ||
        "";

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                if (!loading) setOpen(value);
            }}
        >
            <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Update Profile</DialogTitle>
                </DialogHeader>

                <form onSubmit={submitHandler}>
                    <div className="grid gap-4 py-4">

                        {/* Profile photo */}
                        <div className="flex flex-col items-center gap-3">
                            <Avatar className="h-24 w-24">
                                <AvatarImage
                                    src={displayedPhoto}
                                    alt="Profile photo"
                                />
                                <AvatarFallback>
                                    {input.fullname
                                        ?.charAt(0)
                                        ?.toUpperCase() || "U"}
                                </AvatarFallback>
                            </Avatar>

                            <div className="w-full space-y-2">
                                <Label htmlFor="profilePhoto">
                                    <Camera className="inline h-4 w-4 mr-2" />
                                    Change Profile Photo
                                </Label>

                                <Input
                                    id="profilePhoto"
                                    name="profilePhoto"
                                    type="file"
                                    accept=".jpg,.jpeg,.png,.webp"
                                    onChange={photoHandler}
                                    disabled={loading}
                                />

                                <p className="text-xs text-gray-500">
                                    Optional. JPG, PNG or WEBP. Maximum 5 MB.
                                </p>
                            </div>
                        </div>

                        {/* Name */}
                        <div className="space-y-2">
                            <Label htmlFor="fullname">Full Name</Label>
                            <Input
                                id="fullname"
                                name="fullname"
                                value={input.fullname}
                                onChange={changeHandler}
                                disabled={loading}
                                maxLength={100}
                                required
                            />
                        </div>

                        {/* Email */}
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                value={input.email}
                                onChange={changeHandler}
                                disabled={loading}
                                required
                            />
                        </div>

                        {/* Phone */}
                        <div className="space-y-2">
                            <Label htmlFor="phoneNumber">
                                Phone Number
                            </Label>
                            <Input
                                id="phoneNumber"
                                name="phoneNumber"
                                type="tel"
                                value={input.phoneNumber}
                                onChange={changeHandler}
                                disabled={loading}
                                required
                            />
                        </div>

                        {/* Bio */}
                        <div className="space-y-2">
                            <Label htmlFor="bio">Bio</Label>
                            <Input
                                id="bio"
                                name="bio"
                                value={input.bio}
                                onChange={changeHandler}
                                disabled={loading}
                                maxLength={1000}
                                placeholder="Tell recruiters about yourself"
                            />
                        </div>

                        {/* Skills */}
                        <div className="space-y-2">
                            <Label htmlFor="skills">My Skills</Label>
                            <Input
                                id="skills"
                                name="skills"
                                value={input.skills}
                                onChange={changeHandler}
                                disabled={loading}
                                placeholder="React, Node.js, Python"
                            />
                            <p className="text-xs text-gray-500">
                                Separate skills with commas.
                            </p>
                        </div>

                        {/* Resume */}
                        <div className="space-y-2">
                            <Label htmlFor="file">Resume (PDF)</Label>

                            {user?.profile?.resume && (
                                <a
                                    href={user.profile.resume}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block text-sm text-blue-600 hover:underline"
                                >
                                    View current resume
                                </a>
                            )}

                            <Input
                                id="file"
                                name="file"
                                type="file"
                                accept=".pdf,application/pdf"
                                onChange={resumeHandler}
                                disabled={loading}
                            />

                            <p className="text-xs text-gray-500">
                                Leave empty to keep your existing resume.
                                Maximum 5 MB.
                            </p>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setOpen(false)}
                            disabled={loading}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            disabled={loading}
                            className="bg-purple-600 hover:bg-purple-700"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                "Save Changes"
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default UpdateProfileDialog;
