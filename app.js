// js/app.js — Navigation et initialisation principale

/* ── Navigation entre pages ─────────────────────────────────────────────── */
const pages = {
  dashboard:   { titre:"Tableau de bord",   charger: chargerDashboard },
  medicaments: { titre:"Médicaments",        charger: () => chargerMedicaments() },
  entrees:     { titre:"Entrées de stock",   charger: chargerPageEntrees },
  ventes:      { titre:"Ventes",             charger: chargerPageVentes },
  historique:  { titre:"Historique",         charger: chargerHistorique },
  bilan:       { titre:"Bilan mensuel",      charger: chargerPageBilan },
};

let pageActive = "dashboard";

function allerPage(nom) {
  if (!pages[nom]) return;
  pageActive = nom;

  // Pages visibles
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.getElementById("page-" + nom)?.classList.add("active");

  // Nav items actifs
  document.querySelectorAll(".nav-item").forEach(item => {
    item.classList.toggle("active", item.dataset.page === nom);
  });

  // Titre topbar
  document.getElementById("topbar-titre").textContent = pages[nom].titre;

  // Fermer sidebar mobile
  fermerSidebarMobile();

  // Charger les données
  pages[nom].charger();
}

/* ── Initialisation des pages avec filtres ─────────────────────────────── */
function chargerPageEntrees() {
  const mois  = document.getElementById("entrees-mois").value;
  const annee = document.getElementById("entrees-annee").value;
  chargerEntrees(mois, annee);
}

function chargerPageVentes() {
  const mois  = document.getElementById("ventes-mois").value;
  const annee = document.getElementById("ventes-annee").value;
  chargerVentes(mois, annee);
}

function chargerPageBilan() {
  const mois  = document.getElementById("bilan-mois").value;
  const annee = document.getElementById("bilan-annee").value;
  chargerBilan(mois, annee);
}

/* ── Historique complet ─────────────────────────────────────────────────── */
async function chargerHistorique() {
  const tbodyV = document.getElementById("histo-ventes-tbody");
  const tbodyE = document.getElementById("histo-entrees-tbody");

  tbodyV.innerHTML = `<tr><td colspan="6">${spinnerHtml()}</td></tr>`;
  tbodyE.innerHTML = `<tr><td colspan="6">${spinnerHtml()}</td></tr>`;

  try {
    const [ventes, entrees] = await Promise.all([api.getVentes(), api.getEntrees()]);

    // Ventes
    if (!ventes.length) {
      tbodyV.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">🛒</div><p>Aucune vente</p></div></td></tr>`;
    } else {
      tbodyV.innerHTML = ventes.map(v => `
        <tr>
          <td>${dateLocale(v.date_vente)}</td>
          <td><strong>${v.nom_medicament}</strong></td>
          <td>${v.nom_client || "—"}</td>
          <td>${v.quantite}</td>
          <td class="fw-700 text-vert">${fcfa(v.total)}</td>
          <td>
            <button class="btn btn-danger btn-sm btn-icon" onclick="annulerVenteHisto(${v.id},'${v.nom_medicament.replace(/'/g,"\\'")}')">🗑️</button>
          </td>
        </tr>`).join("");
    }

    // Entrées
    if (!entrees.length) {
      tbodyE.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">📦</div><p>Aucune entrée</p></div></td></tr>`;
    } else {
      tbodyE.innerHTML = entrees.map(e => `
        <tr>
          <td>${dateLocale(e.date_entree)}</td>
          <td><strong>${e.medicament_nom}</strong></td>
          <td>${e.fournisseur || "—"}</td>
          <td>${e.quantite}</td>
          <td>${e.prix_achat ? fcfa(e.prix_achat) : "—"}</td>
          <td>
            <button class="btn btn-danger btn-sm btn-icon" onclick="annulerEntreeHisto(${e.id})">🗑️</button>
          </td>
        </tr>`).join("");
    }
  } catch(e) { toast(e.message, "error"); }
}

async function annulerVenteHisto(id, nom) {
  if (!confirmer(`Annuler la vente de "${nom}" ?`)) return;
  try {
    await api.suppVente(id);
    toast("Vente annulée");
    chargerHistorique();
  } catch(e) { toast(e.message, "error"); }
}

async function annulerEntreeHisto(id) {
  if (!confirmer("Annuler cette entrée ?")) return;
  try {
    await api.suppEntree(id);
    toast("Entrée annulée");
    chargerHistorique();
  } catch(e) { toast(e.message, "error"); }
}

/* ── Sidebar mobile ─────────────────────────────────────────────────────── */
function toggleSidebarMobile() {
  document.getElementById("sidebar").classList.toggle("open");
  document.getElementById("overlay-mobile").classList.toggle("open");
}
function fermerSidebarMobile() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("overlay-mobile").classList.remove("open");
}

/* ── Initialisation globale ─────────────────────────────────────────────── */
document.addEventListener("DOMContentLoaded", () => {
  // Initialiser les selects mois/année
  ["entrees","ventes","bilan"].forEach(p => {
    const sm = document.getElementById(p + "-mois");
    const sa = document.getElementById(p + "-annee");
    if (sm) remplirSelectMois(sm);
    if (sa) remplirSelectAnnee(sa);
  });

  // Lancer la page par défaut
  allerPage("dashboard");
});
