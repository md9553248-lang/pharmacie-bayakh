// js/utils.js — Fonctions utilitaires partagées

/* ── Toast notifications ──────────────────────────────────────────────── */
function toast(msg, type = "success", duree = 3500) {
  const icons = { success:"✅", error:"❌", warning:"⚠️", info:"ℹ️" };
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${icons[type]||"ℹ️"}</span><span>${msg}</span>`;
  document.getElementById("toast-container").appendChild(el);
  setTimeout(() => {
    el.style.animation = "toastOut .3s ease forwards";
    setTimeout(() => el.remove(), 300);
  }, duree);
}

/* ── Formatage ────────────────────────────────────────────────────────── */
function fcfa(val) {
  if (val == null || isNaN(val)) return "0 FCFA";
  return Number(val).toLocaleString("fr-SN") + " FCFA";
}

function dateLocale(dateStr) {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleDateString("fr-SN", {
      day:"2-digit", month:"2-digit", year:"numeric"
    });
  } catch { return dateStr; }
}

function dateHeureLocale(dateStr) {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleString("fr-SN", {
      day:"2-digit", month:"2-digit", year:"numeric",
      hour:"2-digit", minute:"2-digit"
    });
  } catch { return dateStr; }
}

function moisNom(num) {
  const noms = ["","Janvier","Février","Mars","Avril","Mai","Juin",
                "Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
  return noms[parseInt(num)] || "";
}

/* ── Vérification expiration ──────────────────────────────────────────── */
function statutExpiration(dateStr) {
  if (!dateStr) return null;
  const today = new Date(); today.setHours(0,0,0,0);
  const exp   = new Date(dateStr);
  const diff  = Math.ceil((exp - today) / 86400000);
  if (diff < 0)  return { label:"Expiré",         classe:"badge-rouge",  jours: diff };
  if (diff <= 90) return { label:`${diff}j restants`, classe:"badge-jaune",  jours: diff };
  return               { label:dateLocale(dateStr), classe:"badge-vert",   jours: diff };
}

function statutStock(qte, seuil) {
  if (qte === 0)       return { label:"Rupture",    classe:"badge-rouge" };
  if (qte <= seuil)    return { label:"Stock faible",classe:"badge-jaune" };
  return                      { label:"En stock",    classe:"badge-vert" };
}

/* ── Modales ──────────────────────────────────────────────────────────── */
function ouvrirModal(id)  { document.getElementById(id).classList.add("open"); }
function fermerModal(id)  { document.getElementById(id).classList.remove("open"); }
function fermerToutesModales() {
  document.querySelectorAll(".modal-overlay.open").forEach(m => m.classList.remove("open"));
}

/* ── Fermer modale au clic sur l'overlay ─────────────────────────────── */
document.addEventListener("click", e => {
  if (e.target.classList.contains("modal-overlay")) fermerToutesModales();
});

/* ── Dates courantes ──────────────────────────────────────────────────── */
function moisActuel()  { return String(new Date().getMonth()+1).padStart(2,"0"); }
function anneeActuelle(){ return String(new Date().getFullYear()); }

/* ── Remplir selects mois/année ──────────────────────────────────────── */
function remplirSelectMois(selectEl) {
  const noms = ["Janvier","Février","Mars","Avril","Mai","Juin",
                "Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
  selectEl.innerHTML = noms.map((n,i) =>
    `<option value="${String(i+1).padStart(2,'0')}">${n}</option>`
  ).join("");
  selectEl.value = moisActuel();
}

function remplirSelectAnnee(selectEl) {
  const annee = new Date().getFullYear();
  selectEl.innerHTML = [annee-1, annee, annee+1].map(a =>
    `<option value="${a}">${a}</option>`
  ).join("");
  selectEl.value = anneeActuelle();
}

/* ── Confirmer suppression ────────────────────────────────────────────── */
function confirmer(msg) { return confirm(msg); }

/* ── Spinner de chargement ─────────────────────────────────────────────── */
function spinnerHtml() {
  return `<div class="empty-state"><div class="empty-icon">⏳</div><p>Chargement...</p></div>`;
}
