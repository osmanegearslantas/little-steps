/**
 * Odak Mod'a başlamadan önce "Nasıl hissediyorsun?" sorusu ve her duyguya özel mektuplar.
 * Mektuplarda {task} görevin adıyla, {name} kullanıcının adıyla değişir.
 * Her duygunun 3 farklı mektubu var; art arda aynısı çıkmaz.
 */
export const MOODS = ['unmotivated', 'tired', 'stressed', 'anxious', 'overwhelmed', 'unsure', 'calm', 'ready', 'excited'] as const;
export type Mood = (typeof MOODS)[number];

export const MOOD_EMOJI: Record<Mood, string> = {
  unmotivated: '😮‍💨',
  tired: '😴',
  stressed: '😣',
  anxious: '😨',
  overwhelmed: '🤯',
  unsure: '🤔',
  calm: '😌',
  ready: '💪',
  excited: '🤩',
};

/** Mektup kâğıdı ve zarf rengi (duyguya göre) */
export const MOOD_TINT: Record<Mood, { paper: string; envelope: string; ink: string }> = {
  unmotivated: { paper: '#FFF8EC', envelope: '#F6C98B', ink: '#B5651D' },
  tired: { paper: '#F3F1FB', envelope: '#B9B1E6', ink: '#5B4FA8' },
  stressed: { paper: '#EEF7F2', envelope: '#9FD3B5', ink: '#2F7A52' },
  anxious: { paper: '#EEF4FB', envelope: '#A9C8EC', ink: '#2F5F98' },
  overwhelmed: { paper: '#F5F2EE', envelope: '#D2BFA8', ink: '#7A5B3A' },
  unsure: { paper: '#FBF3F8', envelope: '#E5B3D2', ink: '#9A3F78' },
  calm: { paper: '#EEF8F8', envelope: '#9ED6D3', ink: '#2C7F7A' },
  ready: { paper: '#FFF3EA', envelope: '#FFB27A', ink: '#C4501A' },
  excited: { paper: '#FFF7E0', envelope: '#FFD25E', ink: '#A87500' },
};

export type MoodDict = {
  question: string;
  hint: string;
  skip: string;
  greeting: string;
  signature: string;
  another: string;
  start: string;
  /** Duygu sorusu ve mektup ekranının başlığı */
  screenTitle: string;
  opening: string;
  labels: Record<Mood, string>;
  letters: Record<Mood, [string, string, string]>;
};

export const trMood: MoodDict = {
  question: 'Bu göreve başlamadan önce şu an nasıl hissediyorsun?',
  hint: 'Doğru ya da yanlış cevap yok. Sana göre bir mektubum var.',
  skip: 'Şimdilik geç',
  greeting: 'Sevgili {name},',
  signature: 'Seni en iyi tanıyan,\nkendin 💛',
  another: 'Başka bir mektup',
  start: 'Hazırım, başlayalım',
  screenTitle: 'Gelecekteki Ben',
  opening: 'Sana bir mektup var 💌',
  labels: {
    unmotivated: 'Çok isteksiz',
    tired: 'Yorgun',
    stressed: 'Stresli',
    anxious: 'Korkmuş',
    overwhelmed: 'Bunalmış',
    unsure: 'Kararsız',
    calm: 'Sakin',
    ready: 'Hazır',
    excited: 'Heyecanlı',
  },
  letters: {
    unmotivated: [
      'Biliyorum, şu an “{task}” için hiç hevesin yok. Bu tembellik değil; beynin sadece başlamayı olduğundan zor gösteriyor.\n\nAnlaşalım mı? Sadece ilk küçük adımı yap, gerisini sonra düşünürüz. Heves çoğu zaman başladıktan sonra gelir, önce değil.',
      'İsteksiz olman çok normal, seni zorlamayacağım.\n\nSadece 2 dakika dene: “{task}” için tek bir şeyi aç, tek bir şeye bak. 2 dakika sonra bırakmak istersen bırakabilirsin. Ama büyük ihtimalle devam edeceksin, çünkü sen hep böyle yaparsın.',
      'Bugün motivasyon yok, tamam. Motivasyona ihtiyacımız da yok; küçük bir adım yeter.\n\n“{task}” bitince kendini ne kadar hafif hissedeceğini hatırla. O hafifliği gelecekteki kendine hediye et. Sadece ilk adım, söz.',
    ],
    tired: [
      'Yorgunsun ve bunu görüyorum. Bugün mükemmel olmak zorunda değilsin.\n\n“{task}” için en kolay adımı seç ve yavaşça yap. Yavaş ilerlemek de ilerlemektir. Bittiğinde güzel bir molayı hak edeceksin.',
      'Enerjin az olabilir ama sıfır değil, bu kadarı yeter.\n\nBir bardak su iç, omuzlarını gevşet, sonra “{task}” için sadece bir adım at. Kendine nazik ol; yorgunken bile denemen çok değerli.',
      'Bugün düşük vitesteyiz ve bu hiç sorun değil.\n\n“{task}” işini kısa parçalarla yapalım, her parçadan sonra derin bir nefes. Ben buradayım ve seninle gurur duyuyorum.',
    ],
    stressed: [
      'Önce bir nefes al: dört saniye içine çek, dört saniye tut, dört saniyede ver.\n\n“{task}” göründüğü kadar büyük değil. Hepsini şimdi yapmak zorunda değilsin, sadece sıradaki küçük adımı. Bir seferde tek bir şey. Bunu yapabilirsin.',
      'Stres, bunun senin için önemli olduğunu gösteriyor; bu kötü bir şey değil.\n\nŞimdi sadece bu ana odaklan. “{task}” için tek bir adım, sonra bir tane daha. Gerisini zamanlayıcıya bırak.',
      'Kafandaki her şeyi şimdilik bir kenara koy, onlar bekleyebilir.\n\nŞu an tek işin “{task}” ve onun da sadece ilk adımı. Omuzlarını indir, çeneni gevşet. Acele etmeden, sakin sakin bitireceğiz.',
    ],
    anxious: [
      'Korkman, bunun senin için önemli olduğunu gösteriyor. Cesaret korkusuz olmak değil, korkarken de denemektir.\n\n“{task}” için ilk adım küçük ve güvenli. Hata yapmak serbest. Ben her zaman senin tarafındayım.',
      'Endişelenen yanına teşekkür et; seni korumaya çalışıyor. Ama bu sefer direksiyonda sen varsın.\n\n“{task}” kötü gitse bile dünyanın sonu değil. Büyük ihtimalle düşündüğünden çok daha iyi gidecek. Sadece başla.',
      'Daha önce de korktuğun şeyler oldu ve hepsini atlattın. Bu da onlardan biri.\n\n“{task}” için mükemmel olmak zorunda değilsin, denemen yeterli. Küçük bir adım at, sonra nasıl hissettiğine bak.',
    ],
    overwhelmed: [
      'Her şey aynı anda üstüne geliyor gibi, biliyorum. Ama şu an sadece tek bir şeye bakıyoruz: “{task}”.\n\nO da küçük adımlara bölündü. Listenin geri kalanı şimdilik yok. Sadece ilk adım, gerisi sonra.',
      'Dur ve bir nefes al. Her şeyi bugün çözmek zorunda değilsin.\n\nKocaman dağa değil, önündeki tek taşa bak. “{task}” için ilk taş çok küçük. Onu kaldır, sonra bir sonrakine bakarız.',
      'Bunalmak, çok şeyi önemsediğini gösterir. Ama hepsini aynı anda taşıman gerekmiyor.\n\nŞimdilik sadece “{task}”. Zamanlayıcı başlasın, sen de yalnızca bir adım at. Gerisini sonra birlikte düşünürüz.',
    ],
    unsure: [
      'Nereden başlayacağını bilmemek çok normal. Bu yüzden işi senin için küçük adımlara böldük.\n\n“{task}” listesindeki ilk adıma bak ve sadece onu yap. Düşünmek yerine yapmak, kararsızlığı en hızlı bitiren şeydir.',
      'Mükemmel başlangıcı bekleme; o hiç gelmeyebilir. Herhangi bir başlangıç, hiç başlamamaktan iyidir.\n\n“{task}” için en kolay görünen adımı seç. Yanlış seçim yok. Hareket ettikçe yol netleşecek.',
      'Kafan karışık olabilir, sorun değil. Netlik çoğu zaman başladıktan sonra gelir.\n\n“{task}” için ilk adımı yap ve kendine sor: “Sırada ne var?” Cevap oradan çıkacak. Sana güveniyorum.',
    ],
    calm: [
      'Sakin olman harika bir başlangıç. Bu huzurlu enerjiyi kullanalım.\n\n“{task}” için acele etmeden, adım adım ilerle. Bitirdiğinde bu sakinliğin üstüne bir de gurur ekleyeceksin.',
      'Bugün içinde güzel bir denge var, ona iyi bak.\n\n“{task}” işine kendi temponla gir. Telefonu bir kenara koy, sadece bu işle baş başa kal. Bu haldeyken çok güzel işler çıkarırsın.',
      'Sakin bir zihin en güçlü aracın ve şimdi tam zamanı.\n\n“{task}” bittiğinde kendine küçük bir ödül vermeyi unutma. Bugün kendinle ilgilendiğin için teşekkürler.',
    ],
    ready: [
      'İşte bu! Hazır hissediyorsan bu enerjiyi bekletmeyelim.\n\n“{task}” için zamanlayıcıyı başlat ve kendini akışa bırak. Bittiğinde ne kadar iyi hissedeceğini şimdiden hayal et.',
      'Hazır olman işin yarısı demek; geriye sadece yapmak kaldı.\n\n“{task}” senin için fazla değil. Odaklan, adım adım ilerle ve kendinle gurur duy. Hadi gidelim!',
      'Bu hissi hatırla: hazır ve güçlü. Bir dahaki zor günde bu anı düşün.\n\nŞimdi “{task}” zamanı. Dikkatini dağıtan her şeyi kapat ve parla. Başaracağını biliyorum.',
    ],
    excited: [
      'Bu heyecan harika! Onu “{task}” için yakıta çevirelim.\n\nKüçük bir ipucu: heyecanla her şeye birden atlamak isteyebilirsin. Sadece sıradaki adıma odaklan ki enerjin sonuna kadar yetsin.',
      'Heyecanlı olman çok güzel, bu enerji bulaşıcı!\n\n“{task}” için zamanlayıcıyı başlat ve bu güzel hisle ilerle. Bitirdiğinde kutlamayı da unutma, bunu hak ediyorsun.',
      'İçindeki bu kıvılcımı sev; bugün harika şeyler yapabilirsin.\n\n“{task}” ile başla, adım adım ilerle. Arada mola vermeyi de unutma ki heyecanın bitmesin. Hadi göster kendini!',
    ],
  },
};
