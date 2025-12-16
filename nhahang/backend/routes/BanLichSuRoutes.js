// routes/BanLichSuRoutes.js
import express from "express";
import {
  getAllBanLichSu,
  getBanLichSuById,
  createBanLichSu,
  updateBanLichSu,
  deleteBanLichSu,
} from "../controllers/BanLichSuController.js";

const router = express.Router();

router.get("/", getAllBanLichSu);
router.get("/:id", getBanLichSuById);
router.post("/", createBanLichSu);
router.put("/:id", updateBanLichSu);
router.delete("/:id", deleteBanLichSu);


export default router;
