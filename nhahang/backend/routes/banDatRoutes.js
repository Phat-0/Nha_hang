// routes/banDatRoutes.js
import express from "express";
import {
  getAllBanDat,
  getBanDatById,
  createBanDat,
  updateBanDat,
  deleteBanDat,
} from "../controllers/banDatController.js";

const router = express.Router();

router.get("/", getAllBanDat);
router.get("/:ma_dat", getBanDatById);
router.post("/", createBanDat);
router.put("/:ma_dat", updateBanDat);
router.delete("/:ma_dat", deleteBanDat);

export default router;
