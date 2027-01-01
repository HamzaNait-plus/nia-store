const STORE_WHATSAPP = "212613806148";
const UGG_PRICE = 229;
const SIZES_UGG = [37, 38, 39, 40];

const UGG_PRODUCTS = [
  { id: "ugg-camel", name: "UGG Tazz Camel", image: "images/ugg-camel.jpg", sizes: SIZES_UGG },
  { id: "ugg-marron", name: "UGG Tazz Marron", image: "images/ugg-marron.jpg", sizes: SIZES_UGG },
  { id: "ugg-beige", name: "UGG Tazz Beige", image: "images/ugg-beige.jpg", sizes: SIZES_UGG },
  { id: "ugg-noire", name: "UGG Tazz Noire", image: "images/ugg-noire.jpg", sizes: SIZES_UGG }
];

function isValidMoroccanPhone(raw) {
  const digits = String(raw || "").replace(/[\s.\-()]/g, "");
  return /^(?:0[567]\d{8}|\+?212[567]\d{8})$/.test(digits);
}

function buildUggOrderMessage(order) {
  const p = order.picks[0];
  return [
    `🛍️ *NOUVELLE COMMANDE UGG — NIA STORE (nia-store.ma/ugg)*`,
    `Référence : *${order.ref}*`,
    `--------------------------`,
    `👢 Modèle : *${p.name}* — Pointure *${p.size}*`,
    `--------------------------`,
    `💰 Total à payer au livreur : *${order.total} DH* (Livraison GRATUITE)`,
    `📦 Vérification du colis avant paiement`,
    `--------------------------`,
    `👤 Cliente : ${order.customer.name}`,
    `📞 Téléphone : ${order.customer.phone}`,
    `🏙️ Ville : ${order.customer.city}`,
    `📍 Adresse : ${order.customer.address}`
  ].join("\n");
}

if (typeof document !== "undefined") {
  const state = {
    pick: null,
    modalProductId: null,
    submitting: false
  };

  const els = {
    helperBanner: document.getElementById("helper-banner"),
    productsGrid: document.getElementById("products-grid"),
    summaryBox: document.getElementById("order-summary-box"),
    submitBtn: document.getElementById("submit-order-btn"),
    orderForm: document.getElementById("order-form"),
    arabicAside: document.getElementById("arabic-checkout-aside"),
    formAlert: document.getElementById("form-alert"),
    confirmationCard: document.getElementById("confirmation-card"),
    confirmHeading: document.getElementById("confirm-heading"),
    confirmRecap: document.getElementById("confirm-recap"),
    whatsappDirectLink: document.getElementById("whatsapp-direct-link"),
    newOrderBtn: document.getElementById("new-order-btn"),
    stickyStatus: document.getElementById("sticky-status"),
    stickyActionBtn: document.getElementById("sticky-action-btn"),
    modal: document.getElementById("size-modal"),
    modalClose: document.getElementById("modal-close"),
    modalImg: document.getElementById("modal-shoe-img"),
    modalTitle: document.getElementById("modal-shoe-title"),
    modalSizesGrid: document.getElementById("modal-sizes-grid"),
    inputName: document.getElementById("customer-name"),
    inputPhone: document.getElementById("customer-phone"),
    inputCity: document.getElementById("customer-city"),
    inputAddress: document.getElementById("customer-address")
  };

  function showFormError(msg) {
    els.formAlert.textContent = msg;
    els.formAlert.hidden = false;
    els.formAlert.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function clearFormError() {
    els.formAlert.textContent = "";
    els.formAlert.hidden = true;
  }

  function openSizeModal(productId) {
    const product = UGG_PRODUCTS.find((p) => p.id === productId);
    if (!product) return;
    state.modalProductId = productId;
    els.modalImg.src = product.image;
    els.modalImg.alt = product.name;
    els.modalTitle.textContent = product.name;
    els.modalSizesGrid.innerHTML = product.sizes
      .map((s) => `<button type="button" class="size-btn" data-size="${s}">${s}</button>`)
      .join("");
    els.modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeSizeModal() {
    els.modal.hidden = true;
    state.modalProductId = null;
    document.body.style.overflow = "";
  }

  function chooseSize(size) {
    const product = UGG_PRODUCTS.find((p) => p.id === state.modalProductId);
    if (!product) return;
    state.pick = {
      productId: product.id,
      name: product.name,
      image: product.image,
      size: Number(size)
    };
    closeSizeModal();
    clearFormError();
    renderAll();

    const checkout = document.getElementById("checkout-section");
    if (checkout) {
      setTimeout(() => checkout.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    }
  }

  function renderProducts() {
    els.productsGrid.innerHTML = UGG_PRODUCTS.map((product) => {
      const selected = state.pick && state.pick.productId === product.id;
      return `
        <article class="product-card ${selected ? "is-picked" : ""}" data-product-id="${product.id}">
          <div class="product-img-wrap">
            <img src="${product.image}" alt="${product.name}" loading="lazy">
            ${selected ? `<div class="picked-pill">✓ Choisie — Pointure ${state.pick.size}</div>` : ""}
          </div>
          <div class="product-body">
            <div>
              <h3 class="product-name">${product.name}</h3>
              <p class="product-sizes-note">Pointures : 37 au 40 • <strong>${UGG_PRICE} DH</strong></p>
            </div>
            <button type="button" class="pick-shoe-btn" data-pick-product="${product.id}">
              ${selected ? "Changer la pointure" : "Choisir ce modèle"}
            </button>
          </div>
        </article>
      `;
    }).join("");
  }

  function renderSummaryAndBars() {
    if (state.pick) {
      els.helperBanner.classList.add("ready");
      els.helperBanner.innerHTML = `✅ <strong>Modèle choisi : ${state.pick.name} (Pointure ${state.pick.size})</strong> — Remplissez vos informations ci-dessous.`;
      els.summaryBox.innerHTML = `
        <div class="summary-row">
          <div class="summary-item-left">
            <img src="${state.pick.image}" alt="${state.pick.name}">
            <div>
              <strong>${state.pick.name}</strong><br>
              <span>Pointure : <strong>${state.pick.size}</strong></span>
            </div>
          </div>
          <button type="button" class="slot-change-btn" id="change-ugg-btn">Modifier</button>
        </div>
        <div class="summary-row">
          <span>Livraison partout au Maroc</span>
          <span class="free-tag">GRATUITE (0 DH)</span>
        </div>
        <div class="summary-total-line">
          <span>Total à payer à la livraison</span>
          <span>${UGG_PRICE} DH</span>
        </div>
      `;
      els.stickyStatus.innerHTML = `<strong>${state.pick.name} (${state.pick.size})</strong><span>Total : ${UGG_PRICE} DH • Livraison gratuite</span>`;
      els.stickyActionBtn.textContent = "Finaliser la commande";
      els.stickyActionBtn.setAttribute("href", "#checkout-section");
    } else {
      els.helperBanner.classList.remove("ready");
      els.helperBanner.innerHTML = `👉 <strong>1. Touchez la couleur UGG de votre choix ci-dessous :</strong>`;
      els.summaryBox.innerHTML = `
        <div class="summary-row">
          <div><strong>Modèle UGG :</strong> <em>Pas encore choisi</em></div>
          <a href="#selection-section" class="slot-change-btn" style="text-decoration:none;">Choisir</a>
        </div>
        <div class="summary-row">
          <span>Livraison partout au Maroc</span>
          <span class="free-tag">GRATUITE (0 DH)</span>
        </div>
        <div class="summary-total-line">
          <span>Total à payer à la livraison</span>
          <span>${UGG_PRICE} DH</span>
        </div>
      `;
      els.stickyStatus.innerHTML = `<strong>Aucun modèle choisi</strong><span>UGG Tazz : ${UGG_PRICE} DH</span>`;
      els.stickyActionBtn.textContent = "Choisir mon modèle";
      els.stickyActionBtn.setAttribute("href", "#selection-section");
    }
  }

  function renderAll() {
    renderProducts();
    renderSummaryAndBars();
  }

  els.productsGrid.addEventListener("click", (e) => {
    const card = e.target.closest("[data-product-id]");
    if (card) openSizeModal(card.dataset.productId);
  });

  els.summaryBox.addEventListener("click", (e) => {
    if (e.target.id === "change-ugg-btn") {
      document.getElementById("selection-section").scrollIntoView({ behavior: "smooth" });
    }
  });

  els.modalSizesGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-size]");
    if (btn) chooseSize(btn.dataset.size);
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
    clearFormError();

    if (!state.pick) {
      showFormError("Veuillez d'abord choisir votre couleur UGG et votre pointure ci-dessus.");
      document.getElementById("selection-section").scrollIntoView({ behavior: "smooth" });
      return;
    }

    const name = els.inputName.value.trim();
    const phone = els.inputPhone.value.trim();
    const city = els.inputCity.value.trim();
    const address = els.inputAddress.value.trim();

    if (name.length < 2) {
      showFormError("Veuillez écrire votre Nom et Prénom.");
      els.inputName.focus();
      return;
    }
    if (!isValidMoroccanPhone(phone)) {
      showFormError("Veuillez entrer un numéro de téléphone marocain valide (ex : 06 12 34 56 78).");
      els.inputPhone.focus();
      return;
    }
    if (city.length < 2) {
      showFormError("Veuillez indiquer votre Ville.");
      els.inputCity.focus();
      return;
    }
    if (address.length < 3) {
      showFormError("Veuillez indiquer votre Adresse de livraison.");
      els.inputAddress.focus();
      return;
    }

    state.submitting = true;
    els.submitBtn.disabled = true;

    let order = {
      ref: `NIA-${String(Date.now()).slice(-6)}`,
      bundle: 1,
      picks: [state.pick],
      total: UGG_PRICE,
      customer: { name, phone, city, address }
    };
    let whatsappPhone = STORE_WHATSAPP;

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bundle: 1,
          picks: [{ productId: state.pick.productId, name: state.pick.name, size: state.pick.size }],
          customer: { name, phone, city, address }
        })
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.order) {
        order = { ...data.order, picks: [state.pick] };
        if (data.storeWhatsapp) whatsappPhone = data.storeWhatsapp;
      } else if (data?.error) {
        showFormError(data.error);
        state.submitting = false;
        els.submitBtn.disabled = false;
        return;
      }
    } catch {
      // Fallback hors-ligne : ouvre tout de même WhatsApp pour ne jamais perdre la commande
    }

    const message = buildUggOrderMessage(order);
    const waUrl = `https://wa.me/${whatsappPhone}?text=${encodeURIComponent(message)}`;

    els.confirmHeading.textContent = `Merci ${name} ! Commande ${order.ref} enregistrée.`;
    els.confirmRecap.textContent = message.replace(/\*/g, "");
    els.whatsappDirectLink.href = waUrl;
    els.orderForm.hidden = true;
    if (els.arabicAside) els.arabicAside.hidden = true;
    els.confirmationCard.hidden = false;
    els.confirmationCard.scrollIntoView({ behavior: "smooth", block: "center" });

    window.open(waUrl, "_blank", "noopener");
    state.submitting = false;
    els.submitBtn.disabled = false;
  });

  els.newOrderBtn.addEventListener("click", () => {
    els.confirmationCard.hidden = true;
    els.orderForm.hidden = false;
    if (els.arabicAside) els.arabicAside.hidden = false;
    els.orderForm.reset();
    state.pick = null;
    renderAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  renderAll();
}

if (typeof module !== "undefined") {
  module.exports = { UGG_PRODUCTS, UGG_PRICE, buildUggOrderMessage };
}
