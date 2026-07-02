import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import authRoute from "./routes/authRoute.js";
import userRoute from "./routes/userRoute.js";
import kategoriRoute from "./routes/kategoriRoute.js";
import laporanRoute from "./routes/laporanRoute.js";
import komentarRoute from "./routes/komentarRoute.js";
import notifikasiRoute from "./routes/notifikasiRoute.js";
dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// static folder upload gambar
app.use("/uploads", express.static("uploads"));

// ROUTES
app.use("/api/auth", authRoute);
app.use("/api/users", userRoute);
app.use("/api/kategori", kategoriRoute);
app.use("/api/laporan", laporanRoute);
app.use("/api/komentar", komentarRoute);
app.use("/api/notifikasi", notifikasiRoute);

// root test
app.get("/", (req, res) => {
  res.send("LaporID API Running 🚀");
});

app.listen(process.env.PORT, () => {
  console.log(`Server running di port ${process.env.PORT}`);
});