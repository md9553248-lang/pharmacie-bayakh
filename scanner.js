// js/scanner.js — Système de scan code-barres (caméra + USB/clavier)
// Utilise html5-qrcode pour la caméra, et écoute les saisies rapides pour USB

let _scannerCameraActif   = false;
let _html5QrCode          = null;
let _callbackScan         = null;   // fonction appelée quand un code est détecté
let _modeScanner          = null;   // "vente" ou "entree"

// Buffer pour le scanner USB (frappe très rapide)
let _bufferUSB  = "";
let _timerUSB   = null;

/* ────────────────────────────────────────────────────────────────────────
   ÉCOUTE SCANNER USB / BLUETOOTH
   Un scanner USB envoie les caractères très vite puis un Enter
   On détecte ce pattern pour distinguer d'une saisie humaine normale
──────────────────────────────────────────────────────────────────────── */
let _dernierTemps = 0;
let _vitesseFrappe = [];

document.addEventListener("keydown", (e) => {
  // Ignorer si on est dans un champ texte et que le scanner n'est pas actif
  const tagActif = document.activeElement?.tagName?.toLowerCase();
  const dansChamp = ["input","textarea","select"].includes(tagActif);

  const maintenant = Date.now();
  const intervalle = maintenant - _dernierTemps;
  _dernierTemps = maintenant;

  // Un scanner USB frappe à moins de 50ms par caractère
  if (intervalle < 50) {
    _vitesseFrappe.push(intervalle);
  } else {
    _vitesseFrappe = [];
  }

  // Accumuler dans le buffer si frappe rapide (scanner USB)
  if (e.key === "Enter" && _bufferUSB.length >= 4) {
    const code = _bufferUSB.trim();
    _bufferUSB = "";
    clearTimeout(_timerUSB);
    _vitesseFrappe = [];

    // Déclencher si un callback est enregistré et qu'on n'est pas dans un champ
    if (_callbackScan && !dansChamp) {
      _callbackScan(code, "usb");
    } else if (_callbackScan && _vitesseFrappe.length >= 3) {
      // Frappe ultra-rapide même dans un champ = scanner USB
      _callbackScan(code, "usb");
    }
    return;
  }

  // Accumuler caractères valides pour code-barres
  if (e.key.length === 1 && /[\d\w\-]/.test(e.key)) {
    _bufferUSB += e.key;
    clearTimeout(_timerUSB);
    _timerUSB = setTimeout(() => { _bufferUSB = ""; }, 300);
  }
});

/* ────────────────────────────────────────────────────────────────────────
   SCANNER CAMÉRA via html5-qrcode
──────────────────────────────────────────────────────────────────────── */
function demarrerScannerCamera(elementId, callback) {
  if (!window.Html5Qrcode) {
    toast("Bibliothèque scanner non chargée", "error");
    return;
  }

  if (_scannerCameraActif) arreterScannerCamera();

  _html5QrCode = new Html5Qrcode(elementId);
  _scannerCameraActif = true;

  const config = {
    fps: 12,
    qrbox: { width: 240, height: 160 },
    aspectRatio: 1.5,
    formatsToSupport: [
      Html5QrcodeSupportedFormats.EAN_13,
      Html5QrcodeSupportedFormats.EAN_8,
      Html5QrcodeSupportedFormats.CODE_128,
      Html5QrcodeSupportedFormats.CODE_39,
      Html5QrcodeSupportedFormats.UPC_A,
      Html5QrcodeSupportedFormats.UPC_E,
      Html5QrcodeSupportedFormats.QR_CODE,
    ]
  };

  _html5QrCode.start(
    { facingMode: "environment" },   // caméra arrière sur mobile
    config,
    (decodedText) => {
      // Bip visuel
      flashScannerSuccess(elementId);
      arreterScannerCamera();
      if (callback) callback(decodedText, "camera");
    },
    () => {}  // erreur de frame — ignorer
  ).catch(err => {
    console.error("Erreur caméra:", err);
    _scannerCameraActif = false;
    toast("Impossible d'accéder à la caméra. Vérifiez les permissions.", "error");
  });
}

function arreterScannerCamera() {
  if (_html5QrCode && _scannerCameraActif) {
    _html5QrCode.stop().catch(() => {});
    _scannerCameraActif = false;
    _html5QrCode = null;
  }
}

function flashScannerSuccess(elementId) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.style.outline = "3px solid var(--vert)";
  el.style.borderRadius = "8px";
  setTimeout(() => { el.style.outline = ""; }, 800);
}

/* ────────────────────────────────────────────────────────────────────────
   RECHERCHE APRÈS SCAN — logique partagée vente + entrée
──────────────────────────────────────────────────────────────────────── */
async function traiterCodeScan(code, source, mode) {
  // Afficher le code scanné
  const inputCode = document.getElementById(`${mode}-code-scan`);
  if (inputCode) inputCode.value = code;

  // Feedback visuel
  const zoneInfo = document.getElementById(`${mode}-scan-info`);
  if (zoneInfo) {
    zoneInfo.innerHTML = `<span style="color:var(--gris-texte)">🔍 Recherche du code <strong>${code}</strong>…</span>`;
  }

  try {
    const med = await api.scanBarcode(code);

    // Médicament trouvé → remplir le formulaire
    if (mode === "vente") {
      remplirFormulaireVenteScan(med);
    } else if (mode === "entree") {
      remplirFormulaireEntreeScan(med);
    }

    if (zoneInfo) {
      zoneInfo.innerHTML = `
        <div style="background:var(--vert-clair);border-radius:8px;padding:10px 12px;display:flex;align-items:center;gap:10px">
          <span style="font-size:1.2rem">✅</span>
          <div>
            <strong>${med.nom}</strong> ${med.dosage}
            <span style="color:var(--gris-texte);font-size:.8rem;display:block">
              Prix: ${med.prix} FCFA · Stock: ${med.quantite} · ${source === "usb" ? "Scanner USB" : "Caméra"}
            </span>
          </div>
        </div>`;
    }
    toast(`${med.nom} trouvé ✅`, "success", 2000);

  } catch(e) {
    // Médicament non trouvé
    if (zoneInfo) {
      zoneInfo.innerHTML = `
        <div style="background:var(--rouge-clair);border-radius:8px;padding:10px 12px">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
            <span>❌</span>
            <strong>Médicament non trouvé</strong>
          </div>
          <div style="color:var(--gris-texte);font-size:.82rem;margin-bottom:10px">
            Code scanné : <code style="background:#fff;padding:2px 6px;border-radius:4px">${code}</code>
          </div>
          <button class="btn btn-primary btn-sm" onclick="ouvrirAjoutMedDepuisScan('${code}')">
            ➕ Ajouter ce médicament
          </button>
        </div>`;
    }
    toast("Médicament non trouvé — vous pouvez l'ajouter", "warning");
  }
}

/* ────────────────────────────────────────────────────────────────────────
   REMPLISSAGE AUTO DES FORMULAIRES
──────────────────────────────────────────────────────────────────────── */
function remplirFormulaireVenteScan(med) {
  // Sélectionner dans le <select>
  const sel = document.getElementById("vente-med");
  if (sel) {
    // Chercher l'option correspondante
    const option = Array.from(sel.options).find(o => parseInt(o.value) === med.id);
    if (option) {
      sel.value = med.id;
      // Déclencher l'event pour mettre à jour prix/stock
      sel.dispatchEvent(new Event("change"));
    } else {
      // Option absente → créer une entrée temporaire
      const opt = new Option(
        `${med.nom} (${med.dosage}) — stock: ${med.quantite} · ${med.prix} FCFA`,
        med.id,
        true, true
      );
      opt.dataset.prix  = med.prix;
      opt.dataset.stock = med.quantite;
      sel.appendChild(opt);
      sel.value = med.id;
      sel.dispatchEvent(new Event("change"));
    }
  }
  // Remplir prix
  const prixEl = document.getElementById("vente-prix");
  if (prixEl) prixEl.value = med.prix;

  // Mise à jour info stock
  const stockEl = document.getElementById("vente-stock-info");
  if (stockEl) stockEl.textContent = `Stock disponible : ${med.quantite} unités`;

  calculerTotalVente();

  // Focus sur quantité
  setTimeout(() => document.getElementById("vente-qte")?.focus(), 100);
}

function remplirFormulaireEntreeScan(med) {
  const sel = document.getElementById("entree-med");
  if (sel) {
    const option = Array.from(sel.options).find(o => parseInt(o.value) === med.id);
    if (option) {
      sel.value = med.id;
    } else {
      const opt = new Option(
        `${med.nom} (${med.dosage}) — stock: ${med.quantite}`,
        med.id, true, true
      );
      sel.appendChild(opt);
      sel.value = med.id;
    }
  }
  // Focus sur quantité
  setTimeout(() => document.getElementById("entree-qte")?.focus(), 100);
}

/* ────────────────────────────────────────────────────────────────────────
   OUVRIR AJOUT MÉDICAMENT DEPUIS UN SCAN INCONNU
──────────────────────────────────────────────────────────────────────── */
function ouvrirAjoutMedDepuisScan(code) {
  // Fermer les modales courantes
  fermerToutesModales();
  // Prépopuler le code-barres dans la modale médicament
  setTimeout(() => {
    ouvrirAjoutMed();
    const cbEl = document.getElementById("med-code-barres");
    if (cbEl) cbEl.value = code;
  }, 200);
}

/* ────────────────────────────────────────────────────────────────────────
   ENREGISTRER / DÉSACTIVER LE CALLBACK GLOBAL USB
──────────────────────────────────────────────────────────────────────── */
function activerScannerUSB(mode) {
  _modeScanner = mode;
  _callbackScan = (code, source) => traiterCodeScan(code, source, mode);
}

function desactiverScannerUSB() {
  _callbackScan = null;
  _modeScanner  = null;
}
