// routes/DonMonRoutes.js
import express from "express";
import {
  getAllDon,
  getDonById,
  createDon,
  updateDon,
  deleteDon,
  searchDon,
  getDonByTableTaicho,
  cancelDon,
  getRevenueByDay, 
} from "../controllers/DonMonController.js";

const router = express.Router();

router.get("/taicho/:so_ban", getDonByTableTaicho);
router.get("/revenue-by-day", getRevenueByDay);

router.get("/", getAllDon);
router.get("/search", searchDon);
router.get("/:ma_don", getDonById);
router.post("/", createDon);
router.put("/:ma_don", updateDon);
router.delete("/:ma_don", deleteDon);

router.post("/:id/cancel", cancelDon);

export default router;
