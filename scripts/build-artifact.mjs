// Expo web çıktısını claude.ai'de tıklanabilir prototip olarak yayınlanacak hale getirir.
// Kullanım: node scripts/build-artifact.mjs <expo-export-klasörü> <çıktı-klasörü>
import fs from 'node:fs';
import path from 'node:path';

const [src, out] = process.argv.slice(2);
const jsDir = path.join(src, '_expo/static/js/web');
const entry = fs.readdirSync(jsDir).find((f) => f.startsWith('entry-') && f.endsWith('.js'));
if (!entry) throw new Error('entry bundle bulunamadı');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(path.join(jsDir, entry), path.join(out, 'app.js'));

const html = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Little Steps ADHD</title>
<meta name="claude:search" content="Little Steps ADHD, DEHB (ADHD) yaşayanlar için sesle çalışan bir planlama uygulamasının tıklanabilir prototipi. Kullanıcı aklındakileri sesli söyler, yapay zeka görevlere ayırıp küçük adımlara böler, kullanıcı planı düzenleyip kaydeder ve adımları tamamladıkça tavşan maskot havuç kazanır. Krem ve havuç turuncusu renklerde, telefon ekranı görünümünde bir yapılacaklar ve ajanda uygulaması.">
<style>
  :root { color-scheme: light; }
  html, body { height: 100%; margin: 0; }
  body { overflow: hidden; background: #FDEFDF; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  #root { display: flex; flex: 1; height: 100%; max-width: 480px; margin: 0 auto; background: #FFF8EF; position: relative; overflow: hidden; }
  @media (min-width: 700px) and (min-height: 700px) {
    body { display: flex; align-items: center; justify-content: center; }
    #root { width: 400px; height: min(860px, calc(100vh - 40px)); flex: none; border-radius: 40px; border: 10px solid #2B2320; box-shadow: 0 30px 80px rgba(138, 90, 60, .35); }
  }
  #boot { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; color: #7A6A62; font-size: 15px; }
  #boot b { color: #3B2E2A; font-size: 28px; }
</style>
</head>
<body>
<div id="root"><div id="boot"><b>Little Steps ADHD</b><span>Yükleniyor…</span></div></div>
<script>
{
  const src = new URL('app.js', location.href).href;
  // Expo Router adres yolunu rota olarak okur: açılışta kök rotadan başlasın.
  try { if (location.pathname !== '/') history.replaceState(null, '', '/' + location.hash); } catch (e) {}
  const s = document.createElement('script');
  s.src = src;
  s.defer = true;
  s.onerror = () => { document.querySelector('#boot span').textContent = 'Uygulama yüklenemedi, sayfayı yenile.'; };
  document.body.appendChild(s);
}
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('artifact hazır:', out, '(app.js ←', entry + ')');
