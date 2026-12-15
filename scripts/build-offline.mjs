// Kurulumsuz sürüm: tek bir HTML dosyası, çift tıklayınca (file://) açılır.
// Yanındaki isteğe bağlı anahtar.js dosyası (window.LITTLE_STEPS_AI_KEY) yapay zeka anahtarını verir.
// Kullanım: node scripts/build-artifact.mjs dist-web dist-artifact && node scripts/build-offline.mjs dist-artifact <çıktı.html>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [src, out] = process.argv.slice(2);
const here = path.dirname(fileURLToPath(import.meta.url));
let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
let js = fs.readFileSync(path.join(src, 'app.js'), 'utf8');
const shim = fs.readFileSync(path.join(here, 'offline-shim.js'), 'utf8');

// file:// adreslerinde gezinme yapılamaz: uygulama sahte (bellekteki) adresi kullansın
js = js.split('window.location').join('window.__LSLOC');
const start = html.indexOf('<script>');
const end = html.indexOf('</script>', start) + '</script>'.length;
if (start < 0) throw new Error('script bulunamadı');
html = html.slice(0, start) + `<script>window.addEventListener('error',function(e){if(e.filename&&/anahtar\.js/i.test(e.filename))window.__LS_KEYFILE=String(e.message||'hata').slice(0,160)},true)</script>\n<script src="anahtar.js" onload="window.__LS_KEYFILE=window.__LS_KEYFILE||'loaded'" onerror="window.__LS_KEYFILE='missing'"></script>\n<script>${shim}</script>\n<script>${js.replace(/<\/script/gi, '<\\/script')}</script>` + html.slice(end);
html = html.replace(/<meta name="claude:search"[^>]*>\n?/, '');
fs.writeFileSync(out, html);
console.log('kurulumsuz sürüm hazır:', out, (fs.statSync(out).size / 1e6).toFixed(1) + ' MB');
