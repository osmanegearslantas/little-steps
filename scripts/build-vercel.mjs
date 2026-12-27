// Vercel fonksiyonunu tek dosya olarak üretir: api/organize.mjs
// (server/ klasörü "type": "module" olduğu için Vercel onu doğrudan çalıştıramıyor; paket her şeyi içine alır.)
// Sunucu kodu (server/*.ts) değişince çalıştır: npm run build:vercel
import { build } from 'esbuild';

await build({
  entryPoints: ['server/vercel.ts'],
  outfile: 'api/organize.mjs',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  legalComments: 'none',
  minify: true,
  banner: {
    js: "// OTOMATİK ÜRETİLDİ: elle değiştirme. Kaynak: server/vercel.ts → npm run build:vercel\nimport { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);",
  },
});
console.log('api/organize.mjs hazır');
