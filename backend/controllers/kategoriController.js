import db from "../database.js";

export async function getKategori(req, res) {
  const [kategori] = await db.query(
    "SELECT * FROM categories"
  );

  res.json(kategori);
}