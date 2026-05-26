// js/api.js — Tous les appels API vers le backend
const API = "http://localhost:3001/api";

async function req(method, url, data) {
  const opts = { method, headers: { "Content-Type": "application/json" } };
  if (data) opts.body = JSON.stringify(data);
  const res  = await fetch(API + url, opts);
  const json = await res.json();
  if (!res.ok) throw new Error(json.erreur || "Erreur serveur");
  return json;
}

const api = {
  // Médicaments
  getMedicaments:   (q)    => req("GET",    `/medicaments${q ? "?q="+encodeURIComponent(q) : ""}`),
  getMedicament:    (id)   => req("GET",    `/medicaments/${id}`),
  scanBarcode:      (code) => req("GET",    `/medicaments/scan/${encodeURIComponent(code)}`),
  creerMedicament:  (d)    => req("POST",   "/medicaments", d),
  modifMedicament:  (id,d) => req("PUT",    `/medicaments/${id}`, d),
  suppMedicament:   (id)   => req("DELETE", `/medicaments/${id}`),

  // Entrées
  getEntrees:  (mois, annee) => req("GET",    `/entrees${mois ? `?mois=${mois}&annee=${annee}` : ""}`),
  creerEntree: (d)           => req("POST",   "/entrees", d),
  suppEntree:  (id)          => req("DELETE", `/entrees/${id}`),

  // Ventes
  getVentes:  (mois, annee) => req("GET",    `/ventes${mois ? `?mois=${mois}&annee=${annee}` : ""}`),
  creerVente: (d)           => req("POST",   "/ventes", d),
  suppVente:  (id)          => req("DELETE", `/ventes/${id}`),

  // Dashboard
  getDashboard: ()           => req("GET", "/dashboard"),
  getBilan:     (mois,annee) => req("GET", `/dashboard/bilan?mois=${mois}&annee=${annee}`),
};
