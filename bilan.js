// js/pages/bilan.js — Bilan mensuel

async function chargerBilan(mois, annee) {
  const container = document.getElementById("bilan-content");
  container.innerHTML = spinnerHtml();
  try {
    const b = await api.getBilan(mois, annee);
    const moisNomStr = moisNom(mois);

    container.innerHTML = `
      <!-- Résumé chiffres clés -->
      <div class="bilan-grid">
        <div class="bilan-card highlight">
          <div class="bilan-val">${fcfa(b.ventes?.ca_total)}</div>
          <div class="bilan-lbl">Chiffre d'affaires</div>
        </div>
        <div class="bilan-card">
          <div class="bilan-val">${b.ventes?.nb_ventes || 0}</div>
          <div class="bilan-lbl">Ventes effectuées</div>
        </div>
        <div class="bilan-card">
          <div class="bilan-val">${b.ventes?.unites_vendues || 0}</div>
          <div class="bilan-lbl">Unités vendues</div>
        </div>
        <div class="bilan-card">
          <div class="bilan-val">${fcfa(b.entrees?.cout_total)}</div>
          <div class="bilan-lbl">Coût des achats</div>
        </div>
        <div class="bilan-card">
          <div class="bilan-val">${b.entrees?.nb_entrees || 0}</div>
          <div class="bilan-lbl">Entrées de stock</div>
        </div>
        <div class="bilan-card" style="background:${(b.beneficeEstime||0)>=0?'var(--vert-clair)':'var(--rouge-clair)'}">
          <div class="bilan-val" style="color:${(b.beneficeEstime||0)>=0?'var(--vert-sombre)':'var(--rouge)'}">
            ${fcfa(b.beneficeEstime)}
          </div>
          <div class="bilan-lbl">Bénéfice estimé</div>
        </div>
      </div>

      <!-- Top médicaments vendus -->
      <div class="card">
        <div class="card-header">
          <span class="card-title">🏆 Top médicaments — ${moisNomStr} ${annee}</span>
        </div>
        <div class="card-body" style="padding:0">
          ${!b.topMedicaments?.length
            ? `<div class="empty-state"><div class="empty-icon">📊</div><p>Aucune vente ce mois</p></div>`
            : `<div class="table-wrap">
                <table>
                  <thead><tr><th>#</th><th>Médicament</th><th>Unités vendues</th><th>Chiffre d'affaires</th><th>Part (%)</th></tr></thead>
                  <tbody>
                    ${b.topMedicaments.map((m,i) => {
                      const part = b.ventes?.ca_total ? ((m.ca / b.ventes.ca_total)*100).toFixed(1) : 0;
                      return `
                        <tr>
                          <td><strong>#${i+1}</strong></td>
                          <td>${m.nom_medicament}</td>
                          <td>${m.total_vendu}</td>
                          <td class="fw-700 text-vert">${fcfa(m.ca)}</td>
                          <td>
                            <div style="display:flex;align-items:center;gap:8px">
                              <div style="flex:1;height:6px;background:var(--gris-bord);border-radius:3px">
                                <div style="width:${part}%;height:100%;background:var(--vert);border-radius:3px"></div>
                              </div>
                              <span style="font-size:.8rem;color:var(--gris-texte);min-width:35px">${part}%</span>
                            </div>
                          </td>
                        </tr>`;
                    }).join("")}
                  </tbody>
                </table>
              </div>`
          }
        </div>
      </div>

      <!-- Résumé stock -->
      <div class="card">
        <div class="card-header"><span class="card-title">📦 Stock actuel total</span></div>
        <div class="card-body">
          <div style="display:flex;align-items:center;gap:14px">
            <div style="font-size:2.2rem;font-weight:800;color:var(--vert)">${b.stockActuel?.toLocaleString("fr-SN")}</div>
            <div style="color:var(--gris-texte);font-size:.88rem">unités en stock<br>tous médicaments confondus</div>
          </div>
        </div>
      </div>`;

  } catch(e) {
    container.innerHTML = `<div class="empty-state"><p class="text-rouge">Erreur: ${e.message}</p></div>`;
    toast(e.message, "error");
  }
}
