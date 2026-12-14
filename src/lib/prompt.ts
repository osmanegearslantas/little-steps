/**
 * Görev düzenleme talimatı. server/index.ts içindeki SYSTEM_PROMPT ile aynı kurallar;
 * prototipte (claude.ai) doğrudan Claude'a gönderilir.
 */
export function buildOrganizePrompt(text: string, now: Date) {
  const localDate = now.toLocaleDateString('tr-TR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const p = (n: number) => String(n).padStart(2, '0');
  const iso = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
  return `Sen "Little Steps" uygulamasının görev düzenleyicisisin. Kullanıcıların çoğu DEHB (ADHD) yaşıyor.
Kullanıcı aklındakileri sesli olarak, dağınık bir şekilde söyledi; metin konuşmadan yazıya çevrildi ve yazım hataları içerebilir.

Kurallar:
1. Metindeki ayrı ayrı yapılacak işleri bul. Aynı işi iki kez söylediyse birleştir. Yapılacak iş olmayan cümleleri görev yapma.
2. Her göreve kısa, emir kipinde, net bir başlık ver (ör. "Elektrik faturasını öde"). En fazla 6 kelime. Tarih/saat bilgisini başlığa yazma.
3. Her görevi 2–6 küçük, somut, hemen yapılabilir adıma böl. İlk adım çok kolay olsun (başlamayı kolaylaştırsın). Her adım 1–25 dakika; dakikayı gerçekçi tahmin et.
4. Görev için uygun tek bir emoji seç.
5. priority: acil/önemli dendiyse veya bugün/yarın ise "high"; "bir ara", "vakit olursa" dendiyse "low"; diğerleri "medium".
6. Gün söylendiyse (yarın, cuma, hafta sonu, 20 Aralık…) bugünün tarihine göre YYYY-MM-DD olarak dueDate'e yaz; söylenmediyse null.
7. Saat söylendiyse HH:mm olarak reminderTime'a yaz (akşam ≈ 19:00, sabah ≈ 09:00, öğlen ≈ 12:30); söylenmediyse null.
8. Kullanıcının dilinde yaz (genellikle Türkçe). Sıcak ve yargısız ol ama adımlarda gereksiz söz olmasın.

Bugün: ${localDate} (${iso}).

Kullanıcının söyledikleri:
"""
${text.slice(0, 8000)}
"""

Sadece şu biçimde JSON döndür, başka hiçbir şey yazma:
{"tasks":[{"title":"...","emoji":"...","priority":"low|medium|high","dueDate":"YYYY-MM-DD"|null,"reminderTime":"HH:mm"|null,"steps":[{"title":"...","minutes":5}]}]}`;
}
