import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import * as ordersApi from "./api/orders.mjs";

const require = createRequire(import.meta.url);
const { PRODUCTS, computePrice, isValidMoroccanPhone, buildOrderMessage } = require("./app.js");

// 1. Vérification des prix de l'offre (1 paire = 190 DH, 2 paires = 319 DH)
assert.equal(computePrice(1), 190);
assert.equal(computePrice(2), 319);

// 2. Vérification des 24 modèles et de leurs pointures
assert.equal(PRODUCTS.length, 24);
for (const p of PRODUCTS) {
  const imgPath = path.join("/Users/Apple/.gemini/antigravity/scratch/nia-store", p.image);
  assert.ok(fs.existsSync(imgPath), `Image manquante pour ${p.id}`);
  if (p.id === "samba-blanche" || p.id === "samba-noire") {
    assert.deepEqual(p.sizes, [37, 38, 39, 40, 41, 42, 43]);
  } else {
    assert.deepEqual(p.sizes, [37, 38, 39, 40]);
  }
}

// 3. Validation téléphone marocain & message WhatsApp avec Ville seule et Adresse seule
assert.equal(isValidMoroccanPhone("06 12 34 56 78"), true);
assert.equal(isValidMoroccanPhone("+212712345678"), true);
assert.equal(isValidMoroccanPhone("12345"), false);

const msg = buildOrderMessage({
  ref: "NIA-12345",
  bundle: 2,
  picks: [
    { name: "Samba Blanche", size: 42 },
    { name: "Spezial Rouge", size: 38 }
  ],
  total: 319,
  customer: {
    name: "Khadija El Amrani",
    phone: "0612345678",
    city: "Casablanca",
    address: "Quartier Maârif, Rue 12, N° 4"
  }
});
assert.ok(msg.includes("Ville : Casablanca"));
assert.ok(msg.includes("Adresse : Quartier Maârif, Rue 12, N° 4"));

// 4. Test complet de l'API Ops (/api/orders : création, sécurité, statut, export CSV)
const badSizeReq = new Request("http://localhost:8123/api/orders", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    bundle: 1,
    picks: [{ productId: "campus-beige", name: "Campus Beige", size: 42 }],
    customer: { name: "Fatima", phone: "0612345678", city: "Rabat", address: "Agdal Rue 5" }
  })
});
assert.equal((await ordersApi.POST(badSizeReq)).status, 400, "Doit refuser pointure 42 sur Campus Beige");

const missingAddrReq = new Request("http://localhost:8123/api/orders", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    bundle: 1,
    picks: [{ productId: "samba-blanche", name: "Samba Blanche", size: 42 }],
    customer: { name: "Fatima", phone: "0612345678", city: "Rabat", address: "" }
  })
});
assert.equal((await ordersApi.POST(missingAddrReq)).status, 400, "Doit exiger l'adresse séparée");

const okReq = new Request("http://localhost:8123/api/orders", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    bundle: 2,
    picks: [
      { productId: "samba-blanche", name: "Samba Blanche", size: 42 },
      { productId: "spezial-rouge", name: "Spezial Rouge", size: 38 }
    ],
    customer: { name: "Amina Bennani", phone: "+212 6 55 44 33 22", city: "Marrakech", address: "Guéliz Av Mohammed V" }
  })
});
const createRes = await ordersApi.POST(okReq);
assert.equal(createRes.status, 201);
const created = await createRes.json();
assert.equal(created.order.total, 319);
assert.equal(created.order.customer.phone, "0655443322");
assert.equal(created.order.customer.city, "Marrakech");
assert.equal(created.order.customer.address, "Guéliz Av Mohammed V");

// Accès sans clé admin refusé
const unauthRes = await ordersApi.GET(new Request("http://localhost:8123/api/orders"));
assert.equal(unauthRes.status, 401);

// Mise à jour statut + note par le gérant
const patchRes = await ordersApi.PATCH(
  new Request("http://localhost:8123/api/orders", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer nia-admin-2026"
    },
    body: JSON.stringify({
      ref: created.order.ref,
      status: "confirmed",
      note: "Confirmée par téléphone - livraison demain"
    })
  })
);
assert.equal(patchRes.status, 200);

// Export CSV transporteur : refuse ?key= en URL, accepte Authorization header
const badCsvRes = await ordersApi.GET(
  new Request("http://localhost:8123/api/orders?format=csv&key=nia-admin-2026")
);
assert.equal(badCsvRes.status, 401, "Ne doit plus accepter la clé admin en URL");

const csvRes = await ordersApi.GET(
  new Request("http://localhost:8123/api/orders?format=csv", {
    headers: { Authorization: "Bearer nia-admin-2026" }
  })
);
assert.equal(csvRes.status, 200);
const csvText = await csvRes.text();
assert.ok(csvText.includes("Reference,Date,Statut,Nom_Cliente,Telephone,Ville,Adresse"));
assert.ok(csvText.includes("Marrakech,Guéliz Av Mohammed V"));
assert.ok(csvText.includes("confirmed"));

// 5. Test page /ugg (4 modèles, 229 DH, pointures 37-40 uniquement)
const { UGG_PRODUCTS, UGG_PRICE } = require("./ugg.js");
assert.equal(UGG_PRICE, 229);
assert.equal(UGG_PRODUCTS.length, 4);
for (const p of UGG_PRODUCTS) {
  const imgPath = path.join("/Users/Apple/.gemini/antigravity/scratch/nia-store", p.image);
  assert.ok(fs.existsSync(imgPath), `Image UGG manquante pour ${p.id}`);
  assert.deepEqual(p.sizes, [37, 38, 39, 40]);
}

const badUggSize = await ordersApi.POST(
  new Request("http://localhost:8123/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      bundle: 1,
      picks: [{ productId: "ugg-camel", name: "UGG Tazz Camel", size: 41 }],
      customer: { name: "Salma", phone: "0612345678", city: "Fès", address: "Atlas Rue 3" }
    })
  })
);
assert.equal(badUggSize.status, 400, "UGG doit refuser pointure 41");

const okUggRes = await ordersApi.POST(
  new Request("http://localhost:8123/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      bundle: 1,
      picks: [{ productId: "ugg-beige", name: "UGG Tazz Beige", size: 38 }],
      customer: { name: "Salma", phone: "0612345678", city: "Fès", address: "Atlas Rue 3" }
    })
  })
);
assert.equal(okUggRes.status, 201);
const okUgg = await okUggRes.json();
assert.equal(okUgg.order.total, 229);

const badProductId = await ordersApi.POST(
  new Request("http://localhost:8123/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      bundle: 1,
      picks: [{ productId: "fake-shoe", name: "Fake", size: 38 }],
      customer: { name: "Salma", phone: "0612345678", city: "Fès", address: "Atlas Rue 3" }
    })
  })
);
assert.equal(badProductId.status, 400, "Doit refuser un productId hors catalogue");

console.log("ALL STORE & OPS TESTS PASSED");
