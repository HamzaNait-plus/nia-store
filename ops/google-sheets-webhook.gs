/**
 * Script Google Sheets pour NIA Store (nia-store.ma)
 * Installation en 1 minute :
 * 1. Créez un Google Sheet vide -> Extensions -> Apps Script
 * 2. Collez ce code -> Déployer -> Nouveau déploiement -> Application Web (Accès : Tout le monde)
 * 3. Copiez l'URL obtenue dans la variable d'environnement GOOGLE_SHEETS_WEBHOOK_URL sur Vercel
 */
function doPost(e) {
  var payload = JSON.parse(e.postData.contents);
  var o = payload.order;
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();

  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "Référence",
      "Date",
      "Statut",
      "Nom Cliente",
      "Téléphone",
      "Ville",
      "Adresse",
      "Offre",
      "Paire 1",
      "Pointure 1",
      "Paire 2",
      "Pointure 2",
      "Total (DH)",
      "Note Suivi"
    ]);
  }

  var p1 = (o.picks && o.picks[0]) || {};
  var p2 = (o.picks && o.picks[1]) || {};
  var rowValues = [
    o.ref,
    o.createdAt,
    o.status,
    o.customer.name,
    "'" + o.customer.phone,
    o.customer.city,
    o.customer.address,
    o.total === 229 ? "UGG (229 DH)" : o.bundle === 2 ? "2 Paires (319 DH)" : "1 Paire (190 DH)",
    p1.name || "",
    p1.size || "",
    p2.name || "",
    p2.size || "",
    o.total,
    o.note || ""
  ];

  // Mise à jour de la ligne existante si le statut change depuis /admin.html
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === o.ref) {
      sheet.getRange(i + 1, 1, 1, rowValues.length).setValues([rowValues]);
      return ContentService.createTextOutput(JSON.stringify({ ok: true, updated: true })).setMimeType(
        ContentService.MimeType.JSON
      );
    }
  }

  sheet.appendRow(rowValues);
  return ContentService.createTextOutput(JSON.stringify({ ok: true, created: true })).setMimeType(
    ContentService.MimeType.JSON
  );
}
