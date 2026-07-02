import db from "../database.js";
import bcrypt from "bcrypt";

// get users
export async function getUsers(req, res) {
  try {
    const [users] = await db.query(
      `SELECT id, nama, email, role, status, foto_profil FROM users`
    );
    res.json(users);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
}

// CREATE USER
export async function createUser(req, res) {
  try {
    const { nama, email, password, role } = req.body;

    const hash = await bcrypt.hash(password, 10);

    // foto_profil opsional — dari uploadMiddleware kalau ada
    const fotoProfil = req.file ? req.file.filename : null;

    await db.query(
      `INSERT INTO users (nama, email, password, role, status, foto_profil)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [nama, email, hash, role, "approved", fotoProfil]
    );

    res.json({ message: "User berhasil ditambah" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
}

// UPDATE USER
// — password opsional (kosong = tidak diubah)
// — foto_profil opsional (tidak kirim = tidak diubah)
export async function updateUser(req, res) {
  try {
    const id = req.params.id;
    const { nama, email, password, role } = req.body;

    // Foto: ada file baru → pakai filename baru, tidak ada → COALESCE jaga nilai lama
    const fotoProfil = req.file ? req.file.filename : null;

    if (password && password.trim() !== "") {
      // Update dengan password baru
      const hash = await bcrypt.hash(password, 10);
      await db.query(
        `UPDATE users
         SET nama=?, email=?, password=?, role=?,
             foto_profil=COALESCE(?, foto_profil)
         WHERE id=?`,
        [nama, email, hash, role, fotoProfil, id]
      );
    } else {
      // Update tanpa ubah password
      await db.query(
        `UPDATE users
         SET nama=?, email=?, role=?,
             foto_profil=COALESCE(?, foto_profil)
         WHERE id=?`,
        [nama, email, role, fotoProfil, id]
      );
    }

    res.json({ message: "User berhasil diupdate" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
}

// DELETE USER
export async function deleteUser(req, res) {
  try {
    const id = req.params.id;
    await db.query(`DELETE FROM users WHERE id=?`, [id]);
    res.json({ message: "User berhasil dihapus" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
}

// PROFILE — ambil data login user sendiri
export async function getProfile(req, res) {
  try {
    const userId = req.user.id;

    const [user] = await db.query(
      `SELECT id, nama, email, role, status, foto_profil
       FROM users
       WHERE id=?`,
      [userId]
    );

    if (user.length === 0) {
      return res.status(404).json({
        message: "User tidak ditemukan",
      });
    }

    res.json(user[0]);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      message: "Server error",
    });
  }
}

export async function updateProfile(req, res) {
  try {
    const userId = req.user.id;
    const { nama, email } = req.body;
    const fotoProfil = req.file ? req.file.filename : null;

    await db.query(
      `UPDATE users
       SET nama=?, email=?, foto_profil=COALESCE(?, foto_profil)
       WHERE id=?`,
      [nama, email, fotoProfil, userId]
    );

    res.json({ message: "Profile berhasil diperbarui" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
}

// PENDING USERS — hanya superadmin
export async function getPendingUsers(req, res) {
  try {
    if (req.user.role !== "superadmin") {
      return res.status(403).json({ message: "Akses ditolak" });
    }
    const [users] = await db.query(
      `SELECT id, nama, email, role, status FROM users WHERE status='pending'`
    );
    res.json(users);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
}

// APPROVE USER — hanya superadmin
export async function approveUser(req, res) {
  try {
    if (req.user.role !== "superadmin") {
      return res.status(403).json({ message: "Akses ditolak" });
    }
    const id = req.params.id;
    await db.query(`UPDATE users SET status='approved' WHERE id=?`, [id]);
    res.json({ message: "User berhasil disetujui" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
}

// REJECT USER — hanya superadmin
export async function rejectUser(req, res) {
  try {
    if (req.user.role !== "superadmin") {
      return res.status(403).json({ message: "Akses ditolak" });
    }
    const id = req.params.id;
    await db.query(`UPDATE users SET status='rejected' WHERE id=?`, [id]);
    res.json({ message: "User berhasil ditolak" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
}

// CHANGE PASSWORD
export async function changePassword(req, res) {
  try {
    const userId = req.user.id;
    const { password } = req.body;
    const hash = await bcrypt.hash(password, 10);
    await db.query(`UPDATE users SET password=? WHERE id=?`, [hash, userId]);
    res.json({ message: "Password berhasil diubah" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
}