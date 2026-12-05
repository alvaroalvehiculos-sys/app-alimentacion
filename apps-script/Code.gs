/**
 * Proteína & Barriga Plana — versión para Google Apps Script.
 *
 * Archivos del proyecto: este (Code.gs) y uno HTML llamado «Index».
 * Publicar: Implementar → Nueva implementación → Aplicación web
 *           · Ejecutar como: Yo   · Quién tiene acceso: Solo yo
 *
 * Tus datos se guardan en un archivo JSON de tu Google Drive, así que los ves igual
 * desde el móvil y desde el ordenador.
 */
var ARCHIVO_DATOS = 'proteina-barriga-plana-datos.json';

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Proteína')
    .setFaviconUrl('https://alvaroalvehiculos-sys.github.io/app-alimentacion/icono-512-v3.png')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .addMetaTag('apple-mobile-web-app-capable', 'yes')
    .addMetaTag('mobile-web-app-capable', 'yes');
}

function archivoDatos_() {
  var id = PropertiesService.getUserProperties().getProperty('archivoDatos');
  if (id) {
    try {
      var f = DriveApp.getFileById(id);
      if (!f.isTrashed()) return f;
    } catch (e) {}
  }
  var it = DriveApp.getFilesByName(ARCHIVO_DATOS);
  while (it.hasNext()) {
    var g = it.next();
    if (!g.isTrashed()) {
      PropertiesService.getUserProperties().setProperty('archivoDatos', g.getId());
      return g;
    }
  }
  return null;
}

/** Devuelve la copia guardada en Drive (texto JSON) o '' si aún no hay ninguna. */
function cargarDatos() {
  var f = archivoDatos_();
  return f ? f.getBlob().getDataAsString('UTF-8') : '';
}

/** Guarda en Drive la copia que envía la app. */
function guardarDatos(json) {
  if (typeof json !== 'string' || json.indexOf('"proteina-barriga-plana"') === -1) throw new Error('Datos no válidos');
  var cerrojo = LockService.getUserLock();
  cerrojo.waitLock(10000);
  try {
    var f = archivoDatos_();
    if (f) f.setContent(json);
    else {
      f = DriveApp.createFile(ARCHIVO_DATOS, json, 'application/json');
      PropertiesService.getUserProperties().setProperty('archivoDatos', f.getId());
    }
  } finally {
    cerrojo.releaseLock();
  }
  return true;
}
