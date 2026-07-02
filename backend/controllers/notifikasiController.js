import db from "../database.js";


 //GET NOTIFIKASI USER LOGIN
 // - user lihat notif sendiri
 // - admin juga lihat notif sendiri

export const getNotifikasi = async (req, res) => {
  try {
    const userId = req.user.id;

    const [data] = await db.query(
      `SELECT
        id,
        user_id,
        laporan_id,
        pesan,
        is_read,
        created_at
      FROM notifikasi
      WHERE user_id = ?
      AND is_read = FALSE
      ORDER BY created_at DESC`,
      [userId]
    );

    res.json(data);
  } catch (error) {
    res.status(500).json({
      message: "Gagal mengambil notifikasi",
      error: error.message
    });
  }
};


  // CREATE NOTIFIKASI
  // - dipakai sistem (auto notif)
  // - contoh: laporan baru / status berubah
 
export const createNotifikasi = async (req, res) => {
  try {
    const { user_id, pesan } = req.body;

    await db.query(
      `INSERT INTO notifikasi (user_id, pesan)
       VALUES (?, ?)`,
      [user_id, pesan]
    );

    res.json({
      message: "Notifikasi berhasil dibuat"
    });
  } catch (error) {
    res.status(500).json({
      message: "Gagal membuat notifikasi",
      error: error.message
    });
  }
};


//  MARK AS READ
//  - user klik notif → jadi sudah dibaca

export const markAsRead = async (req, res) => {
  try {
    const id = req.params.id;
    const userId = req.user.id;

    // pastikan notif milik user
    await db.query(
      `UPDATE notifikasi 
       SET is_read = true
       WHERE id = ? AND user_id = ?`,
      [id, userId]
    );

    res.json({
      message: "Notifikasi sudah dibaca"
    });
  } catch (error) {
    res.status(500).json({
      message: "Gagal update notifikasi",
      error: error.message
    });
  }
};

// DELETE NOTIFIKASI (optional)
export const deleteNotifikasi = async (req, res) => {
  try {
    const id = req.params.id;
    const userId = req.user.id;

    await db.query(
      `DELETE FROM notifikasi 
       WHERE id = ? AND user_id = ?`,
      [id, userId]
    );

    res.json({
      message: "Notifikasi dihapus"
    });
  } catch (error) {
    res.status(500).json({
      message: "Gagal menghapus notifikasi",
      error: error.message
    });
  }
};