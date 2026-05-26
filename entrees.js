// js/pages/entrees.js — Entrées de stock

async function chargerEntrees(mois, annee) {
  const tbody = document.getElementById("entrees-tbody");
  tbody.innerHTML = `<tr><td colspan="7">${spinnerHtml()}</td></tr>`;
  try {
    const entrees = await api.getEntrees(mois, annee);
    if (!entrees.length) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">
        <div class="empty-icon">📦</div><p>Aucune entrée pour cette période</p>
      </div></td></tr>`;
      return;
    }
    tbody.innerHTML = entrees.map(e => `
      <tr>
        <td><strong>${e.medicament_nom}</strong><br>
          <span class="text-gris" style="font-size:.78rem">${e.dosage||""}</span></td>
        <td class="fw-700">${e.quantite}</td>
        <td>${e.prix_achat ? fcfa(e.prix_achat) : "—"}</td>
        <td>${e.fournisseur || '<span class="text-gris">—</span>'}</td>
        <td>${e.notes || '<span class="text-gris">—</span>'}</td>
        <td>${dateHeureLocale(e.date_entree)}</td>
        <td><button class="btn btn-danger btn-sm btn-icon" title="Annuler"
          onclick="annulerEntree(${e.id})">🗑️</button></td>
      </tr>`).join("");
  } catch(e) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><p class="text-rouge">Erreur: ${e.message}</p></div></td></tr>`;
    toast(e.message, "error");
  }
}

async function remplirSelectMedsEntree() {
  try {
    const meds = await api.getMedicaments();
    const sel  = document.getElementById("entree-med");
    sel.innerHTML = `<option value="">— Choisir ou scanner —</option>` +
      meds.map(m =>
        `<option value="${m.id}">${m.nom} (${m.dosage}) — stock: ${m.quantite}</option>`
      ).join("");
  } catch(e) { toast("Impossible de charger les médicaments", "error"); }
}

async function ouvrirAjoutEntree() {
  document.getElementById("form-entree").reset();
  document.getElementById("entree-scan-info").innerHTML = "";
  document.getElementById("entree-code-scan").value     = "";
  await remplirSelectMedsEntree();
  document.getElementById("entree-date").value = new Date().toISOString().slice(0,16);

  // Activer le scanner USB pour la modale entrée
  activerScannerUSB("entree");
  ouvrirModal("modal-entree");
}

// Démarrer scanner caméra pour l'entrée
function lancerCameraEntree() {
  const zone = document.getElementById("entree-camera-zone");
  const btn  = document.getElementById("btn-camera-entree");

  if (_scannerCameraActif) {
    arreterScannerCamera();
    zone.style.display = "none";
    btn.innerHTML = "📷 Scanner avec la caméra";
    return;
  }

  zone.style.display = "block";
  btn.innerHTML = "⏹ Arrêter la caméra";
  demarrerScannerCamera("entree-camera-reader", (code) => {
    traiterCodeScan(code, "camera", "entree");
    zone.style.display = "none";
    btn.innerHTML = "📷 Scanner avec la caméra";
  });
}

async function sauvegarderEntree() {
  const payload = {
    medicament_id: parseInt(document.getElementById("entree-med").value),
    quantite:      parseInt(document.getElementById("entree-qte").value),
    prix_achat:    parseFloat(document.getElementById("entree-prix").value) || 0,
    fournisseur:   document.getElementById("entree-fourn").value.trim() || null,
    date_entree:   document.getElementById("entree-date").value || null,
    notes:         document.getElementById("entree-notes").value.trim() || null,
  };

  if (!payload.medicament_id || !payload.quantite || payload.quantite <= 0) {
    toast("Sélectionnez un médicament et une quantité valide", "warning");
    return;
  }

  const btn = document.getElementById("btn-sauvegarder-entree");
  btn.disabled = true; btn.textContent = "Enregistrement…";
  try {
    await api.creerEntree(payload);
    toast("Entrée enregistrée — stock mis à jour ✅");
    fermerModal("modal-entree");
    desactiverScannerUSB();
    arreterScannerCamera();
    chargerEntrees(
      document.getElementById("entrees-mois").value,
      document.getElementById("entrees-annee").value
    );
  } catch(e) {
    toast(e.message, "error");
  } finally {
    btn.disabled = false; btn.textContent = "Enregistrer";
  }
}

async function annulerEntree(id) {
  if (!confirmer("Annuler cette entrée ?\nLe stock sera diminué en conséquence.")) return;
  try {
    await api.suppEntree(id);
    toast("Entrée annulée, stock mis à jour");
    chargerEntrees(
      document.getElementById("entrees-mois").value,
      document.getElementById("entrees-annee").value
    );
  } catch(e) { toast(e.message, "error"); }
}
