import db from "../database.js";

// GET COMMENTS BY LAPORAN ID
export async function getComments(req, res) {
  try {
    const { laporan_id } = req.query;

    if (!laporan_id) {
      return res.status(400).json({ message: "laporan_id wajib diisi" });
    }

    const [comments] = await db.query(
      `
      SELECT
        comments.id,
        comments.komentar,
        comments.created_at,
        comments.updated_at,
        comments.user_id,
        users.nama,
        users.foto_profil,
        users.role,
        COUNT(comment_likes.id) AS like_count
      FROM comments
      JOIN users ON comments.user_id = users.id
      LEFT JOIN comment_likes ON comments.id = comment_likes.comment_id
      WHERE comments.laporan_id = ?
      GROUP BY comments.id
      ORDER BY comments.created_at DESC
      `,
      [laporan_id]
    );

    res.json(comments);
  } catch (error) {
    res.status(500).json({ message: "Gagal mengambil komentar", error: error.message });
  }
}

// CREATE COMMENT
export async function createComment(req, res) {
  try {
    const { laporan_id, komentar } = req.body;

    if (!laporan_id || !komentar?.trim()) {
      return res.status(400).json({ message: "laporan_id dan komentar wajib diisi" });
    }

    const [result] = await db.query(
      "INSERT INTO comments (laporan_id, user_id, komentar) VALUES (?, ?, ?)",
      [laporan_id, req.user.id, komentar]
    );

    // ✅ Kirim notifikasi ke pemilik laporan jika yang komen adalah admin/superadmin
    if (req.user.role === "admin" || req.user.role === "superadmin") {
      const [laporan] = await db.query(
        "SELECT user_id, judul FROM laporan WHERE id = ?",
        [laporan_id]
      );

      if (laporan.length > 0 && laporan[0].user_id !== req.user.id) {
        const roleLabel = req.user.role === "superadmin" ? "Super Admin" : "Admin";
        await db.query(
          `INSERT INTO notifikasi (user_id, laporan_id, pesan) VALUES (?, ?, ?)`,
          [
            laporan[0].user_id,
            laporan_id,
            `${roleLabel} memberikan tanggapan pada laporan "${laporan[0].judul}"`,
          ]
        );
      }
    }

    // Return komentar yang baru dibuat beserta nama user
    const [newComment] = await db.query(
      `
      SELECT
        comments.id,
        comments.komentar,
        comments.created_at,
        comments.updated_at,
        comments.user_id,
        users.nama,
        users.foto_profil,
        users.role,
        0 AS like_count
      FROM comments
      JOIN users ON comments.user_id = users.id
      WHERE comments.id = ?
      `,
      [result.insertId]
    );

    res.json({ message: "Komentar berhasil ditambah", data: newComment[0] });
  } catch (error) {
    console.error("=================================");
    console.error("ERROR CREATE KOMENTAR");
    console.error(error);
    console.error("MESSAGE:", error.message);
    console.error("CODE:", error.code);
    console.error("SQL:", error.sqlMessage);
    console.error("=================================");

    return res.status(500).json({
      message: error.message,
      code: error.code,
      sql: error.sqlMessage,
    });
  }
}

// UPDATE COMMENT
export async function updateComment(req, res) {
  try {
    const { id } = req.params;
    const { komentar } = req.body;

    if (!komentar?.trim()) {
      return res.status(400).json({ message: "Komentar tidak boleh kosong" });
    }

    const [existing] = await db.query("SELECT * FROM comments WHERE id = ?", [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: "Komentar tidak ditemukan" });
    }
    if (existing[0].user_id !== req.user.id) {
      return res.status(403).json({ message: "Tidak punya akses" });
    }

    await db.query("UPDATE comments SET komentar = ? WHERE id = ?", [komentar, id]);

    res.json({ message: "Komentar berhasil diupdate" });
  } catch (error) {
    res.status(500).json({ message: "Gagal update komentar", error: error.message });
  }
}

// DELETE COMMENT
export async function deleteComment(req, res) {
  try {
    const { id } = req.params;

    const [existing] = await db.query("SELECT * FROM comments WHERE id = ?", [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: "Komentar tidak ditemukan" });
    }

    if (req.user.role === "user" && existing[0].user_id !== req.user.id) {
      return res.status(403).json({ message: "Tidak punya akses" });
    }

    await db.query("DELETE FROM comments WHERE id = ?", [id]);

    res.json({ message: "Komentar berhasil dihapus" });
  } catch (error) {
    res.status(500).json({ message: "Gagal menghapus komentar", error: error.message });
  }
}

// TOGGLE LIKE KOMENTAR
export async function toggleLike(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const [existing] = await db.query(
      "SELECT * FROM comment_likes WHERE comment_id = ? AND user_id = ?",
      [id, userId]
    );

    if (existing.length > 0) {
      // Sudah like → unlike
      await db.query(
        "DELETE FROM comment_likes WHERE comment_id = ? AND user_id = ?",
        [id, userId]
      );
    } else {
      // Belum like → like
      await db.query(
        "INSERT INTO comment_likes (comment_id, user_id) VALUES (?, ?)",
        [id, userId]
      );

      const [commentData] = await db.query(
        `
        SELECT
          c.user_id,
          c.laporan_id,
          l.judul
        FROM comments c
        JOIN laporan l ON l.id = c.laporan_id
        WHERE c.id = ?
        `,
        [id]
      );

      if (commentData.length > 0 && commentData[0].user_id !== userId) {
        const commentOwner = commentData[0];

        // ✅ Bedakan pesan notif jika yang like adalah admin/superadmin
        let pesanNotif;
        if (req.user.role === "admin" || req.user.role === "superadmin") {
          const roleLabel = req.user.role === "superadmin" ? "Super Admin" : "Admin";
          pesanNotif = `${roleLabel} menyukai komentar Anda pada laporan "${commentOwner.judul}"`;
        } else {
          const [userData] = await db.query(
            "SELECT nama FROM users WHERE id = ?",
            [userId]
          );
          const likerName = userData[0]?.nama || "Seseorang";
          pesanNotif = `${likerName} menyukai komentar Anda pada laporan "${commentOwner.judul}"`;
        }

        await db.query(
          `INSERT INTO notifikasi (user_id, laporan_id, pesan) VALUES (?, ?, ?)`,
          [commentOwner.user_id, commentOwner.laporan_id, pesanNotif]
        );
      }
    }

    const [[{ total }]] = await db.query(
      "SELECT COUNT(*) AS total FROM comment_likes WHERE comment_id = ?",
      [id]
    );

    res.json({
      liked: existing.length === 0,
      like_count: total,
    });
  } catch (error) {
    res.status(500).json({ message: "Gagal toggle like", error: error.message });
  }
}

// GET LIKES STATUS
export async function getLikeStatus(req, res) {
  try {
    const { laporan_id } = req.query;
    const userId = req.user.id;

    const [likes] = await db.query(
      `
      SELECT comment_likes.comment_id
      FROM comment_likes
      JOIN comments ON comment_likes.comment_id = comments.id
      WHERE comments.laporan_id = ? AND comment_likes.user_id = ?
      `,
      [laporan_id, userId]
    );

    res.json(likes.map((l) => l.comment_id));
  } catch (error) {
    res.status(500).json({ message: "Gagal ambil status like", error: error.message });
  }
}

// GET ALL COMMENTS (admin)
export async function getAllComments(req, res) {
  try {
    const [comments] = await db.query(
      `
      SELECT
        comments.id,
        comments.komentar,
        comments.created_at,
        comments.laporan_id,
        comments.user_id,
        users.nama,
        users.role,
        laporan.judul,
        categories.nama_kategori,
        COUNT(comment_likes.id) AS like_count
      FROM comments
      JOIN users ON comments.user_id = users.id
      JOIN laporan ON comments.laporan_id = laporan.id
      JOIN categories ON laporan.category_id = categories.id
      LEFT JOIN comment_likes ON comments.id = comment_likes.comment_id
      GROUP BY comments.id
      ORDER BY comments.created_at DESC
      `
    );

    res.json(comments);
  } catch (error) {
    res.status(500).json({
      message: "Gagal mengambil semua komentar",
      error: error.message,
    });
  }
}