import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const root=resolve(import.meta.dirname,"..");
const read=path=>readFileSync(resolve(root,path),"utf8");
const errors=[];
const check=(condition,message)=>{if(!condition)errors.push(message)};
const contains=(path,needle,message)=>check(read(path).includes(needle),message||path+" enthält nicht: "+needle);

const workerSource=read("cloudflare/src/index.js");
const publicSiteReadHandler=workerSource.split('if (url.pathname === "/api/site" && request.method === "GET") {')[1]?.split('if (url.pathname === "/api/contact")')[0]||"";
check(Boolean(publicSiteReadHandler),"Öffentlicher CMS-Lese-Endpunkt /api/site fehlt.");
check(!publicSiteReadHandler.includes("UPDATE content"),"Öffentlicher CMS-Lese-Endpunkt darf keine Kontaktwerte in D1 verändern.");
check(!publicSiteReadHandler.includes('content["kontakt/email"] ='),"Öffentlicher CMS-Lese-Endpunkt überschreibt die gespeicherte Kontakt-E-Mail.");


contains("cloudflare/wrangler.jsonc",'"ADMIN_TOKEN_FALLBACK_ENABLED": "false"',"Token-Fallback muss deaktiviert bleiben.");
contains("cloudflare/wrangler.jsonc",'"ADMIN_ALLOWED_EMAILS": "gudeliusvermessung@web.de,jost@gudeliusvermessung.de"',"Admin-Allowlist wurde verändert.");
contains("cloudflare/src/index.js",'"/api/admin/drafts/discard"',"Mehrfach-Verwerfen von Entwürfen fehlt.");
const publishHandler=workerSource.split("async function publishContentDrafts(request,env,cors,principal){")[1]?.split("\nasync function handleAdminBackup(env){")[0]||"";
check(Boolean(publishHandler),"Entwurfs-Publish-Handler fehlt.");
check(publishHandler.includes("await env.DB.batch(statements)"),"Veröffentlichung darf keine unabhängigen Einzel-Commits verwenden.");
check(publishHandler.includes("requestedKeys.length")&&publishHandler.includes("422,cors"),"Auswahl und Feldwerte werden vor Veröffentlichung nicht geprüft.");
check(publishHandler.includes("suppressedDraftKeys")&&publishHandler.includes("removedChildren"),"Gelöschte Projekte müssen innerhalb der Publish-Transaktion abgesichert werden.");
contains("admin/admin.js","if(hasAdminDirty()||hasPendingMediaCrops())","Ungespeicherte Felder/Bildausschnitte dürfen nicht veröffentlicht werden.");
check((workerSource.match(/cmsPublicationValueError\(key,value\)/g)||[]).length>=3,"Validierung fehlt für direkte Speicherung und Entwürfe.");
check(publishHandler.includes("cmsPublicationValueError(draft.key,value)"),"Validierung fehlt für die Entwurfs-Veröffentlichung.");
check(publishHandler.includes("media_cleanup_failed:mediaCleanupFailed"),"Medien-Aufräumfehler dürfen nach erfolgreichem D1-Publish nicht verschwiegen werden.");
check(publishHandler.includes("'draft_publish_delete'")&&publishHandler.includes("DELETE FROM content WHERE "), "Publizierte Kind-Datensätze müssen beim Lösch-Publish aus Live und Entwürfen entfernt werden.");
const adminSource=read("admin/admin.js");
check((adminSource.match(/if\(!cmsDraftMode\)\{\s*try\{\s*const (?:mr|mediaResponse)=await fetch\(getApi\(\)\+"\/api\/admin\/media\//g)||[]).length===2,
  "Projekt- und Technik-Löschungen müssen R2-/Live-Löschen während des Entwurfsmodus verhindern.");
contains("admin/admin.js","const failedMedia=Array.isArray(data.media_cleanup_failed)","Fehlgeschlagenes R2-Aufräumen muss beim Publish sichtbar sein.");
contains("admin/admin.js","verändert die öffentliche Website SOFORT","R2-Dateiänderungen brauchen im Entwurfsmodus eine ausdrückliche Warnung.");
contains("admin/admin.js",'sessionStorage.getItem("gudelius-cms-draft-mode")!=="0"',"Neue Admin-Sitzungen sollen im Entwurfsmodus starten.");

contains("cloudflare/src/index.js","live_value","Entwurfs-API liefert keinen Live-Wert.");
contains("cloudflare/src/index.js","draft_value","Entwurfs-API liefert keinen Entwurfswert.");
contains("admin/audit/index.html","draftPublishSelected","Entwurfs-Auswahl/Publish fehlt.");
contains("admin/audit/index.html","Live ↔ Entwurf vergleichen","Entwurfs-Differenzansicht fehlt.");

contains("assets/admin-cropper.js","media-crop-target-frame","Cropper-Zielvorschau fehlt.");
contains("assets/admin-cropper.js","Empfohlenen Ausschnitt verwenden","Cropper-Empfehlungs-Preset fehlt.");
contains("assets/admin-cropper.js","media-crop-x-value","Cropper-Zahlenwerte fehlen.");
contains("assets/admin-cropper.js","resetSingleCropValue","Cropper-Zahlenwerte lassen sich nicht einzeln auf Standard zurücksetzen.");
contains("assets/admin-cropper.js",'key:"x",value:50',"Horizontal-Standardwert ist nicht 50 %.");
contains("assets/admin-cropper.js",'key:"y",value:50',"Vertikal-Standardwert ist nicht 50 %.");
contains("assets/admin-cropper.js",'key:"zoom",value:100',"Zoom-Standardwert ist nicht 100 %.");
contains("assets/admin-cropper.js",'key:"rotation",value:0',"Drehungs-Standardwert ist nicht 0°.");
contains("admin/admin.css",".media-crop-value:hover","Klickbare Cropper-Zahlen haben keine visuelle Hover-Rückmeldung.");
contains("admin/admin.css",'grid-template-columns:minmax(0,1fr) 62px',"Cropper-Wertpillen besitzen keine feste, kollisionsfreie Wertspalte.");
contains("admin/admin.css","border-radius:999px","Cropper-Wertpillen sind nicht als stabile Pills gestaltet.");
contains("admin/admin.css","@container (max-width:230px)","Cropper besitzt keine containerbasierte Absicherung für schmale Karten.");
contains("admin/admin.css","grid-template-columns:repeat(2,minmax(0,1fr))","Cropper-Aktionsbuttons können in schmalen Karten überlaufen.");
contains("admin/admin.css","grid-template-columns:minmax(0,1fr);","Leistungs-Medienbereich nutzt weiterhin das alte Zwei-Spalten-Layout.");
contains("admin/admin.css",".service-page-media-grid .equipment-card","Leistungs-Unterseitenbilder nutzen nicht die volle Breite.");
contains("assets/admin-cropper.js","cms-crop-dirty-change","Crop-Dirty-Event fehlt.");
contains("admin/admin.js","beforeunload","Schutz vor Verlassen mit offenen Änderungen fehlt.");
contains("admin/admin.js",'target.matches("#projectSelect,#technikSelect")',"Datensatz-Auswahl darf nicht selbst als ungespeicherte Inhaltsänderung markiert werden.");
contains("admin/admin.js","cmsDraftMode?draftContentUrl(key):contentUrl(key)","Text-/Layout-Speicherung ist nicht draft-aware.");
contains("admin/admin.js","savePendingDraftFieldChanges","Vorschau speichert offene Textänderungen nicht als Entwurf.");
contains("admin/admin.js","cms-draft-tooltip","Entwurfszähler zeigt keine Hover-/Fokus-Details.");
contains("admin/admin.js","cms-draft-toolbar-header","Entwurf & Vorschau ist nicht als Header-Werkzeugleiste markiert.");
contains("admin/admin.js",'const draftToolbarPages=new Set([...draftCapablePages,"dashboard"])',"Dashboard ist nicht für die globale Entwurf-/Vorschau-Leiste freigeschaltet.");
contains("admin/admin.js",'const contentLinks=contentPages.map',"Inhaltsseiten sind nicht dauerhaft direkt im Menü sichtbar.");
check(!read("admin/admin.js").includes('createGroup("content","Inhalte"'),"Inhalte sind fälschlich weiterhin eingeklappt.");
contains("admin/admin.js",'createGroup("operations","Betrieb",["verbindung","anfragen","statistik","audit"])',"Betriebsmenü enthält Verbindung/Anfragen/Statistik/Audit nicht vollständig.");
contains("admin/admin.js",'ensureNavLink("dashboard",labels.dashboard)',"Übersicht fehlt in der kompakten Admin-Navigation.");
contains("admin/admin.js",'headerTitle.insertAdjacentElement("afterend",toolbar)',"Entwurf & Vorschau wird nicht direkt neben Website-Admin im Header platziert.");
check(!read("admin/admin.js").includes("main.prepend(toolbar)"),"Entwurf & Vorschau wird weiterhin im Seiteninhalt statt im Header eingefügt.");
contains("admin/admin.js","draftChangeSummary","Entwurfs-Hover vergleicht Live- und Entwurfswert nicht.");
contains("admin/admin.js","knownDraftRecords","Entwurfs-Hover speichert keine Draft-Detaildaten.");
contains("cloudflare/src/index.js",'"impressum", "audit"',"Impressum ist nicht als geschützte Admin-Seite freigeschaltet.");
contains("admin/admin.js",'contentPages=["startseite","leistungen","unternehmen","technik","projekte","kontakt","medien","impressum"]',"Impressum fehlt in der Admin-Navigation.");
contains("admin/admin.js",'contentPages=["startseite","leistungen","unternehmen","technik","projekte","kontakt","medien","impressum"]',"Medien fehlt als globaler Admin-Menüpunkt.");
contains("cloudflare/src/index.js",'"medien", "impressum", "audit"',"Medien ist nicht als geschützte Admin-Seite freigeschaltet.");
contains("admin/index.html",'href="./medien/"',"Dashboard verlinkt nicht auf den eigenständigen Medienbereich.");
contains("admin/admin.js",'api+"/admin/"+page+"/"',"Admin-Navigation verwendet nicht den eindeutigen Worker-Adminpfad.");
contains("admin/admin.js","loadImprintTexts","Impressum-Editor ist nicht an das CMS angebunden.");
contains("admin/admin.js","primeImprintDefaults","Impressum-Felder werden vor dem CMS-Laden nicht mit Initialwerten befüllt.");
contains("admin/admin.js","hasSavedImprint","Leere Impressums-Datensätze werden nicht auf Initialwerte zurückgeführt.");
contains("admin/admin.js",'imprintHeroImages=[{key:"impressum/hero"',"Impressum-Hero besitzt keinen lokalen Admin-Fallback.");
contains("admin/admin-data.js",'key:"impressum/hero"',"Impressum-Hero fehlt im Medienkatalog.");
contains("admin/impressum/index.html",'id="imprintHeroGrid"',"Impressum-Hero kann im Admin nicht bearbeitet werden.");
contains("admin/admin.js","imprintHeroGrid","Impressum-Hero wird im Admin nicht gerendert.");
contains("impressum/index.html",'data-cms-media="impressum/hero"',"Öffentliches Impressum ist nicht an das Hero-CMS-Bild gebunden.");
contains("admin/media-library.js","data.imprintHeroImages","Impressum-Hero fehlt in der Medienbibliothek.");
contains("admin/admin.js","clearAdminDirtyForElements","Gespeicherte Formularfelder können ihren Dirty-State nicht gezielt zurücksetzen.");
contains("admin/admin.js","saveVerifiedContactTextGroup","Kontakttexte nutzen keine verifizierte Speicherlogik.");
contains("admin/admin.js","CMS hat die Änderung","Kontakt-Speicherung besitzt keine Rücklesebestätigung.");
contains("admin/admin.js",'saveVerifiedContactTextGroup(\n    contactTextFields',"Kontakt-Editor ist nicht an den bestätigten Speicherweg angeschlossen.");
contains("admin/admin.js",'saveVerifiedContactTextGroup(\n    serviceContactTextFields',"Leistungs-Kontakteditor ist nicht an den bestätigten Speicherweg angeschlossen.");

contains("admin/admin.js",'clearAdminDirtyForElements(Object.values(imprintTextFields),"fields")',"Impressum bleibt nach erfolgreichem Speichern fälschlich als ungespeichert markiert.");
contains("admin/admin.js","const changed=Object.entries(imprintTextFields).filter","Impressum schreibt weiterhin unveränderte Felder als Entwürfe.");
contains("assets/gudelius-site.js",'if (typeof value === "string")',"Explizit leere CMS-Texte werden in der Vorschau nicht angewendet.");
contains("cloudflare/src/index.js","DELETE FROM content_drafts WHERE EXISTS","Drafts ohne Live-Differenz werden nicht bereinigt.");
contains("cloudflare/src/index.js","suppressedDraftKeys","Gelöschte Projekte/Technik können durch alte Unter-Entwürfe beim Publish wieder auftauchen.");
contains("cloudflare/src/index.js","unchanged:true","Worker erkennt identische Draft-/Live-Werte nicht.");
contains("impressum/index.html",'data-cms-text="impressum/provider-name"',"Öffentliches Impressum ist nicht CMS-fähig.");
contains("cloudflare/src/index.js","resolveAuditPublicationChange","Audit-Veröffentlichungen besitzen keinen Vorher-/Nachher-Abgleich.");
contains("admin/audit/index.html","readableAuditEntries","Audit-Oberfläche fasst technische Protokolleinträge nicht verständlich zusammen.");
contains("admin/audit/index.html",'id="auditHistoryPanel"',"Audit-Historie ist nicht einklappbar.");
contains("admin/audit/index.html",'id="contentHistoryPanel"',"CMS-Versionen sind nicht einklappbar.");
contains("admin/audit/index.html","audit-collapsible-summary","Audit-Einklappbereiche besitzen keine klickbare Kopfzeile.");
contains("admin/admin.js","visible:draftVisible","Neue Projekte werden im Entwurfsmodus nicht sichtbar für die Vorschau angelegt.");
contains("cloudflare/src/index.js","previewConfig=renderPreviewConfig","Preview-Konfiguration wird nicht inline eingebettet.");
contains("cloudflare/src/index.js","const existingBase=body.match","Preview erkennt vorhandene Base-Tags nicht.");
contains("cloudflare/src/index.js","new URL(existingBase[1],sourceUrl)","Preview löst vorhandene Base-Pfade nicht gegen die echte öffentliche Seiten-URL auf.");
contains("cloudflare/src/index.js","const previewHead=(existingBase?","Preview injiziert weiterhin immer einen konkurrierenden Base-Tag.");
contains("cloudflare/src/index.js","GUDELIUS_CMS_PREVIEW_CONTENT","Preview-Draft-Snapshot fehlt.");
contains("admin/admin.js","loadProtectedMediaIntoImage(img,item.key,item.fallback)","Projekt-Admin bestätigt Projektbild-Uploads nicht über den geschützten R2-GET.");
contains("admin/admin.js","setAdminImageSource","Geschützte Admin-Medien werden nicht auf tatsächliche Bild-Dekodierbarkeit geprüft.");
contains("admin/admin.js",'blob.type||""',"Geschützte Medien prüfen den R2-Content-Type nicht.");
contains("admin/admin.js","await showFallback()","Fehlerhafte R2-Bilder fallen nicht zuverlässig auf das lokale Hero-Bild zurück.");
contains("admin/admin.js","if(cmsAccessMode&&getApi())","Generische Admin-Medien werden bei Access nicht geschützt aus R2 geladen.");
contains("admin/admin.js",'setStatus(status,"Bild gespeichert und aus R2 bestätigt.",true)',"Startseiten-Kachelbilder werden nach Upload nicht aus R2 bestätigt.");
contains("admin/admin.js",'credentials:"include"',"Admin-Medienupload sendet keine Access-Credentials.");
contains("assets/cms-config.js","GUDELIUS_CMS_MEDIA_ENABLED = true","Öffentliche CMS-Medien sind im Site-Config weiterhin deaktiviert.");
contains("cloudflare/wrangler.jsonc",'"PUBLIC_MEDIA_ENABLED": "true"',"Öffentliche R2-Medienausgabe ist im Worker weiterhin deaktiviert.");
contains("cloudflare/src/index.js",'public, max-age=0, must-revalidate',"Öffentliche Medien dürfen nicht eine Stunde veraltet bleiben.");
contains("index.html",'data-cms-bg="leistungen/ingenieurvermessung"',"Leistungsbilder sind auf der Live-Startseite nicht an CMS-Medienkeys gebunden.");
contains("leistungen/ingenieurvermessung/index.html",'class="service-hero-media"',"Ingenieurvermessungs-Hero verwendet kein echtes Bild-Element.");
contains("leistungen/gis-bauvermessung/index.html",'data-cms-media="leistungsseiten/gis-bauvermessung/hero"',"GIS-Hero ist nicht direkt an den CMS-Medienkey gebunden.");
contains("leistungen/3d-laserscanning/index.html",'data-cms-media="leistungsseiten/3d-laserscanning/hero"',"3D-Hero ist nicht direkt an den CMS-Medienkey gebunden.");
contains("leistungen/drohnenvermessung/index.html",'data-cms-media="leistungsseiten/drohnenvermessung/hero"',"Drohnen-Hero ist nicht direkt an den CMS-Medienkey gebunden.");
contains("assets/service-pages.css",".service-hero-media{","Leistungs-Hero besitzt kein sichtbares Bild-Layer.");
contains("admin/startseite/index.html","Vier Leistungs-Kacheln der Startseite","Die vier Leistungs-Kacheln fehlen im Startseiten-Admin.");
contains("admin/startseite/index.html",'id="service1Grid"',"Ingenieurvermessungs-Kachel fehlt im Startseiten-Admin.");
contains("admin/startseite/index.html","startpage-hero-admin-grid","Startseiten-Hero nutzt nicht das vergrößerte Admin-Layout.");
contains("admin/startseite/index.html","#startPageGrid .equipment-card","Startseiten-Hero-Bildkarte nutzt nicht die volle Editorbreite.");
check(!read("admin/leistungen/index.html").includes("<strong>Startseiten-Kachel</strong>"),"Startseiten-Leistungskacheln sind weiterhin im Leistungen-Admin eingebettet.");
contains("admin/admin.js",'if(raw.startsWith("leistungen/"))return "startseite";',"Entwurfs-Sprünge für Startseiten-Leistungskacheln führen nicht zur Startseite.");
contains("admin/media-library.js",'withArea(data.serviceImages,"Startseite","./startseite/")',"Medienbibliothek verlinkt Startseiten-Leistungskacheln weiterhin zum Leistungen-Admin.");
contains("cloudflare/src/index.js",'url: new URL("/api/admin/media/" + encodePath(key), url).toString()', "Admin-Medienupload liefert weiterhin einen ungeschützten/öffentlichen Medienpfad zurück.");
contains("cloudflare/src/index.js",'url.pathname.startsWith("/api/admin/media/") && request.method === "GET"',"Geschützter GET-Endpunkt für Admin-Medien fehlt.");
contains("cloudflare/src/index.js","GUDELIUS_CMS_MEDIA_ENDPOINT = '/api/admin/media';","Preview verwendet nicht den geschützten Medien-Endpunkt.");
contains("assets/gudelius-site.js","const url=cmsMediaUrl(key);","Frontend verwendet den konfigurierten CMS-Medien-Endpunkt nicht für CMS-Bilder.");
contains("admin/admin.js","Bilddatei-Uploads bleiben direkte Medienänderungen","Entwurfsmodus-Hinweis für Bildlayouts fehlt.");
contains("admin/admin.js","admin-global-dirty","Globaler Dirty-Indikator fehlt.");
contains("admin/admin.js","admin-global-dirty-tooltip","Hover-/Fokus-Details für ungespeicherte Änderungen fehlen.");
contains("admin/admin.js","focusAdminChangeTargets","Ungespeichert-/Entwurfs-Hinweise können nicht zur Änderung springen.");
contains("admin/admin.js","admin-save-dock","Feste Speicherleiste fehlt auf bearbeitbaren CMS-Seiten.");
contains("admin/admin.js","saveAllAdminDirtyChanges","Feste Speicherleiste kann offene Änderungen nicht speichern.");
contains("admin/admin.js","saveAllPendingMediaCrops","Feste Speicherleiste berücksichtigt offene Bildausschnitte nicht.");
contains("admin/admin.css",".admin-save-dock{","Feste Speicherleiste besitzt kein sichtbares Layout.");
contains("admin/admin.js","adminDirtyElements","Ungespeichert-Hinweise merken sich nicht die tatsächlich geänderten Felder.");
contains("admin/admin.js","jumpToDraftKey","Entwurfs-Hinweise sind nicht als Sprungnavigation umgesetzt.");
contains("admin/admin.js","gudelius-admin-pending-draft-jump","Entwurfs-Sprung über Admin-Bereiche hinweg fehlt.");
contains("admin/admin.css",".admin-change-highlight","Geänderte Felder werden nach dem Sprung nicht rot hervorgehoben.");
contains("admin/admin.css",".admin-global-dirty::after","Hover-Brücke für Ungespeichert fehlt.");
contains("admin/admin.js",".cms-draft-count::after","Hover-Brücke für Entwürfe fehlt.");
contains("admin/admin.js",".cms-draft-tooltip:hover","Entwurfs-Popup bleibt beim direkten Hover nicht offen.");
contains("admin/admin.js","dirtyFieldLabel","Dirty-State merkt sich keine konkreten Feldnamen.");
contains("admin/admin.css",".admin-global-dirty:hover .admin-global-dirty-tooltip","Dirty-Tooltip wird beim Hover nicht eingeblendet.");

const media=read("admin/media-library.js");
for(const token of ['mode==="unused"','mode==="large"','mode==="external"',"value_size","Abmessungen","Dateigröße"]){
  check(media.includes(token)||media.includes(token.replace("value_size","contentType")), "Medienbibliothek-Funktion fehlt: "+token);
}
contains("cloudflare/src/index.js","image_width","R2-Bildabmessungen fehlen in Medienmetadaten.");

const inquiryWorker=read("cloudflare/src/index.js");
for(const token of ["priority","follow_up_at","antwort-ausstehend"])check(inquiryWorker.includes(token),"Anfragen-Backend-Feld fehlt: "+token);
const inquiryUi=read("assets/admin-inquiries.js");
for(const token of ["inquiryPriorityLabel","Wiedervorlage","unbeantwortet","exportCsv"])check(inquiryUi.includes(token),"Anfragen-UI-Funktion fehlt: "+token);
const schema=read("cloudflare/schema.sql");
for(const token of ["priority TEXT","follow_up_at TEXT","idx_contact_requests_follow_up_at"])check(schema.includes(token),"D1-Schema fehlt: "+token);

const adminCachePages=[
  "admin/index.html",
  "admin/verbindung/index.html",
  "admin/startseite/index.html",
  "admin/leistungen/index.html",
  "admin/unternehmen/index.html",
  "admin/technik/index.html",
  "admin/projekte/index.html",
  "admin/anfragen/index.html",
  "admin/statistik/index.html",
  "admin/kontakt/index.html",
  "admin/medien/index.html",
  "admin/impressum/index.html",
  "admin/audit/index.html"
];
for(const path of adminCachePages){
  const html=read(path);
  check(/admin\.css\?v=[0-9A-Za-z._-]+/.test(html),path+" lädt admin.css nicht versioniert.");
  check(/admin-data\.js\?v=[0-9A-Za-z._-]+/.test(html),path+" lädt admin-data.js nicht versioniert.");
  check(/admin\.js\?v=[0-9A-Za-z._-]+/.test(html),path+" lädt admin.js nicht versioniert.");
}
contains("cloudflare/src/index.js",'sourceUrl.searchParams.set("_fresh", Date.now().toString(36))',"Admin-/Asset-Proxy lädt GitHub-Quellen nicht cache-bustend frisch.");
contains("cloudflare/src/index.js",'.replace(/admin-data\\.js\\?v=',"Admin-Proxy versioniert admin-data.js nicht mit der Worker-Release.");
contains("cloudflare/src/index.js",'.replace(/admin-cropper\\.js\\?v=',"Admin-Proxy versioniert den Cropper nicht mit der Worker-Release.");

const mediaCatalogSource=read("admin/admin-data.js");
const adminMediaKeys=new Set([...mediaCatalogSource.matchAll(/\bkey:"([^"]+)"/g)].map(match=>match[1]));
check(adminMediaKeys.size===([...mediaCatalogSource.matchAll(/\bkey:"([^"]+)"/g)].map(match=>match[1])).length,"admin-data.js enthält doppelte Medien-Keys.");
const publicMediaPages=[
  "index.html",
  "leistungen/ingenieurvermessung/index.html",
  "leistungen/gis-bauvermessung/index.html",
  "leistungen/3d-laserscanning/index.html",
  "leistungen/drohnenvermessung/index.html",
  "projekte/index.html","technik/index.html","unternehmen/index.html","kontakt/index.html","impressum/index.html"
];
const publicMediaKeys=new Set();
for(const path of publicMediaPages){
  const html=read(path);
  for(const match of html.matchAll(/data-cms-(?:media|bg)="([^"]+)"/g))publicMediaKeys.add(match[1]);
}
for(const key of publicMediaKeys)check(adminMediaKeys.has(key),"Öffentlicher CMS-Bild-Key fehlt im Admin-Medienkatalog: "+key);

const publicSiteJs=read("assets/gudelius-site.js");
contains("assets/gudelius-site.js","cmsMediaRequestVersion","Öffentliche CMS-Bilder besitzen keinen Cache-Buster nach R2-Overwrite.");
contains("assets/gudelius-site.js","isFullBleedCmsImage","Vollflächen-Heros besitzen keine eigene Zoom-Untergrenze.");
contains("assets/gudelius-site.js","Math.max(100,value.zoom)","Öffentliche Hero-Bilder können unter 100 % verkleinert werden.");
contains("assets/admin-cropper.js",'zoomInput.min=isFullBleedHero?"100":"25"',"Hero-Cropper erlaubt weiterhin Zoom unter 100 %.");
contains("assets/gudelius-site.css","min-width:100%;min-height:100%;max-width:none","Directory-Hero-Bilder sind nicht gegen freie Ränder abgesichert.");
contains("assets/gudelius-site.js",'"v=" + cmsMediaRequestVersion',"CMS-Medien-URL enthält keinen Versionsparameter.");

const externalTechniqueImages=[...publicSiteJs.matchAll(/image:'(https?:\/\/[^']+)'/g)].map(match=>match[1]).filter(url=>!url.includes("gudeliusvermessung.de"));
check(externalTechniqueImages.length===0,"Technik enthält fremde Laufzeit-Bilder: "+externalTechniqueImages.join(", "));
// Die redaktionell festgelegten Geräte-Dummybilder verwenden das Gudelius-Logo.
const equipmentDefaults=publicSiteJs.split("const equipmentFallbackBySlug")[0].split("const equipmentData")[1]||"";
const deviceImages=[...equipmentDefaults.matchAll(/image:\s*'([^']+)'/g)].map(match=>match[1]);
check(deviceImages.length===13,"Technik muss weiterhin 13 Geräte-/Software-Fallbackbilder besitzen.");
check(deviceImages.every(image=>image==="assets/media/gudelius-logo.png"),
  "Geräte-Fallbackbilder müssen das abgestimmte Gudelius-Logo verwenden.");
check(existsSync(resolve(root,"assets/media/gudelius-logo.png")),
  "Logo-Dummybild fehlt im Repository.");
contains("assets/gudelius-site.js","mediaKey:base.mediaKey||('equipment/'+entry.slug)","Dynamische Technik überschreibt die neuen sicheren Medienkeys.");
contains("admin/admin.js",'key:fallback?.key||("equipment/"+entry.slug)',"Technik-Manifest überschreibt individuelle Medien-Keys.");
contains("admin/admin.js","Technikbild gespeichert und aus R2 bestätigt.","Technik-Upload bestätigt das gespeicherte R2-Bild nicht.");
contains("assets/gudelius-site.css","font-size:clamp(1.55rem,2.8vw,2.45rem)","Technik-Modalüberschrift ist nicht verkleinert.");
contains("assets/gudelius-site.css","font-size:clamp(1.45rem,2.4vw,2.2rem)","Projekt-Modalüberschrift ist nicht verkleinert.");
for(const path of [
  "leistungen/ingenieurvermessung/index.html",
  "leistungen/gis-bauvermessung/index.html",
  "leistungen/3d-laserscanning/index.html",
  "leistungen/drohnenvermessung/index.html"
]){
  contains(path,'<a href="../../index.html#start">Startseite</a>',path+" enthält Startseite nicht im Hauptmenü.");
}

const quality=read(".github/workflows/website-quality.yml");
for(const token of ["browser-check.mjs","cms-browser-integration.mjs","visual-regression.mjs","accessibility-check.mjs","environment-check.mjs"]){
  check(quality.includes(token),"Website-quality enthält Check nicht: "+token);
}
const baselines=existsSync(resolve(root,"quality/visual-baselines"))
  ? readdirSync(resolve(root,"quality/visual-baselines")).filter(name=>name.endsWith(".png"))
  : [];
check(baselines.length>=18,"Visuelle Baselines fehlen oder sind unvollständig (gefunden "+baselines.length+").");

const approvedSmartWerkLogo="https://www.smartwerk.art/wp-content/uploads/2026/09/SmartWerk-3D-Druck-Logo-transparent-300x64.png";
const publicHtml=["index.html","technik/index.html","projekte/index.html","unternehmen/index.html","kontakt/index.html"];
for(const path of publicHtml){
  const html=read(path);
  const externalImages=[...html.matchAll(/<img\b[^>]*\bsrc=["'](https?:\/\/[^"']+)["']/gi)].map(match=>match[1]);
  const unexpectedImages=externalImages.filter(url=>url!==approvedSmartWerkLogo);
  check(unexpectedImages.length===0,path+" enthält nicht genehmigte externe Laufzeit-Bildquelle(n): "+unexpectedImages.join(", "));
  check(html.includes('class="footer-credit-logo" src="'+approvedSmartWerkLogo+'"'),path+" nutzt kein freigegebenes SmartWerk-Logo im Footer.");
}

contains("admin/admin.js","companyHeroGrid","Unternehmens-Hero besitzt keinen eigenen Admin-Medieneditor.");
contains("admin/admin-data.js",'key:"unternehmen/hero"',"Unternehmens-Hero fehlt im Medienkatalog.");
contains("admin/unternehmen/index.html",'id="companyHeroGrid"',"Unternehmens-Hero kann im Admin nicht bearbeitet werden.");
contains("unternehmen/index.html",'data-cms-media="unternehmen/hero"',"Öffentliche Unternehmensseite ist nicht an das Hero-CMS-Bild gebunden.");
contains("assets/gudelius-site.css",".company-directory-hero::before","Unternehmens-Hero besitzt kein lesbares Overlay.");

contains("admin/admin-data.js",'key:"projekte/hero"',"Projekt-Hero fehlt im Medienkatalog.");
contains("admin/admin-data.js",'key:"technik/hero"',"Technik-Hero fehlt im Medienkatalog.");
contains("admin/admin-data.js",'key:"kontakt/hero"',"Kontakt-Hero fehlt im Medienkatalog.");
contains("admin/projekte/index.html",'id="projectHeroGrid"',"Projekt-Hero kann im Admin nicht bearbeitet werden.");
contains("admin/projekte/index.html",'id="equipmentTemplate"',"Projekt-Hero-Renderer benötigt das generische equipmentTemplate.");
contains("admin/technik/index.html",'id="techniqueHeroGrid"',"Technik-Hero kann im Admin nicht bearbeitet werden.");
contains("admin/kontakt/index.html",'id="contactHeroGrid"',"Kontakt-Hero kann im Admin nicht bearbeitet werden.");
contains("admin/kontakt/index.html","admin-cropper.js","Kontakt-Admin lädt den Bildausschnitt-Editor nicht.");
contains("projekte/index.html",'data-cms-media="projekte/hero"',"Projektseite ist nicht an das Hero-CMS-Bild gebunden.");
contains("technik/index.html",'data-cms-media="technik/hero"',"Technikseite ist nicht an das Hero-CMS-Bild gebunden.");
contains("kontakt/index.html",'data-cms-media="kontakt/hero"',"Kontaktseite ist nicht an das Hero-CMS-Bild gebunden.");
contains("admin/media-library.js","data.projectHeroImages","Projekt-Hero fehlt in der Medienbibliothek.");
contains("assets/gudelius-site.css",".directory-hero-with-media::before","Directory-Heros besitzen kein lesbares Overlay.");

contains("assets/gudelius-site.js",'widget.dataset.action="contact"',"Turnstile-Aktion contact fehlt.");
contains("assets/gudelius-site.js",'widget.dataset.appearance="interaction-only"',"Turnstile-Anzeigemodus fehlt.");
contains("assets/gudelius-site.js","!payload.turnstileToken.trim()","Kontaktversand ist nicht gegen fehlende Turnstile-Tokens abgesichert.");
contains("assets/gudelius-site.js","window.turnstile?.reset?.()","Turnstile-Token wird bei Fehlern nicht erneuert.");
contains("cloudflare/src/index.js","verifyTurnstileToken(request, env, payload.turnstileToken)","Cloudflare Siteverify wird beim Kontaktversand nicht serverseitig aufgerufen.");
contains("datenschutz/index.html","Spam-Schutz des Kontaktformulars (Cloudflare Turnstile)","Turnstile-Datenschutzhinweis fehlt.");

const env=JSON.parse(read("site.environments.json"));
check(env.active_environment==="staging","Vor Domain-Cutover muss staging aktiv sein.");
check(env.environments?.staging?.indexable===false,"Staging darf nicht indexierbar sein.");

contains("admin/medien/index.html",'data-admin-page="medien"',"Eigenständige Medien-Adminseite fehlt.");
contains("admin/medien/index.html","mediaLibraryGrid","Medien-Adminseite enthält keine Medienbibliothek.");

if(errors.length){
  console.error("CMS-Vertragscheck fehlgeschlagen:\n- "+errors.join("\n- "));
  process.exit(1);
}
console.log("CMS-Vertragscheck erfolgreich: Sicherheits-, CMS-, Medien-, Entwurfs- und Anfragenfunktionen vorhanden.");

