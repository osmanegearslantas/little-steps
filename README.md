# 🐰 Little Steps ADHD

DEHB (ADHD) yaşayan kişiler için sesle çalışan bir planlama uygulaması. Aklındakileri söylersin, yapay zeka görevlere ayırıp her birini küçük adımlara böler. Görev bitirdikçe maskotun Pofuduk havuç toplar.

## Akış 1 – Hazır ekranlar

| # | Ekran | Dosya |
|---|-------|-------|
| 1 | **Karşılama**: tanıtım ve isim sorma | `src/screens/WelcomeScreen.tsx` |
| 2 | **Ana ekran**: maskot kartı, havuç ilerlemesi, görevler, mikrofon butonu | `src/screens/HomeScreen.tsx` |
| 3 | **Sesli kayıt**: canlı yazıya çevirme, duraklat, yazarak ekle, bitti | `src/screens/VoiceScreen.tsx` |
| 4 | **Plan önizleme**: yapay zekanın düzenlediği görevler, düzenle/sil/ekle, kaydet | `src/screens/ReviewScreen.tsx` |

Ekran görüntüleri: `docs/screens/`

## Mimari

```
Telefon ──(cihazın ses tanıması: tr-TR)──► metin
        ──POST /organize──► server/ (Node) ──► Claude API ──► JSON görevler + adımlar
```

- **Ses → metin:** `expo-speech-recognition` (iOS'ta Apple Speech, Android'de Google, web'de Web Speech API). Ücretsiz, canlı yazı. Kod: `src/lib/useSpeech.ts`.
- **Yapay zeka:** `server/index.ts`. Claude'dan sabit bir JSON şemasıyla (structured outputs) görev listesi ister. API anahtarı **yalnızca sunucuda** durur.
- **Yedek düzenleyici:** Sunucu yoksa ya da ulaşılamazsa `src/lib/localOrganizer.ts` basit kurallarla çalışır ve uygulama yine çalışır. Bu durumda önizleme ekranında "Çevrimdışı düzenleme" etiketi görünür.
- **Veri:** AsyncStorage (cihazda). Durum yönetimi: `src/store.tsx`.
- **Navigasyon:** Expo Router (`src/app/`).

## Çalıştırma

```bash
npm install
npx expo start
```

> ⚠️ Ses tanıma native kod içerdiği için **Expo Go'da çalışmaz**. Expo Go'da uygulama açılır ama "yazarak ekle" moduna düşer. Sesle denemek için bir kerelik bir development build gerekir:
>
> ```bash
> npx expo run:ios       # Mac + Xcode
> npx expo run:android   # Android Studio / USB ile bağlı telefon
> # ya da bulutta: npx eas-cli@latest build --profile development
> ```
>
> Web'de (Chrome) ses tanıma doğrudan çalışır: `npx expo start --web`

### Yapay zeka sunucusu

```bash
cd server
npm install
ANTHROPIC_API_KEY=sk-ant-... npm start     # http://localhost:8787
```

Sonra kök dizinde bir `.env` dosyası oluştur: `EXPO_PUBLIC_API_URL=http://<bilgisayarının-IP'si>:8787`

## Netlify'da yayınlama (iPhone'da yapay zeka ile)

Netlify Drop (zip sürükle-bırak) sadece sayfaları yükler; yapay zeka fonksiyonu çalışmaz.
Yapay zekanın çalışması için siteyi GitHub üzerinden bağla:

1. Kodu bir GitHub deposuna yükle.
2. app.netlify.com → **Add new site → Import an existing project** → GitHub → depoyu seç.
   Ayarları `netlify.toml` dosyası verir, bir şey değiştirme.
3. **Site configuration → Environment variables → Add a variable**:
   `ANTHROPIC_API_KEY` = console.anthropic.com'dan aldığın anahtar. (Anahtarı asla koda veya sohbete yazma.)
4. **Deploys → Trigger deploy**. Bitince `https://…netlify.app` adresini iPhone'da Safari'de aç.

Akış: mikrofon → konuş/yaz → **Adımlara ayır** → uygulama `/api/organize` adresine sorar
(`netlify/functions/organize.mts`) → Claude görevleri ve "nasıl yapılır" adımlarını döndürür → aynı ekranda gösterilir.
Telefon uygulaması (EAS) için `.env` içine `EXPO_PUBLIC_API_URL=https://SİTEN.netlify.app/api` yaz.

## Oyunlaştırma kuralları (şimdilik)

- Bir görevin tüm adımları bitince **+1 havuç** kazanılır.
- **20 havuç = yeni seviye** (yeni hayvan ve yiyecek, maskot koleksiyonu sonraki akışta gelecek).

## Telefon bildirimleri

### 1) Web uygulaması (ücretsiz, hemen)
1. iPhone'da Safari ile siteyi aç → **Paylaş** → **Ana Ekrana Ekle**.
2. Ana ekrandaki tavşan simgesinden aç → **Profil → Telefon bildirimleri → Bildirimleri aç**.
3. **Deneme bildirimi gönder**'e bas; yaklaşık 1 dakika içinde bildirim gelir.

Netlify her dakika `push-cron` fonksiyonunu çalıştırır ve zamanı gelen hatırlatmaları yollar (iOS 16.4+).

### 2) Gerçek iPhone uygulaması (Apple Developer hesabı gerekir)
```bash
npx eas-cli@latest login
npx eas-cli@latest build -p ios --profile production
npx eas-cli@latest submit -p ios --latest
```
Sonra uygulama TestFlight'tan iPhone'a kurulur. Hatırlatmalar telefonun kendi bildirimleriyle gelir (sunucu gerekmez).
