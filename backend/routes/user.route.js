
import express from "express";

import {
    login,
    logout,
    register,
    updateProfile
} from "../controllers/user.controller.js";

import isAuthenticated from "../middlewares/isAuthenticated.js";

import {
    singleUpload,
    profileUpload
} from "../middlewares/mutler.js";

const router = express.Router();

router.post("/register", singleUpload, register);
router.post("/login", login);
router.get("/logout", logout);

router.post(
    "/profile/update",
    isAuthenticated,
    profileUpload,
    updateProfile
);

export default router;
