// js/pages/dashboard.js — Tableau de bord

async function chargerDashboard() {
  const content = document.getElementById("page-dashboard");
  try {
    const d = await api.getDashboard();

    // ── Cartes de stats ───────────────────────────────────────────────
    document.getElementById("stat-stock-total").textContent   = d.stockTotal?.toLocaleString("fr-SN") || 0;
    document.getElementById("stat-nb-meds").textContent       = d.nbMedicaments || 0;
    document.getElementById("stat-ventes-mois").textContent   = fcfa(d.ventesMois?.montant_total);
    document.getElementById("stat-stock-faible").textContent  = d.stockFaible?.length || 0;
    document.getElementById("stat-expires").textContent       = d.expires?.length || 0;

    // Badge sidebar alerte
    const totalAlertes = (d.stockFaible?.length||0) + (d.expires?.length||0);
    const badge = document.getElementById("badge-alertes");
    if (badge) {
      badge.textContent = totalAlertes;
      badge.style.display = totalAlertes > 0 ? "inline-block" : "none";
    }

    // ── Alertes ────────────────────────────────────────────────────────
    const alertesEl = document.getElementById("dash-alertes");
    let alertesHtml = "";

    d.expires?.forEach(m => {
      alertesHtml += `
        <div class="alerte-card rouge">
          <div class="alerte-icon">⛔</div>
          <div class="alerte-body">
            <h4>${m.nom} ${m.dosage} — EXPIRÉ</h4>
            <p>Expiré le ${dateLocale(m.date_expiration)} · Stock: ${m.quantite} unités</p>
          </div>
        </div>`;
    });

    d.expirantBientot?.forEach(m => {
      const j = Math.ceil((new Date(m.date_expiration)-new Date())/86400000);
      alertesHtml += `
        <div class="alerte-card jaune">
          <div class="alerte-icon">⚠️</div>
          <div class="alerte-body">
            <h4>${m.nom} ${m.dosage} — Expire bientôt</h4>
            <p>Dans ${j} jours (${dateLocale(m.date_expiration)}) · Stock: ${m.quantite} unités</p>
          </div>
        </div>`;
    });

    d.stockFaible?.slice(0,5).forEach(m => {
      alertesHtml += `
        <div class="alerte-card rouge">
          <div class="alerte-icon">📉</div>
          <div class="alerte-body">
            <h4>${m.nom} ${m.dosage} — Stock faible</h4>
            <p>${m.quantite} unités restantes (seuil: ${m.seuil_alerte})</p>
          </div>
        </div>`;
    });

    alertesEl.innerHTML = alertesHtml ||
      `<div class="alerte-card" style="background:var(--vert-clair);border-left:4px solid var(--vert)">
        <div class="alerte-icon">✅</div>
        <div class="alerte-body"><h4>Aucune alerte</h4><p>Tout est en ordre.</p></div>
      </div>`;

    // ── Dernières ventes ────────────────────────────────────────────────
    const ventesEl = document.getElementById("dash-dernieres-ventes");
    if (!d.dernieresVentes?.length) {
      ventesEl.innerHTML = `<div class="empty-state"><div class="empty-icon">🛒</div><p>Aucune vente enregistrée</p></div>`;
    } else {
      ventesEl.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead><tr>
              <th>Médicament</th><th>Client</th><th>Qté</th><th>Total</th><th>Date</th>
            </tr></thead>
            <tbody>
              ${d.dernieresVentes.map(v => `
                <tr>
                  <td><strong>${v.nom_medicament}</strong></td>
                  <td>${v.nom_client || '<span class="text-gris">—</span>'}</td>
                  <td>${v.quantite}</td>
                  <td class="fw-700 text-vert">${fcfa(v.total)}</td>
                  <td class="text-gris">${dateHeureLocale(v.date_vente)}</td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>`;
    }

    // ── Dernières entrées ────────────────────────────────────────────────
    const entreesEl = document.getElementById("dash-dernieres-entrees");
    if (!d.dernieresEntrees?.length) {
      entreesEl.innerHTML = `<div class="empty-state"><div class="empty-icon">📦</div><p>Aucune entrée enregistrée</p></div>`;
    } else {
      entreesEl.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead><tr>
              <th>Médicament</th><th>Fournisseur</th><th>Qté reçue</th><th>Date</th>
            </tr></thead>
            <tbody>
              ${d.dernieresEntrees.map(e => `
                <tr>
                  <td><strong>${e.medicament_nom}</strong></td>
                  <td>${e.fournisseur || '<span class="text-gris">—</span>'}</td>
                  <td class="fw-700">${e.quantite}</td>
                  <td class="text-gris">${dateHeureLocale(e.date_entree)}</td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>`;
    }

  } catch (e) {
    console.error(e);
    toast("Impossible de charger le tableau de bord", "error");
  }
}
