// backend/routes/AuthRoutes.js
import express from "express";
import { register, login, me } from "../controllers/AuthController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", authMiddleware, me);

export default router;
