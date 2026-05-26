// js/pages/medicaments.js — Gestion des médicaments
let _medEnCours = null;

async function chargerMedicaments(recherche = "") {
  const tbody = document.getElementById("meds-tbody");
  tbody.innerHTML = `<tr><td colspan="9">${spinnerHtml()}</td></tr>`;
  try {
    const meds = await api.getMedicaments(recherche);
    if (!meds.length) {
      tbody.innerHTML = `<tr><td colspan="9"><div class="empty-state">
        <div class="empty-icon">💊</div>
        <p>Aucun médicament${recherche ? " pour « "+recherche+" »" : ""}</p>
      </div></td></tr>`;
      return;
    }
    tbody.innerHTML = meds.map(m => {
      const exp   = statutExpiration(m.date_expiration);
      const stock = statutStock(m.quantite, m.seuil_alerte);
      return `<tr>
        <td><strong>${m.nom}</strong></td>
        <td>${m.dosage}</td>
        <td>${m.categorie ? `<span class="badge badge-bleu">${m.categorie}</span>` : "—"}</td>
        <td class="fw-700">${fcfa(m.prix)}</td>
        <td class="fw-700 ${m.quantite <= m.seuil_alerte ? "text-rouge" : ""}">${m.quantite}</td>
        <td><span class="badge ${stock.classe}">${stock.label}</span></td>
        <td>${exp ? `<span class="badge ${exp.classe}">${exp.label}</span>` : "—"}</td>
        <td>${m.code_barres
          ? `<code style="font-size:.75rem;background:var(--gris-fond);padding:2px 6px;border-radius:4px">${m.code_barres}</code>`
          : '<span class="text-gris">—</span>'}</td>
        <td>
          <div class="actions">
            <button class="btn btn-secondary btn-sm btn-icon" title="Modifier"
              onclick="ouvrirModifMed(${m.id})">✏️</button>
            <button class="btn btn-danger btn-sm btn-icon" title="Supprimer"
              onclick="supprimerMed(${m.id},'${m.nom.replace(/'/g,"\\'")}')">🗑️</button>
          </div>
        </td>
      </tr>`;
    }).join("");
  } catch(e) {
    tbody.innerHTML = `<tr><td colspan="9"><div class="empty-state"><p class="text-rouge">Erreur: ${e.message}</p></div></td></tr>`;
    toast(e.message, "error");
  }
}

function ouvrirAjoutMed() {
  _medEnCours = null;
  document.getElementById("form-med").reset();
  document.getElementById("modal-med-titre").textContent = "Ajouter un médicament";
  document.getElementById("med-id").value = "";
  ouvrirModal("modal-med");
}

async function ouvrirModifMed(id) {
  try {
    const m = await api.getMedicament(id);
    _medEnCours = m;
    document.getElementById("modal-med-titre").textContent = "Modifier le médicament";
    document.getElementById("med-id").value          = m.id;
    document.getElementById("med-nom").value         = m.nom;
    document.getElementById("med-dosage").value      = m.dosage;
    document.getElementById("med-categorie").value   = m.categorie || "";
    document.getElementById("med-prix").value        = m.prix;
    document.getElementById("med-quantite").value    = m.quantite;
    document.getElementById("med-seuil").value       = m.seuil_alerte;
    document.getElementById("med-expiration").value  = m.date_expiration || "";
    document.getElementById("med-code-barres").value = m.code_barres || "";
    ouvrirModal("modal-med");
  } catch(e) { toast(e.message, "error"); }
}

async function sauvegarderMed() {
  const id = document.getElementById("med-id").value;
  const payload = {
    nom:             document.getElementById("med-nom").value.trim(),
    dosage:          document.getElementById("med-dosage").value.trim(),
    categorie:       document.getElementById("med-categorie").value.trim(),
    prix:            parseFloat(document.getElementById("med-prix").value),
    quantite:        parseInt(document.getElementById("med-quantite").value),
    seuil_alerte:    parseInt(document.getElementById("med-seuil").value) || 10,
    date_expiration: document.getElementById("med-expiration").value || null,
    code_barres:     document.getElementById("med-code-barres").value.trim() || null,
  };

  if (!payload.nom || !payload.dosage || isNaN(payload.prix) || isNaN(payload.quantite)) {
    toast("Remplissez tous les champs obligatoires (*)", "warning");
    return;
  }

  const btn = document.getElementById("btn-sauvegarder-med");
  btn.disabled = true; btn.textContent = "Enregistrement…";
  try {
    if (id) {
      await api.modifMedicament(id, payload);
      toast("Médicament modifié ✅");
    } else {
      await api.creerMedicament(payload);
      toast("Médicament ajouté ✅");
    }
    fermerModal("modal-med");
    chargerMedicaments();
  } catch(e) {
    toast(e.message, "error");
  } finally {
    btn.disabled = false; btn.textContent = "Enregistrer";
  }
}

async function supprimerMed(id, nom) {
  if (!confirmer(`Supprimer "${nom}" ?\nCette action est irréversible.`)) return;
  try {
    await api.suppMedicament(id);
    toast(`"${nom}" supprimé`);
    chargerMedicaments();
  } catch(e) { toast(e.message, "error"); }
}

let _timerRechMed = null;
function rechercherMeds(val) {
  clearTimeout(_timerRechMed);
  _timerRechMed = setTimeout(() => chargerMedicaments(val), 350);
}
