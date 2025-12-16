// routes/BanRoutes.js
import express from "express";
import {
  getAllBans,
  getBanById,
  createBan,
  updateBan,
  deleteBan,
  searchBan,
  getBanHistory,
  addBanHistory,
  checkoutBan,
  closeBanTable,   
} from "../controllers/BanController.js";

const router = express.Router();


router.get("/", getAllBans);
router.get("/search", searchBan);
router.get("/:id", getBanById);
router.post("/", createBan);
router.put("/:id", updateBan);
router.delete("/:id", deleteBan);
router.get("/:id/history", getBanHistory);
router.post("/history", addBanHistory);
router.post("/checkout", checkoutBan);
router.post("/close-table", closeBanTable);

export default router;
