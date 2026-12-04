
import express from "express";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import authorizeRoles from "../middlewares/authorizeRoles.js";

import {
    getCompany,
    getCompanyById,
    registerCompany,
    updateCompany
} from "../controllers/company.controller.js";

import { singleUpload } from "../middlewares/mutler.js";

const router = express.Router();

router.post(
    "/register",
    isAuthenticated,
    authorizeRoles("recruiter"),
    registerCompany
);

router.get(
    "/get",
    isAuthenticated,
    authorizeRoles("recruiter"),
    getCompany
);

router.get(
    "/get/:id",
    isAuthenticated,
    authorizeRoles("recruiter"),
    getCompanyById
);

router.put(
    "/update/:id",
    isAuthenticated,
    authorizeRoles("recruiter"),
    singleUpload,
    updateCompany
);

export default router;
