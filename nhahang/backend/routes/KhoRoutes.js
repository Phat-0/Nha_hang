import express from "express";
import {
  getAllKho,
  getKhoById,
  createKho,
  updateKho,
  deleteKho,
  searchKho,
} from "../controllers/KhoController.js";

const router = express.Router();

router.get("/", getAllKho);
router.get("/search", searchKho);
router.get("/:id", getKhoById);
router.post("/", createKho);
router.put("/:id", updateKho);
router.delete("/:id", deleteKho);

export default router;
