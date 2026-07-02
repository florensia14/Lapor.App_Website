import db from "../database.js";

// GET ALL LAPORAN
export async function getLaporan(req, res) {
  try {

    const {
      search,
      status,
      kategori
    } = req.query;


    let query = `
      SELECT
        laporan.id,
        users.nama,
        categories.nama_kategori,
        laporan.judul,
        laporan.deskripsi,
        laporan.gambar,
        laporan.status,
        laporan.created_at,
        laporan.latitude,
        laporan.longitude,
        laporan.lokasi

      FROM laporan

      JOIN users
      ON laporan.user_id = users.id

      JOIN categories
      ON laporan.category_id = categories.id

      WHERE 1=1
    `;

    const values = [];

    // SEARCH
    if (search) {
      query += `
        AND (
          laporan.judul LIKE ?
          OR laporan.deskripsi LIKE ?
          OR laporan.lokasi LIKE ?
        )
      `;

      values.push(
        `%${search}%`,
        `%${search}%`,
        `%${search}%`
      );
    }

    // FILTER STATUS
    if (status) {
      query += `
        AND laporan.status = ?
      `;

      values.push(status);
    }

    // FILTER KATEGORI
    if (kategori) {
      query += `
        AND laporan.category_id = ?
      `;

      values.push(kategori);
    }

    query += `
      ORDER BY laporan.created_at DESC
    `;

    const [laporan] = await db.query(
      query,
      values
    );

    if (laporan.length === 0) {
      return res.json([]);
    }
    res.json(laporan);

  } catch (error) {
    res.status(500).json({
      message: "Gagal mengambil laporan",
      error: error.message
    });
  }
}

// GET DETAIL LAPORAN
export async function getDetailLaporan(req, res) {
  try {
    const id = req.params.id;

    const [laporan] = await db.query(`
      SELECT
        laporan.*,
        users.nama,
        categories.nama_kategori

      FROM laporan

      JOIN users
        ON laporan.user_id = users.id

      JOIN categories
        ON laporan.category_id = categories.id

      WHERE laporan.id = ?
    `, [id]);

    if (laporan.length === 0) {
      return res.status(404).json({
        message: "Laporan tidak ditemukan"
      });
    }

    res.json(laporan[0]);

  } catch (error) {
    res.status(500).json({
      message: "Gagal mengambil detail laporan",
      error: error.message
    });
  }
}

// GET LAPORAN SAYA
export async function getLaporanSaya(req, res) {
  try {
    const userId = req.user.id;

    const [laporan] = await db.query(`
      SELECT
        laporan.*,
        categories.nama_kategori

      FROM laporan

      JOIN categories
        ON laporan.category_id = categories.id

      WHERE laporan.user_id = ?

      ORDER BY laporan.created_at DESC
    `, [userId]);

    res.json(laporan);

  } catch (error) {
    res.status(500).json({
      message: "Gagal mengambil laporan saya",
      error: error.message
    });
  }
}

// GET LAPORAN BY KATEGORI
export async function getLaporanByKategori(req, res) {
  try {
    const categoryId = req.params.id;

    const [laporan] = await db.query(`
      SELECT
        laporan.id,
        laporan.judul,
        laporan.deskripsi,
        laporan.gambar,
        laporan.status,
        laporan.created_at,
        laporan.lokasi,
        laporan.latitude,
        laporan.longitude,
        users.nama,
        categories.nama_kategori

      FROM laporan

      JOIN users
        ON laporan.user_id = users.id

      JOIN categories
        ON laporan.category_id = categories.id

      WHERE laporan.category_id = ?

      ORDER BY laporan.created_at DESC
    `, [categoryId]);

    res.json(laporan);

  } catch (error) {
    res.status(500).json({
      message: "Gagal mengambil laporan kategori",
      error: error.message
    });
  }
}

// CREATE LAPORAN
export async function createLaporan(req, res) {
  try {

    const {
      category_id,
      judul,
      deskripsi,
      lokasi,
      latitude,
      longitude
    } = req.body;

    // multiple gambar
    const gambar =
      req.files?.map((file) => file.filename) || [];

    const [result] = await db.query(
      `
      INSERT INTO laporan
      (
        user_id,
        category_id,
        judul,
        deskripsi,
        lokasi,
        latitude,
        longitude,
        gambar,
        status
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        req.user.id,
        category_id,
        judul,
        deskripsi,
        lokasi,
        latitude,
        longitude,

        // simpan array gambar jadi JSON
        JSON.stringify(gambar),

        "pending"
      ]
    );

    const laporanId = result.insertId;
    await db.query(
  `
  INSERT INTO notifikasi
  (
    user_id,
    laporan_id,
    pesan
  )
  VALUES (?, ?, ?)
  `,
  [
    req.user.id,
    laporanId,
    "Laporan berhasil dikirim dan sedang menunggu verifikasi admin"
  ]
);

    // cari admin
    const [admins] = await db.query(
      `
      SELECT id
      FROM users
      WHERE role IN ('admin', 'superadmin')
      `
    );

    // notif admin
    for (const admin of admins) {

      await db.query(
        `
        INSERT INTO notifikasi
        (
          user_id,
          laporan_id,
          pesan
        )
        VALUES (?, ?, ?)
        `,
        [
          admin.id,
          laporanId,
          `Laporan baru "${judul}" membutuhkan verifikasi`
        ]
      );

    }

    res.json({
      message: "Laporan berhasil ditambah"
    });


  } catch (error) {

    res.status(500).json({
      message: "Gagal membuat laporan",
      error: error.message
    });

  }
}

// UPDATE STATUS LAPORAN
export async function updateStatusLaporan(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    console.log("STATUS MASUK =", status);
    const validStatus = [
      "pending",
      "approved",
      "rejected"
    ];

    if (!validStatus.includes(status)) {
      return res.status(400).json({
        message: "Status tidak valid"
      });
    }

    const [data] = await db.query(
      `
      SELECT id, user_id, judul
      FROM laporan
      WHERE id = ?
      `,
      [id]
    );

    if (data.length === 0) {
      return res.status(404).json({
        message: "Laporan tidak ditemukan"
      });
    }

    const laporan = data[0];

    await db.query(
      `
      UPDATE laporan
      SET status = ?
      WHERE id = ?
      `,
      [status, id]
    );

    let pesan = "";

    if (status === "approved") {
      pesan =
        `Laporan Anda "${laporan.judul}" telah disetujui oleh admin`;
    }

    if (status === "rejected") {
      pesan =
        `Laporan Anda "${laporan.judul}" telah ditolak oleh admin`;
    }

    if (pesan) {
      await db.query(
        `
        INSERT INTO notifikasi
        (
          user_id,
          laporan_id,
          pesan
        )
        VALUES (?, ?, ?)
        `,
        [
          laporan.user_id,
          laporan.id,
          pesan
        ]
      );
    }

    res.json({
      message: "Status laporan berhasil diupdate"
    });

  } catch (error) {
    res.status(500).json({
      message: "Gagal update status laporan",
      error: error.message
    });
  }
}

// DELETE LAPORAN
export async function deleteLaporan(req, res) {
  try {
    const id = req.params.id;

    const [laporan] = await db.query(
      `
      SELECT *
      FROM laporan
      WHERE id = ?
      `,
      [id]
    );

    if (laporan.length === 0) {
      return res.status(404).json({
        message: "Laporan tidak ditemukan"
      });
    }

    const data = laporan[0];

    // user hanya bisa hapus laporan sendiri
    if (
      req.user.role === "user" &&
      data.user_id !== req.user.id
    ) {
      return res.status(403).json({
        message: "Tidak punya akses"
      });
    }

    await db.query(
      `
      DELETE FROM laporan
      WHERE id = ?
      `,
      [id]
    );

    res.json({
      message: "Laporan berhasil dihapus"
    });

  } catch (error) {
    res.status(500).json({
      message: "Gagal menghapus laporan",
      error: error.message
    });
  }
}

export async function updateLaporan(req, res) {
  try {
    const { id } = req.params;
    const { category_id, judul, deskripsi, lokasi, latitude, longitude } = req.body;
 
    const [laporan] = await db.query(`SELECT * FROM laporan WHERE id = ?`, [id]);
 
    if (laporan.length === 0) {
      return res.status(404).json({ message: "Laporan tidak ditemukan" });
    }
 
    // Gambar lama yang masih dipertahankan user (dikirim dari frontend)
    let gambarLama = [];
    try {
      gambarLama = JSON.parse(req.body.gambarLama || "[]");
    } catch {
      gambarLama = [];
    }
 
    // Gambar baru yang diupload user
    const gambarBaru = req.files?.map((file) => file.filename) || [];
 
    // Gabungkan gambar lama + baru
    const gambarFinal = JSON.stringify([...gambarLama, ...gambarBaru]);
 
    await db.query(
      `
      UPDATE laporan
      SET
        category_id = ?,
        judul = ?,
        deskripsi = ?,
        lokasi = ?,
        latitude = ?,
        longitude = ?,
        gambar = ?
      WHERE id = ?
      `,
      [category_id, judul, deskripsi, lokasi, latitude, longitude, gambarFinal, id]
    );
 
    res.json({ message: "Laporan berhasil diperbarui" });
  } catch (error) {
    res.status(500).json({ message: "Gagal update laporan", error: error.message });
  }
}

export async function getDashboardStatistik(req, res) {
  try {

    const [[totalLaporan]] = await db.query(`
      SELECT COUNT(*) AS total
      FROM laporan
    `);

    const [[menunggu]] = await db.query(`
      SELECT COUNT(*) AS total
      FROM laporan
      WHERE status = 'pending'
    `);

    const [[selesai]] = await db.query(`
      SELECT COUNT(*) AS total
      FROM laporan
      WHERE status = 'approved'
    `);

    const [[ditolak]] = await db.query(`
      SELECT COUNT(*) AS total
      FROM laporan
      WHERE status = 'rejected'
    `);

    const [[totalUser]] = await db.query(`
      SELECT COUNT(*) AS total
      FROM users
      WHERE role = 'user'
    `);

    res.json({
      totalLaporan: totalLaporan.total,
      menunggu: menunggu.total,
      selesai: selesai.total,
      ditolak: ditolak.total,
      totalUser: totalUser.total,
    });

  } catch (error) {

    res.status(500).json({
      message: "Gagal mengambil statistik",
      error: error.message
    });

  }
}

