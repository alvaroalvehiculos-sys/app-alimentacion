// Deja en apps-script/ los dos archivos que se pegan en Apps Script: Code.gs e Index.html,
// y un proyecto.json para crear el proyecto directamente en Drive.
import { readFileSync, writeFileSync } from 'node:fs'
const html = readFileSync('dist-gas/index.html', 'utf8')
  .replace(/\s*<link rel="(icon|apple-touch-icon)"[^>]*>/g, '')
writeFileSync('apps-script/Index.html', html)
const proyecto = {
  files: [
    { name: 'appsscript', type: 'json', source: JSON.stringify({ timeZone: 'Europe/Madrid', exceptionLogging: 'STACKDRIVER', runtimeVersion: 'V8', webapp: { executeAs: 'USER_DEPLOYING', access: 'MYSELF' } }, null, 2) },
    { name: 'Code', type: 'server_js', source: readFileSync('apps-script/Code.gs', 'utf8') },
    { name: 'Index', type: 'html', source: html },
  ],
}
writeFileSync('apps-script/proyecto.json', JSON.stringify(proyecto))
console.log(`Index.html: ${(html.length / 1024).toFixed(0)} KB`)
