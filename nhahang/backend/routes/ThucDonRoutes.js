import express from "express";
import upload from "../middleware/upload.js";
import {
  getAllMon,
  getMonById,
  createMon,
  updateMon,
  deleteMon,
  toggleNoiBat,
  searchMon,
} from "../controllers/ThucDonController.js";

const router = express.Router();

router.get("/", getAllMon);
router.get("/search", searchMon);
router.get("/:ma_mon", getMonById);
router.post("/", upload.single("anh"), createMon);
router.put("/:ma_mon", upload.single("anh"), updateMon);
router.patch("/:ma_mon/noibat", toggleNoiBat);
router.delete("/:ma_mon", deleteMon);

export default router;
