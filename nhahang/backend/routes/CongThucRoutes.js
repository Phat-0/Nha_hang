// routes/CongThucRoutes.js
import express from "express";
import {
  getCongThucByMon,
  createCongThuc,
  updateCongThuc,
  deleteCongThuc,
} from "../controllers/CongThucController.js";

const router = express.Router();

router.get("/:ma_mon", getCongThucByMon);
router.post("/", createCongThuc);
router.put("/:ma_ct", updateCongThuc);
router.delete("/:ma_ct", deleteCongThuc);

export default router;
