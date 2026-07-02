import express from "express";
import verifyToken from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
import {
  getLaporan,
  getDetailLaporan,
  getLaporanSaya,
  getLaporanByKategori,
  getDashboardStatistik,
  createLaporan,
  updateLaporan,
  updateStatusLaporan,
  deleteLaporan,
} from "../controllers/laporanController.js";

const laporanRouter = express.Router();

const adminOnly  = roleMiddleware("admin", "superadmin");
const multiUpload = upload.array("gambar", 5);

// ── GET ───────────────────────────────────────────────────────────────────────
laporanRouter.get("/",                                          getLaporan           );
laporanRouter.get("/saya/me",         verifyToken,              getLaporanSaya       );
laporanRouter.get("/admin/statistik", verifyToken, adminOnly,   getDashboardStatistik);
laporanRouter.get("/kategori/:id",                              getLaporanByKategori );
laporanRouter.get("/:id",                                       getDetailLaporan     );

// ── POST ──────────────────────────────────────────────────────────────────────
laporanRouter.post("/", verifyToken, multiUpload, createLaporan);

// ── PUT ───────────────────────────────────────────────────────────────────────
laporanRouter.put("/:id", verifyToken, multiUpload, updateLaporan);

// ── PATCH ─────────────────────────────────────────────────────────────────────
laporanRouter.patch("/status/:id", verifyToken, adminOnly, updateStatusLaporan);

// ── DELETE ────────────────────────────────────────────────────────────────────
laporanRouter.delete("/:id", verifyToken, deleteLaporan);

export default laporanRouter;
