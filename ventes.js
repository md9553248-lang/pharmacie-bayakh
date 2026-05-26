const express = require("express");
const router  = express.Router();
const { db }  = require("../db/database");

router.get("/", (req, res) => {
  const { mois, annee } = req.query;
  let sql = `SELECT v.*, m.dosage FROM ventes v JOIN medicaments m ON m.id=v.medicament_id`;
  const params = [];
  if (mois && annee) {
    sql += ` WHERE strftime('%m',v.date_vente)=? AND strftime('%Y',v.date_vente)=?`;
    params.push(String(mois).padStart(2,"0"), String(annee));
  }
  sql += " ORDER BY v.date_vente DESC";
  res.json(db.all(sql, params));
});

router.post("/", (req, res) => {
  const { medicament_id, quantite, prix_unitaire, nom_client, date_vente } = req.body;
  if (!medicament_id || !quantite || quantite <= 0 || !prix_unitaire)
    return res.status(400).json({ erreur: "medicament_id, quantite et prix_unitaire obligatoires" });
  const med = db.get("SELECT * FROM medicaments WHERE id = ?", [medicament_id]);
  if (!med) return res.status(404).json({ erreur: "Médicament non trouvé" });
  if (med.quantite < quantite)
    return res.status(400).json({ erreur: `Stock insuffisant. Disponible: ${med.quantite}, demandé: ${quantite}` });

  const total = quantite * prix_unitaire;
  const r = db.run(
    `INSERT INTO ventes (medicament_id,nom_medicament,quantite,prix_unitaire,total,nom_client,date_vente) VALUES (?,?,?,?,?,?,?)`,
    [medicament_id, med.nom, quantite, prix_unitaire, total, nom_client||null, date_vente||null]
  );
  db.run(`UPDATE medicaments SET quantite=quantite-? WHERE id=?`, [quantite, medicament_id]);

  res.status(201).json(db.get("SELECT * FROM ventes WHERE id = ?", [r.lastInsertRowid]));
});

router.delete("/:id", (req, res) => {
  const vente = db.get("SELECT * FROM ventes WHERE id = ?", [req.params.id]);
  if (!vente) return res.status(404).json({ erreur: "Vente non trouvée" });
  db.run("DELETE FROM ventes WHERE id = ?", [req.params.id]);
  db.run(`UPDATE medicaments SET quantite=quantite+? WHERE id=?`, [vente.quantite, vente.medicament_id]);
  res.json({ message: "Vente annulée, stock remis à jour" });
});

module.exports = router;
