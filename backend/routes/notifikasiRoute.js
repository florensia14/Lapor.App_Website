import express from "express";
import verifyToken from "../middleware/authMiddleware.js";
import {
  getNotifikasi,
  markAsRead
} from "../controllers/notifikasiController.js";

const router = express.Router();

// user & admin lihat notif masing-masing
router.get("/", verifyToken, getNotifikasi);

// mark read
router.patch("/:id", verifyToken, markAsRead);

export default router;