import db from "../database.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// ── REGISTER ──────────────────────────────────────────────────────────────────

export async function register(req, res) {
  try {
    const { nama, email, password } = req.body;

    const [checkEmail] = await db.query(
      `SELECT * FROM users WHERE email = ?`, [email]
    );

    if (checkEmail.length > 0) {
      return res.status(400).json({ message: "Email sudah digunakan" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await db.query(
      `INSERT INTO users (nama, email, password, role, status) VALUES (?, ?, ?, ?, ?)`,
      [nama, email, hashedPassword, "user", "pending"]
    );

    res.status(201).json({ message: "Register berhasil, tunggu persetujuan super admin" });
  } catch (error) {
    console.log("REGISTER ERROR:", error);
    res.status(500).json({ message: error.message });
  }
}

// ── LOGIN ─────────────────────────────────────────────────────────────────────

export async function login(req, res) {
  try {
    const { email, password } = req.body;

    const [rows] = await db.query(
      `SELECT * FROM users WHERE email = ?`, [email]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "User tidak ditemukan" });
    }

    const user = rows[0];

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Password salah" });
    }

    if (user.status === "pending") {
      return res.status(403).json({ message: "Akun anda belum disetujui admin" });
    }

    if (user.status === "rejected") {
      return res.status(403).json({ message: "Akun anda ditolak admin" });
    }

    // Set status online
    await db.query(`UPDATE users SET status = 'online' WHERE id = ?`, [user.id]);

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.status(200).json({
      message: "Login berhasil",
      token,
      user: { id: user.id, nama: user.nama, email: user.email, role: user.role },
    });
  } catch (error) {
    console.log("LOGIN ERROR:", error);
    res.status(500).json({ message: error.message });
  }
}

// ── LOGOUT ────────────────────────────────────────────────────────────────────

export async function logout(req, res) {
  try {
    await db.query(`UPDATE users SET status = 'offline' WHERE id = ?`, [req.user.id]);
    res.json({ message: "Logout berhasil" });
  } catch (error) {
    console.log("LOGOUT ERROR:", error);
    res.status(500).json({ message: error.message });
  }
}

// ── CHECK STATUS (untuk polling Register) ────────────────────────────────────

export async function checkStatus(req, res) {
  try {
    const { email } = req.query;
    if (!email) return res.status(400).json({ message: "Email diperlukan" });

    const [rows] = await db.query(
      `SELECT status FROM users WHERE email = ?`, [email]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "User tidak ditemukan" });
    }

    res.json({ status: rows[0].status });
  } catch (error) {
    console.log("CHECK STATUS ERROR:", error);
    res.status(500).json({ message: error.message });
  }
}