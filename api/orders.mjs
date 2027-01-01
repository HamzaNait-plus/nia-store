// Vercel Node.js Function (Fluid Compute) — COD Order Operations API
// Stockage : Upstash Redis REST en production sur Vercel (0 dépendance npm) ou magasin local injecté par server.mjs en développement.

const PRICES = { 1: 190, 2: 319 };
const UGG_PRICE = 229;
const UGG_IDS = new Set(["ugg-camel", "ugg-marron", "ugg-beige", "ugg-noire"]);
const EXTENDED_IDS = new Set(["samba-blanche", "samba-noire", "airforce-blanche"]);
const ALLOWED_PRODUCT_IDS = new Set([
  ...UGG_IDS,
  ...EXTENDED_IDS,
  "samba-blanche-gris",
  "samba-creme-noir",
  "samba-beige",
  "samba-blanche-bordeaux",
  "samba-marron",
  "samba-bordeaux",
  "samba-rouge",
  "samba-marine",
  "spezial-beige-blanc",
  "spezial-beige-noir",
  "spezial-marron",
  "spezial-noire",
  "spezial-grise",
  "spezial-bordeaux",
  "spezial-rouge",
  "spezial-marine-ciel",
  "campus-beige",
  "campus-noire",
  "campus-grise",
  "dunk-marron",
  "dunk-rose",
  "jordan-rose"
]);
const VALID_STATUSES = new Set(["new", "confirmed", "shipped", "delivered", "cancelled"]);
const REDIS_HASH_KEY = "nia:orders:h1";

// Mémoire de secours et verrou séquentiel local (évite les écrasements concurrents)
const memoryFallback = [];
let localWriteChain = Promise.resolve();
const rateHits = new Map();

function isRateLimited(request) {
  const ip =
    (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "";
  if (!ip) return false;
  const now = Date.now();
  const recent = (rateHits.get(ip) || []).filter((t) => now - t < 60_000);
  if (recent.length >= 10) return true;
  recent.push(now);
  rateHits.set(ip, recent);
  return false;
}

function getAdminKey() {
  return process.env.ADMIN_KEY || "nia-admin-2026";
}

function isAuthorized(request) {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  return Boolean(token) && token === getAdminKey();
}

function isValidMoroccanPhone(raw) {
  const digits = String(raw || "").replace(/[\s.\-()]/g, "");
  return /^(?:0[567]\d{8}|\+?212[567]\d{8})$/.test(digits);
}

function normalizeMoroccanPhone(raw) {
  const digits = String(raw || "").replace(/[\s.\-()]/g, "");
  if (digits.startsWith("+212")) return "0" + digits.slice(4);
  if (digits.startsWith("212") && digits.length === 12) return "0" + digits.slice(3);
  return digits;
}

async function redisCmd(args) {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const res = await fetch(redisUrl.replace(/\/$/, ""), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${redisToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(args)
  });
  if (!res.ok) throw new Error(`Upstash error: ${res.status}`);
  return res.json();
}

function hasRedis() {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

async function loadOrders() {
  if (hasRedis()) {
    const payload = await redisCmd(["HVALS", REDIS_HASH_KEY]);
    const list = (payload.result || []).map((raw) => JSON.parse(raw));
    list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return list;
  }

  if (globalThis.__NIA_LOCAL_STORE__) {
    return await globalThis.__NIA_LOCAL_STORE__.read();
  }

  return [...memoryFallback];
}

async function upsertOrder(order) {
  if (hasRedis()) {
    // Écriture atomique par référence : deux commandes simultanées ne peuvent jamais s'écraser
    await redisCmd(["HSET", REDIS_HASH_KEY, order.ref, JSON.stringify(order)]);
    return;
  }

  const run = async () => {
    const orders = globalThis.__NIA_LOCAL_STORE__
      ? await globalThis.__NIA_LOCAL_STORE__.read()
      : [...memoryFallback];
    const idx = orders.findIndex((o) => o.ref === order.ref);
    if (idx === -1) orders.unshift(order);
    else orders[idx] = order;

    if (globalThis.__NIA_LOCAL_STORE__) {
      await globalThis.__NIA_LOCAL_STORE__.write(orders);
    } else {
      memoryFallback.length = 0;
      memoryFallback.push(...orders);
    }
  };
  localWriteChain = localWriteChain.then(run, run);
  await localWriteChain;
}

async function findOrder(ref) {
  if (hasRedis()) {
    const payload = await redisCmd(["HGET", REDIS_HASH_KEY, ref]);
    return payload.result ? JSON.parse(payload.result) : null;
  }
  const orders = await loadOrders();
  return orders.find((o) => o.ref === ref) || null;
}

async function notifyOpsChannels(event, order) {
  const tasks = [];

  // 1. Synchronisation automatique Google Sheets (Apps Script Webhook)
  if (process.env.GOOGLE_SHEETS_WEBHOOK_URL) {
    tasks.push(
      fetch(process.env.GOOGLE_SHEETS_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event, order })
      }).catch((err) => console.error("Google Sheets webhook failed:", err.message))
    );
  }

  // 2. Notification instantanée Telegram au gérant dès qu'une commande tombe
  if (event === "order.created" && process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
    const picksText = order.picks
      .map((p, i) => `• Paire ${i + 1}: ${p.name} (Taille ${p.size})`)
      .join("\n");
    const text = [
      `🛍️ NOUVELLE COMMANDE ${order.ref}`,
      `💰 ${order.total} DH (${order.bundle === 2 ? "2 Paires" : "1 Paire"})`,
      picksText,
      `👤 ${order.customer.name}`,
      `📞 ${order.customer.phone}`,
      `🏙️ Ville: ${order.customer.city}`,
      `📍 Adresse: ${order.customer.address}`
    ].join("\n");

    tasks.push(
      fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text })
      }).catch((err) => console.error("Telegram notification failed:", err.message))
    );
  }

  // 3. Webhook générique (Make / Zapier / n8n / ERP transporteur COD)
  if (process.env.OPS_WEBHOOK_URL) {
    tasks.push(
      fetch(process.env.OPS_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event, order })
      }).catch((err) => console.error("Generic ops webhook failed:", err.message))
    );
  }

  await Promise.all(tasks);
}

function validateNewOrder(body) {
  const bundle = Number(body?.bundle);
  if (bundle !== 1 && bundle !== 2) {
    return { error: "Offre invalide (choisissez 1 ou 2 paires)." };
  }

  const picks = Array.isArray(body?.picks) ? body.picks : [];
  if (picks.length !== bundle) {
    return { error: `Veuillez sélectionner exactement ${bundle} paire(s).` };
  }

  const cleanPicks = [];
  for (const p of picks) {
    const productId = String(p?.productId || "").trim();
    const name = String(p?.name || "").trim();
    const size = Number(p?.size);
    const maxSize = EXTENDED_IDS.has(productId) ? 43 : 40;
    if (!ALLOWED_PRODUCT_IDS.has(productId) || !name || !Number.isInteger(size) || size < 37 || size > maxSize) {
      return { error: `Pointure ou modèle invalide (${name || productId} : ${size}).` };
    }
    cleanPicks.push({ productId, name: name.slice(0, 80), size });
  }

  const name = String(body?.customer?.name || "").trim();
  const rawPhone = String(body?.customer?.phone || "").trim();
  const city = String(body?.customer?.city || "").trim();
  const address = String(body?.customer?.address || "").trim();

  if (name.length < 2) return { error: "Nom complet requis." };
  if (!isValidMoroccanPhone(rawPhone)) return { error: "Numéro de téléphone marocain invalide." };
  if (city.length < 2) return { error: "Ville requise." };
  if (address.length < 3) return { error: "Adresse requise." };

  const uggCount = cleanPicks.filter((p) => UGG_IDS.has(p.productId)).length;
  if (uggCount > 0 && uggCount !== cleanPicks.length) {
    return { error: "Veuillez commander les modèles UGG séparément." };
  }
  const total = uggCount > 0 ? UGG_PRICE * bundle : PRICES[bundle];

  return {
    value: {
      bundle,
      picks: cleanPicks,
      total,
      customer: {
        name: name.slice(0, 100),
        phone: normalizeMoroccanPhone(rawPhone),
        city: city.slice(0, 80),
        address: address.slice(0, 220)
      }
    }
  };
}

function escapeCsv(val) {
  const s = String(val ?? "").replace(/\r?\n/g, " ");
  if (/[",;]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function ordersToCsv(orders) {
  const headers = [
    "Reference",
    "Date",
    "Statut",
    "Nom_Cliente",
    "Telephone",
    "Ville",
    "Adresse",
    "Offre",
    "Paire_1",
    "Pointure_1",
    "Paire_2",
    "Pointure_2",
    "Total_DH",
    "Note_Suivi"
  ];
  const rows = [headers.join(",")];
  for (const o of orders) {
    const p1 = o.picks?.[0] || {};
    const p2 = o.picks?.[1] || {};
    rows.push(
      [
        o.ref,
        o.createdAt,
        o.status,
        o.customer?.name,
        o.customer?.phone,
        o.customer?.city,
        o.customer?.address,
        o.picks?.every((p) => UGG_IDS.has(p.productId))
          ? `UGG (${o.total} DH)`
          : o.bundle === 2
            ? "2 Paires (319 DH)"
            : "1 Paire (190 DH)",
        p1.name || "",
        p1.size || "",
        p2.name || "",
        p2.size || "",
        o.total,
        o.note || ""
      ]
        .map(escapeCsv)
        .join(",")
    );
  }
  // UTF-8 BOM pour ouverture directe parfaite dans Excel (accents français et texte arabe)
  return "\uFEFF" + rows.join("\n");
}

export async function POST(request) {
  if (isRateLimited(request)) {
    return Response.json({ error: "Trop de tentatives. Merci de patienter une minute." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const checked = validateNewOrder(body);
    if (checked.error) {
      return Response.json({ error: checked.error }, { status: 400 });
    }

    const rand = Math.floor(100 + Math.random() * 900);
    const order = {
      ref: `NIA-${String(Date.now()).slice(-4)}${rand}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: "new",
      note: "",
      ...checked.value
    };

    await upsertOrder(order);
    await notifyOpsChannels("order.created", order);

    return Response.json(
      {
        ok: true,
        order,
        storeWhatsapp: process.env.STORE_WHATSAPP || ""
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/orders failed:", err);
    return Response.json({ error: "Impossible d'enregistrer la commande." }, { status: 500 });
  }
}

export async function GET(request) {
  if (!isAuthorized(request)) {
    return Response.json({ error: "Accès non autorisé (clé admin invalide)." }, { status: 401 });
  }

  try {
    const orders = await loadOrders();
    const url = new URL(request.url);
    if (url.searchParams.get("format") === "csv") {
      return new Response(ordersToCsv(orders), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="commandes-nia-store-${new Date().toISOString().slice(0, 10)}.csv"`
        }
      });
    }

    return Response.json({
      ok: true,
      storageMode: process.env.UPSTASH_REDIS_REST_URL
        ? "upstash-redis"
        : globalThis.__NIA_LOCAL_STORE__
          ? "local-json"
          : "memory",
      orders
    });
  } catch (err) {
    console.error("GET /api/orders failed:", err);
    return Response.json({ error: "Erreur lecture des commandes." }, { status: 500 });
  }
}

export async function PATCH(request) {
  if (!isAuthorized(request)) {
    return Response.json({ error: "Accès non autorisé." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const ref = String(body?.ref || "").trim();
    if (!ref) return Response.json({ error: "Référence commande manquante." }, { status: 400 });

    const target = await findOrder(ref);
    if (!target) return Response.json({ error: "Commande introuvable." }, { status: 404 });

    if (body.status !== undefined) {
      if (!VALID_STATUSES.has(body.status)) {
        return Response.json({ error: "Statut invalide." }, { status: 400 });
      }
      target.status = body.status;
    }
    if (body.note !== undefined) {
      target.note = String(body.note).slice(0, 300);
    }
    if (body.city !== undefined && String(body.city).trim().length >= 2) {
      target.customer.city = String(body.city).trim().slice(0, 80);
    }
    if (body.address !== undefined && String(body.address).trim().length >= 3) {
      target.customer.address = String(body.address).trim().slice(0, 220);
    }
    target.updatedAt = new Date().toISOString();

    await upsertOrder(target);
    await notifyOpsChannels("order.updated", target);

    return Response.json({ ok: true, order: target });
  } catch (err) {
    console.error("PATCH /api/orders failed:", err);
    return Response.json({ error: "Erreur mise à jour commande." }, { status: 500 });
  }
}
