// Numéro WhatsApp de réception des commandes (format international sans +)
const STORE_WHATSAPP = "212613806148";
const IMG_VER = "?v=3";

const PRICES = {
  1: 190,
  2: 319
};

const SIZES_STANDARD = [37, 38, 39, 40];
const SIZES_EXTENDED = [37, 38, 39, 40, 41, 42, 43];

// Catalogue des 24 modèles téléversés (Samba Blanche et Samba Noire vont jusqu'au 43 ; Air Force Blanche prête dès ajout de sa photo)
const PRODUCTS = [
  { id: "samba-blanche", name: "Samba Blanche", image: "images/samba-blanche.jpg", sizes: SIZES_EXTENDED },
  { id: "samba-noire", name: "Samba Noire", image: "images/samba-noire.jpg", sizes: SIZES_EXTENDED },
  // Pour activer la White Air Force (37-43), ajoutez images/airforce-blanche.jpg et décommentez la ligne suivante :
  // { id: "airforce-blanche", name: "Air Force Blanche", image: "images/airforce-blanche.jpg", sizes: SIZES_EXTENDED },
  { id: "samba-blanche-gris", name: "Samba Blanche & Gris", image: "images/samba-blanche-gris.jpg", sizes: SIZES_STANDARD },
  { id: "samba-creme-noir", name: "Samba Crème & Noir", image: "images/samba-creme-noir.jpg", sizes: SIZES_STANDARD },
  { id: "samba-beige", name: "Samba Blanche & Beige", image: "images/samba-beige.jpg", sizes: SIZES_STANDARD },
  { id: "samba-blanche-bordeaux", name: "Samba Blanche & Bordeaux", image: "images/samba-blanche-bordeaux.jpg", sizes: SIZES_STANDARD },
  { id: "samba-marron", name: "Samba Marron Chocolat", image: "images/samba-marron.jpg", sizes: SIZES_STANDARD },
  { id: "samba-bordeaux", name: "Samba Bordeaux", image: "images/samba-bordeaux.jpg", sizes: SIZES_STANDARD },
  { id: "samba-rouge", name: "Samba Rouge", image: "images/samba-rouge.jpg", sizes: SIZES_STANDARD },
  { id: "samba-marine", name: "Samba Bleu Marine", image: "images/samba-marine.jpg", sizes: SIZES_STANDARD },
  { id: "spezial-beige-blanc", name: "Spezial Beige & Blanc", image: "images/spezial-beige-blanc.jpg", sizes: SIZES_STANDARD },
  { id: "spezial-beige-noir", name: "Spezial Beige & Noir", image: "images/spezial-beige-noir.jpg", sizes: SIZES_STANDARD },
  { id: "spezial-marron", name: "Spezial Marron Chocolat", image: "images/spezial-marron.jpg", sizes: SIZES_STANDARD },
  { id: "spezial-noire", name: "Spezial Noire", image: "images/spezial-noire.jpg", sizes: SIZES_STANDARD },
  { id: "spezial-grise", name: "Spezial Grise", image: "images/spezial-grise.jpg", sizes: SIZES_STANDARD },
  { id: "spezial-bordeaux", name: "Spezial Bordeaux", image: "images/spezial-bordeaux.jpg", sizes: SIZES_STANDARD },
  { id: "spezial-rouge", name: "Spezial Rouge", image: "images/spezial-rouge.jpg", sizes: SIZES_STANDARD },
  { id: "spezial-marine-ciel", name: "Spezial Bleu Marine & Ciel", image: "images/spezial-marine-ciel.jpg", sizes: SIZES_STANDARD },
  { id: "campus-beige", name: "Campus Beige", image: "images/campus-beige.jpg", sizes: SIZES_STANDARD },
  { id: "campus-noire", name: "Campus Noire", image: "images/campus-noire.jpg", sizes: SIZES_STANDARD },
  { id: "campus-grise", name: "Campus Grise", image: "images/campus-grise.jpg", sizes: SIZES_STANDARD },
  { id: "dunk-marron", name: "Dunk Beige & Marron", image: "images/dunk-marron.jpg", sizes: SIZES_STANDARD },
  { id: "dunk-rose", name: "Dunk Rose & Gris", image: "images/dunk-rose.jpg", sizes: SIZES_STANDARD },
  { id: "jordan-rose", name: "Jordan Rose & Beige", image: "images/jordan-rose.jpg", sizes: SIZES_STANDARD }
];

function computePrice(bundleCount) {
  return bundleCount === 2 ? PRICES[2] : PRICES[1];
}

function isValidMoroccanPhone(raw) {
  const digits = String(raw || "").replace(/[\s.\-()]/g, "");
  return /^(?:0[567]\d{8}|\+?212[567]\d{8})$/.test(digits);
}

function buildOrderMessage(order) {
  const lines = [
    `🛍️ *NOUVELLE COMMANDE — NIA STORE (nia-store.ma)*`,
    `Référence : *${order.ref}*`,
    `Offre : *${order.bundle === 2 ? "Pack 2 Paires (319 DH)" : "1 Paire (190 DH)"}*`,
    `--------------------------`
  ];
  order.picks.forEach((pick, idx) => {
    lines.push(`👟 Paire ${idx + 1} : *${pick.name}* — Pointure *${pick.size}*`);
  });
  lines.push(
    `--------------------------`,
    `💰 Total à payer au livreur : *${order.total} DH* (Livraison GRATUITE)`,
    `📦 Vérification du colis avant paiement`,
    `--------------------------`,
    `👤 Cliente : ${order.customer.name}`,
    `📞 Téléphone : ${order.customer.phone}`,
    `🏙️ Ville : ${order.customer.city}`,
    `📍 Adresse : ${order.customer.address || ""}`
  );
  return lines.join("\n");
}

// Exécution navigateur uniquement
if (typeof document !== "undefined") {
  const state = {
    bundle: 2,
    picks: [null, null],
    activeSlot: 0,
    modalProductId: null,
    submitting: false
  };

  const els = {
    offer1: document.getElementById("offer-1"),
    offer2: document.getElementById("offer-2"),
    slotsBar: document.getElementById("slots-bar"),
    helperBanner: document.getElementById("helper-banner"),
    productsGrid: document.getElementById("products-grid"),
    summaryBox: document.getElementById("order-summary-box"),
    upsellBox: document.getElementById("upsell-box"),
    upsellBtn: document.getElementById("upsell-btn"),
    submitBtn: document.getElementById("submit-order-btn"),
    submitPrice: document.getElementById("submit-price"),
    orderForm: document.getElementById("order-form"),
    arabicAside: document.getElementById("arabic-checkout-aside"),
    formAlert: document.getElementById("form-alert"),
    confirmationCard: document.getElementById("confirmation-card"),
    confirmHeading: document.getElementById("confirm-heading"),
    confirmRecap: document.getElementById("confirm-recap"),
    whatsappLink: document.getElementById("whatsapp-direct-link"),
    newOrderBtn: document.getElementById("new-order-btn"),
    stickyStatus: document.getElementById("sticky-status"),
    stickyAction: document.getElementById("sticky-action-btn"),
    modal: document.getElementById("size-modal"),
    modalClose: document.getElementById("modal-close"),
    modalSlotTag: document.getElementById("modal-slot-tag"),
    modalImg: document.getElementById("modal-shoe-img"),
    modalTitle: document.getElementById("modal-shoe-title"),
    modalSizesGrid: document.getElementById("modal-sizes-grid")
  };

  function getActivePicks() {
    return state.bundle === 2 ? [state.picks[0], state.picks[1]] : [state.picks[0]];
  }

  function nextEmptySlot() {
    if (!state.picks[0]) return 0;
    if (state.bundle === 2 && !state.picks[1]) return 1;
    return -1;
  }

  function setBundle(count) {
    state.bundle = count;
    els.offer1.classList.toggle("active", count === 1);
    els.offer1.setAttribute("aria-checked", String(count === 1));
    els.offer2.classList.toggle("active", count === 2);
    els.offer2.setAttribute("aria-checked", String(count === 2));

    const empty = nextEmptySlot();
    state.activeSlot = empty === -1 ? 0 : empty;
    renderAll();
  }

  function openSizeModal(productId, forcedSlot) {
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product) return;

    if (typeof forcedSlot === "number") {
      state.activeSlot = forcedSlot;
    } else {
      const empty = nextEmptySlot();
      if (empty !== -1) state.activeSlot = empty;
    }

    state.modalProductId = product.id;
    const slotNum = state.activeSlot + 1;
    els.modalSlotTag.textContent =
      state.bundle === 2 ? `CHOIX DE LA PAIRE N°${slotNum} SUR 2` : `CHOIX DE VOTRE PAIRE`;
    els.modalImg.src = product.image + IMG_VER;
    els.modalImg.alt = product.name;
    els.modalTitle.textContent = product.name;

    els.modalSizesGrid.innerHTML = "";
    product.sizes.forEach((size) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "size-btn";
      btn.textContent = String(size);
      btn.addEventListener("click", () => selectSize(product, size));
      els.modalSizesGrid.appendChild(btn);
    });

    els.modal.hidden = false;
  }

  function closeSizeModal() {
    els.modal.hidden = true;
    state.modalProductId = null;
  }

  function selectSize(product, size) {
    state.picks[state.activeSlot] = {
      productId: product.id,
      name: product.name,
      image: product.image + IMG_VER,
      size
    };
    closeSizeModal();

    const empty = nextEmptySlot();
    if (empty !== -1) {
      state.activeSlot = empty;
      renderAll();
      document.getElementById("slots-bar").scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else {
      renderAll();
      document.getElementById("checkout-section").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function renderSlotsAndBanner() {
    const slots = getActivePicks();
    els.slotsBar.innerHTML = "";

    slots.forEach((pick, idx) => {
      const card = document.createElement("div");
      const isTarget = nextEmptySlot() === idx || (nextEmptySlot() === -1 && state.activeSlot === idx);
      card.className = `slot-card ${pick ? "filled" : ""} ${!pick && isTarget ? "current-target" : ""}`;

      if (pick) {
        card.innerHTML = `
          <img src="${pick.image}" alt="${pick.name}" class="slot-thumb">
          <div class="slot-details">
            <span class="slot-label">✓ Paire ${idx + 1} (${pick.size})</span>
            <span class="slot-name">${pick.name}</span>
          </div>
          <button type="button" class="slot-change-btn" data-change-slot="${idx}">✕</button>
        `;
      } else {
        card.innerHTML = `
          <div class="slot-placeholder-num">${idx + 1}</div>
          <div class="slot-details">
            <span class="slot-label">Paire N°${idx + 1}</span>
            <span class="slot-name">Choisir ↓</span>
          </div>
        `;
      }
      els.slotsBar.appendChild(card);
    });

    els.slotsBar.querySelectorAll("[data-change-slot]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slotIdx = Number(btn.getAttribute("data-change-slot"));
        state.picks[slotIdx] = null;
        state.activeSlot = slotIdx;
        renderAll();
        document.getElementById("products-grid").scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    const empty = nextEmptySlot();
    if (empty === 0) {
      els.helperBanner.className = "helper-banner";
      els.helperBanner.innerHTML =
        state.bundle === 2
          ? `👉 <strong>2. Touchez votre 1ère paire ci-dessous :</strong>`
          : `👉 <strong>2. Touchez votre paire ci-dessous :</strong>`;
    } else if (empty === 1) {
      els.helperBanner.className = "helper-banner";
      els.helperBanner.innerHTML = `✅ <strong>1ère paire choisie ! Touchez la 2ème paire :</strong>`;
    } else {
      els.helperBanner.className = "helper-banner ready";
      els.helperBanner.innerHTML = `✅ <strong>Sélection prête ! Confirmez votre adresse en bas ↓</strong>`;
    }
  }

  function renderProducts() {
    const activePicks = getActivePicks();
    els.productsGrid.innerHTML = "";

    PRODUCTS.forEach((product) => {
      const matchedSlots = [];
      activePicks.forEach((p, idx) => {
        if (p && p.productId === product.id) {
          matchedSlots.push(
            state.bundle === 2 ? `Paire ${idx + 1} (Taille ${p.size})` : `Choisie (Taille ${p.size})`
          );
        }
      });

      const card = document.createElement("article");
      card.className = `product-card ${matchedSlots.length ? "is-picked" : ""}`;
      const minS = product.sizes[0];
      const maxS = product.sizes[product.sizes.length - 1];

      const empty = nextEmptySlot();
      let btnLabel = "Choisir ce modèle";
      if (state.bundle === 2) {
        if (empty === 0) btnLabel = "Choisir en 1ère paire";
        else if (empty === 1) btnLabel = "Choisir en 2ème paire";
        else btnLabel = "Remplacer une paire";
      } else if (matchedSlots.length) {
        btnLabel = "Changer la pointure";
      }

      card.innerHTML = `
        <div class="product-img-wrap">
          <img src="${product.image}${IMG_VER}" alt="${product.name}" loading="lazy">
          ${matchedSlots.length ? `<div class="picked-pill">✓ ${matchedSlots.join(" • ")}</div>` : ""}
        </div>
        <div class="product-body">
          <div>
            <h3 class="product-name">${product.name}</h3>
            <p class="product-sizes-note">Pointures : ${minS} au ${maxS}</p>
          </div>
          <button type="button" class="pick-shoe-btn">${btnLabel}</button>
        </div>
      `;

      card.addEventListener("click", () => {
        const targetSlot = empty !== -1 ? empty : state.bundle === 2 ? 1 : 0;
        openSizeModal(product.id, targetSlot);
      });

      els.productsGrid.appendChild(card);
    });
  }

  function renderCheckoutSummary() {
    const total = computePrice(state.bundle);
    const picks = getActivePicks();
    els.submitPrice.textContent = `${total} DH`;
    els.upsellBox.hidden = state.bundle !== 1;

    const rowsHtml = picks
      .map((pick, idx) => {
        if (!pick) {
          return `
            <div class="summary-row">
              <div><strong>Paire N°${idx + 1} :</strong> <em>Pas encore choisie</em></div>
              <a href="#selection-section" class="slot-change-btn" style="text-decoration:none;">Choisir</a>
            </div>
          `;
        }
        return `
          <div class="summary-row">
            <div class="summary-item-left">
              <img src="${pick.image}" alt="${pick.name}">
              <div>
                <strong>Paire N°${idx + 1} : ${pick.name}</strong><br>
                <span>Pointure : <strong>${pick.size}</strong></span>
              </div>
            </div>
            <button type="button" class="slot-change-btn" data-summary-edit="${idx}">Modifier</button>
          </div>
        `;
      })
      .join("");

    els.summaryBox.innerHTML = `
      ${rowsHtml}
      <div class="summary-row">
        <span>Livraison partout au Maroc</span>
        <span class="free-tag">GRATUITE (0 DH)</span>
      </div>
      <div class="summary-total-line">
        <span>Total à payer à la livraison</span>
        <span>${total} DH</span>
      </div>
    `;

    els.summaryBox.querySelectorAll("[data-summary-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-summary-edit"));
        state.picks[idx] = null;
        state.activeSlot = idx;
        renderAll();
        document.getElementById("selection-section").scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    const chosenCount = picks.filter(Boolean).length;
    if (chosenCount < state.bundle) {
      els.stickyStatus.innerHTML = `
        <strong>${chosenCount} sur ${state.bundle} ${state.bundle > 1 ? "paires choisies" : "paire choisie"}</strong>
        <span>Offre ${state.bundle === 2 ? "2 Paires : 319 DH" : "1 Paire : 190 DH"} • Livraison Gratuite</span>
      `;
      els.stickyAction.textContent =
        state.bundle === 2 ? `Choisir la paire N°${chosenCount + 1}` : `Choisir ma paire`;
      els.stickyAction.href = "#selection-section";
      els.stickyAction.classList.remove("ready");
    } else {
      els.stickyStatus.innerHTML = `
        <strong>✓ Vos ${state.bundle === 2 ? "2 paires sont prêtes" : "chaussures sont prêtes"}</strong>
        <span>Total : ${total} DH • Livraison Gratuite</span>
      `;
      els.stickyAction.textContent = `Commander (${total} DH) →`;
      els.stickyAction.href = "#checkout-section";
      els.stickyAction.classList.add("ready");
    }
  }

  function renderAll() {
    renderSlotsAndBanner();
    renderProducts();
    renderCheckoutSummary();
  }

  function showFormError(msg, focusEl) {
    els.formAlert.textContent = msg;
    els.formAlert.hidden = false;
    if (focusEl) {
      focusEl.scrollIntoView({ behavior: "smooth", block: "center" });
      focusEl.focus();
    } else {
      els.formAlert.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  els.offer1.addEventListener("click", () => setBundle(1));
  els.offer2.addEventListener("click", () => setBundle(2));

  els.upsellBtn.addEventListener("click", () => {
    setBundle(2);
    document.getElementById("selection-section").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  els.modalClose.addEventListener("click", closeSizeModal);
  els.modal.addEventListener("click", (e) => {
    if (e.target === els.modal) closeSizeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.modal.hidden) closeSizeModal();
  });

  els.orderForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (state.submitting) return;
    els.formAlert.hidden = true;

    const empty = nextEmptySlot();
    if (empty !== -1) {
      showFormError(
        state.bundle === 2
          ? `Veuillez d'abord choisir votre paire N°${empty + 1} et sa pointure dans la liste ci-dessus.`
          : `Veuillez d'abord choisir votre paire et votre pointure dans la liste ci-dessus.`
      );
      document.getElementById("selection-section").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    const nameInput = document.getElementById("customer-name");
    const phoneInput = document.getElementById("customer-phone");
    const cityInput = document.getElementById("customer-city");
    const addressInput = document.getElementById("customer-address");

    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();
    const city = cityInput.value.trim();
    const address = addressInput.value.trim();

    if (name.length < 2) {
      showFormError("Merci d'écrire votre nom et prénom.", nameInput);
      return;
    }
    if (!isValidMoroccanPhone(phone)) {
      showFormError("Merci d'écrire un numéro de téléphone marocain valide (exemple : 06 12 34 56 78).", phoneInput);
      return;
    }
    if (city.length < 2) {
      showFormError("Merci d'indiquer votre ville.", cityInput);
      return;
    }
    if (address.length < 3) {
      showFormError("Merci d'indiquer votre adresse (quartier, rue ou repère).", addressInput);
      return;
    }

    state.submitting = true;
    els.submitBtn.disabled = true;

    let order = {
      ref: "NIA-" + String(Date.now()).slice(-5),
      createdAt: new Date().toISOString(),
      status: "new",
      bundle: state.bundle,
      picks: getActivePicks().map((p) => ({
        productId: p.productId,
        name: p.name,
        size: p.size
      })),
      total: computePrice(state.bundle),
      customer: { name, phone, city, address }
    };

    let whatsappPhone = STORE_WHATSAPP;

    // Enregistrement côté serveur Ops (/api/orders) avec repli local si hors-ligne
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bundle: order.bundle,
          picks: order.picks,
          customer: order.customer
        })
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.order) {
        order = data.order;
        if (data.storeWhatsapp) whatsappPhone = data.storeWhatsapp;
      } else if (!res.ok) {
        showFormError(data?.error || "Impossible d'enregistrer la commande. Merci de réessayer.");
        state.submitting = false;
        els.submitBtn.disabled = false;
        return;
      }
    } catch (_) {
      // Mode statique / hors-ligne : la commande reste sauvegardée localement et envoyée sur WhatsApp
    }

    try {
      const saved = JSON.parse(localStorage.getItem("nia_orders") || "[]");
      saved.push(order);
      localStorage.setItem("nia_orders", JSON.stringify(saved));
    } catch (_) {}

    const message = buildOrderMessage(order);
    const waUrl = `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(message)}`;

    els.confirmHeading.textContent = `Merci ${name} ! Votre commande ${order.ref} est enregistrée.`;
    els.confirmRecap.textContent = message.replace(/\*/g, "");
    els.whatsappLink.href = waUrl;
    els.orderForm.hidden = true;
    if (els.arabicAside) els.arabicAside.hidden = true;
    els.upsellBox.hidden = true;
    els.confirmationCard.hidden = false;
    els.confirmationCard.scrollIntoView({ behavior: "smooth", block: "start" });

    state.submitting = false;
    els.submitBtn.disabled = false;

    window.open(waUrl, "_blank", "noopener");
  });

  els.newOrderBtn.addEventListener("click", () => {
    els.confirmationCard.hidden = true;
    els.orderForm.hidden = false;
    if (els.arabicAside) els.arabicAside.hidden = false;
    els.orderForm.reset();
    state.picks = [null, null];
    state.activeSlot = 0;
    renderAll();
    document.getElementById("selection-section").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  renderAll();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { PRODUCTS, computePrice, isValidMoroccanPhone, buildOrderMessage };
}
