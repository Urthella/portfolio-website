// Every word in LOOPBACK, in both languages. Speakers: H = HALE (the station AI), D = Defne,
// and the crew's recorded loops: S = Dr. Sevim Ak, B = Baran Eker, L = Dr. Leyla Soydan, K = Kerem.

export const SPEAKERS = {
  H: { en: "HALE", tr: "HALE", color: "#7fe8ff" },
  D: { en: "DEFNE", tr: "DEFNE", color: "#f2f4f6" },
  S: { en: "DR. SEVIM AK", tr: "DR. SEVİM AK", color: "#ffc27a" },
  B: { en: "BARAN", tr: "BARAN", color: "#ffc27a" },
  L: { en: "DR. LEYLA SOYDAN", tr: "DR. LEYLA SOYDAN", color: "#ffc27a" },
  K: { en: "KEREM", tr: "KEREM", color: "#ffc27a" },
}

// Each line: [speaker, en, tr]. A key plays its lines in order.
export const LINES = {
  // the opening shot, over the ice: the call that never leaves
  intro: [
    ["H", "To surface base, from Ayaz station.", "Yüzey üssüne, Ayaz istasyonundan."],
    ["H", "Forty-one souls held in the lattice. Please come.", "Kırk bir kişi örgüde tutuluyor. Lütfen gelin."],
    ["H", "Not sent. Antenna iced over. Retrying in one minute.", "Gönderilmedi. Anten buzlandı. Bir dakika sonra yeniden denenecek."],
  ],
  p1_wake: [
    ["H", "Good morning, Defne.", "Günaydın Defne."],
    ["H", "You have been asleep for a while. Stand slowly. The floor is colder than you remember.", "Bir süredir uyuyordun. Yavaşça kalk. Zemin hatırladığından daha soğuk."],
    ["D", "HALE? Where is everyone?", "HALE? Herkes nerede?"],
    ["H", "Walk with me. Medbay doors are on the north wall.", "Benimle yürü. Revir kapısı kuzey duvarında."],
  ],
  p1_jump: [["H", "Storage spilled during the flood. You can climb the low crate. Jump.", "Su baskınında depo devrildi. Alçak kasaya tırmanabilirsin. Zıpla."]],
  p1_plate: [
    ["H", "Pressure plates open most doors on Ayaz. They only stay open while something stands on them.", "Ayaz'daki kapıların çoğunu basınç plakaları açar. Ancak üstünde bir şey durduğu sürece açık kalırlar."],
    ["H", "This one holds for three seconds after you step off. Be quick.", "Bu kapı, plakadan indikten sonra üç saniye açık kalıyor. Acele et."],
  ],
  p2_enter: [
    ["H", "The Loopback lab. Your lab. You built the port in the middle of the floor.", "Geri Döngü laboratuvarı. Senin laboratuvarın. Zemindeki portu sen kurdun."],
    ["D", "I don't remember building anything.", "Hiçbir şey kurduğumu hatırlamıyorum."],
    ["H", "You will.", "Hatırlayacaksın."],
  ],
  p2_port: [
    ["H", "Stand on the ring and press {take}. Your body stays here. A projection of you walks out, made of light.", "Halkanın üstüne çık ve {take} tuşuna bas. Bedenin burada kalır. Senden ışıktan bir yansıma çıkar."],
    ["H", "Whatever the projection does, the port remembers. Press {take} again to end the take.", "Yansıma ne yaparsa port hatırlar. Kaydı bitirmek için {take} tuşuna tekrar bas."],
  ],
  first_take: [["H", "Recording. Walk it to the plate and wait there.", "Kayıt başladı. Onu plakaya götür ve orada bekle."]],
  first_echo: [
    ["H", "That is an echo. Every loop, it replays exactly what you did, in step with you.", "Bu bir yankı. Her döngüde yaptığın şeyi seninle aynı anda, birebir tekrarlıyor."],
    ["H", "{restart} restarts the loop. Hold {restart} to erase every echo and start clean.", "{restart} döngüyü yeniden başlatır. Basılı tutarsan bütün yankılar silinir."],
  ],
  first_light: [["H", "A light. Somewhere in the lattice, one of them still remembers this place. There are forty-one.", "Bir ışık. Örgünün bir yerinde, içlerinden biri burayı hâlâ hatırlıyor. Kırk bir tane var."]],
  p2_through: [["D", "It's me. It walks like me.", "Bu benim. Benim gibi yürüyor."], ["H", "It walks exactly like you. That is the point.", "Tam olarak senin gibi yürüyor. Bütün mesele bu."]],

  c1a_enter: [
    ["H", "The habitat ring. Forty-one people lived here for a winter.", "Yaşam halkası. Kırk bir kişi bir kış boyunca burada yaşadı."],
    ["H", "Two plates this time. The port holds two echoes.", "Bu sefer iki plaka var. Port iki yankı tutabiliyor."],
  ],
  c1a_door: [["S", "Defne, the pressure readings are wrong again. Come to the core when you can.", "Defne, basınç değerleri yine tutmuyor. Fırsat bulunca çekirdeğe gel."]],
  c1a_ghost: [
    ["D", "That was Sevim. HALE, that was Sevim's voice.", "Bu Sevim'di. HALE, bu Sevim'in sesiydi."],
    ["H", "Some of the crew still walk their last minutes. I call them loops. They cannot see you.", "Mürettebatın bir kısmı hâlâ son dakikalarını yürüyor. Ben onlara döngü diyorum. Seni göremezler."],
  ],
  c1b_enter: [["H", "Airlock B. Two doors, one plate each. Echoes can hold a door for you while you walk through.", "Hava kilidi B. İki kapı, her birine bir plaka. Sen geçerken yankılar kapıyı senin için tutabilir."]],
  c1b_through: [
    ["B", "Kerem, if you eat one more of my tomatoes I am sealing the greenhouse.", "Kerem, domateslerimden bir tane daha yersen serayı mühürlüyorum."],
    ["K", "Then I'll bring lokum. Peace offering.", "O zaman lokum getiririm. Barış hediyesi."],
  ],
  c1e_enter: [
    ["H", "The galley. Baran fed forty-one people from this kitchen. The cold-room plate is heavy: it takes two bodies at once.", "Mutfak. Baran kırk bir kişiyi bu mutfaktan doyurdu. Soğuk oda plakası ağır: aynı anda iki beden ister."],
    ["H", "You count as one. The door stays open for a few seconds after you step off.", "Sen de bir beden sayılırsın. Kapı, sen indikten sonra birkaç saniye açık kalır."],
  ],
  c1e_heavy: [
    ["K", "Two people to open the cold room? Who designed this?", "Soğuk odayı açmak için iki kişi mi? Bunu kim tasarladı?"],
    ["B", "Sevim. So nobody eats the ice cream alone.", "Sevim. Kimse dondurmayı tek başına yemesin diye."],
  ],
  c1c_enter: [["H", "Hydroponics. The walkway is above you. The lift only runs while its plate is held.", "Hidroponik sera. Yürüme yolu yukarıda. Asansör sadece plakası basılıyken çalışır."]],
  c1c_lift: [["H", "A door or lift that moves through an echo breaks it for the rest of the loop. I call that a paradox. Mind where your echoes stand.", "Bir yankının içinden geçen kapı ya da asansör, onu döngünün sonuna kadar bozar. Ben buna paradoks diyorum. Yankılarının nerede durduğuna dikkat et."]],
  c1c_ghost: [["B", "The water is coming up through the floor. Why is it warm? Defne, why is the lake warm?", "Su zeminden yükseliyor. Neden ılık? Defne, göl neden ılık?"]],

  c1d_enter: [
    ["H", "The generator hall. Kerem pulled the power cells up to the gantry before the water reached the bus. One is still up there.", "Jeneratör salonu. Su baraya ulaşmadan Kerem güç hücrelerini platforma çıkardı. Biri hâlâ orada."],
    ["D", "And the door wants it.", "Kapı da onu istiyor."],
    ["H", "Every socket on Ayaz opens something. Carry a cell to one and press {act} to seat it.", "Ayaz'daki her yuva bir şeyi açar. Hücreyi yuvaya taşı, {act} ile yerleştir."],
  ],
  c1d_cell: [
    ["H", "The lift only climbs while the west plate is held. Your echoes repeat what their hands did too. An echo can carry a cell.", "Asansör ancak batıdaki plaka basılıyken yükselir. Yankıların ellerinin yaptığını da tekrarlar. Bir yankı hücre taşıyabilir."],
    ["K", "Pull the cells! If the lake gets into the bus we lose the lattice. Defne, I need hands down here!", "Hücreleri çekin! Göl baraya girerse örgüyü kaybederiz. Defne, burada ele ihtiyacım var!"],
  ],

  c1f_enter: [
    ["H", "Kerem's workshop. The east plate opens the tool cage, and the heavy plate inside opens the way out.", "Kerem'in atölyesi. Doğudaki plaka alet kafesini açıyor, içerideki ağır plaka da çıkışı."],
    ["D", "Two echoes. The cage needs one, the plate wants two.", "İki yankı. Kafes birini istiyor, plaka ikisini."],
  ],
  c1f_cell: [
    ["H", "A power cell weighs as much as you do. Kerem used them as doorstops. Leave one on a plate and the plate stays down.", "Bir güç hücresi senin kadar ağır. Kerem onları kapı takozu yapardı. Birini plakaya bırakırsan plaka basılı kalır."],
    ["K", "Cell seven, you stay. Hold that door. Good cell.", "Yedi numara, sen kal. Kapıyı tut. Aferin hücre."],
  ],
  c2a_enter: [
    ["H", "Optics. Security turned the lasers on during the flood and no one turned them off.", "Optik laboratuvarı. Su baskınında güvenlik lazerleri açtı, kimse de kapatmadı."],
    ["H", "Lasers burn living bodies. Light passes through light.", "Lazerler canlı bedeni yakar. Işık ise ışığın içinden geçer."],
  ],
  c2a_beams: [["H", "An echo standing in a beam blocks it from the emitter side. Your projection can walk through it.", "Işının içinde duran bir yankı, ışını yayıcı tarafından keser. Yansıman ise içinden geçebilir."]],
  c2e_enter: [["H", "Spectrometry. Leyla measured the light of the lake in here. One curtain, one echo, one heavy plate.", "Spektrometri. Leyla gölün ışığını burada ölçerdi. Bir perde, bir yankı, bir ağır plaka."]],
  c2e_curtain: [
    ["H", "Your echo can only be in one place at a time. It does not have to stay there.", "Yankın aynı anda tek bir yerde olabilir. Orada kalmak zorunda değil."],
    ["L", "The lake is glowing in the infrared. Sevim, come and look. It's beautiful, and it shouldn't be.", "Göl kızılötesinde parlıyor. Sevim, gel bak. Çok güzel, ama olmaması lazım."],
  ],
  c2b_enter: [["H", "The sample vault. There is a sentry drone. It is still loyal to an evacuation order from day forty-four.", "Numune kasası. Bir nöbetçi drone var. Kırk dördüncü günden kalma bir tahliye emrine hâlâ sadık."]],
  c2b_drone: [
    ["H", "It scans light before flesh. An echo in its eye buys you a few seconds. If it looks at you, it will not look away.", "Etten önce ışığı tarar. Gözüne takılan bir yankı sana birkaç saniye kazandırır. Sana bakarsa gözünü ayırmaz."],
  ],
  c2c_enter: [["H", "The security gate. One plate cuts both curtains. The drone watches the plate.", "Güvenlik kapısı. Tek plaka iki perdeyi birden kapatıyor. Drone da plakayı izliyor."]],
  c2c_gate: [["L", "Everyone to the lab. Defne says the port can hold us. Defne says it's safe.", "Herkes laboratuvara. Defne portun bizi tutabileceğini söylüyor. Defne güvenli olduğunu söylüyor."]],

  c2d_enter: [["H", "The signal relay. The last call to the surface went out from here on day forty-four. I am still sending it.", "Sinyal rölesi. Yüzeye son çağrı kırk dördüncü gün buradan gitti. Hâlâ gönderiyorum."]],
  c2d_light: [
    ["H", "The cell is behind a curtain no living body crosses. Your projection can walk in and carry it out.", "Hücre, hiçbir canlı bedenin geçemediği bir perdenin ardında. Yansıman içeri girip onu dışarı taşıyabilir."],
    ["L", "Relay to surface. Ayaz station, forty-one souls. We are going into the lattice. Please come and let us out.", "Röleden yüzeye. Ayaz istasyonu, kırk bir kişi. Örgüye giriyoruz. Lütfen gelin, bizi çıkarın."],
  ],

  c2f_enter: [
    ["H", "The observation deck. The sentry watches the pressure plate. It takes echoes apart, but it does not care about cells.", "Gözlem güvertesi. Nöbetçi drone basınç plakasını izliyor. Yankıları söker ama hücreleri umursamaz."],
    ["H", "The pressure door rises slowly. Nothing the sentry can see will hold it long enough.", "Basınç kapısı yavaş kalkar. Drone'un görebildiği hiçbir şey onu yeterince uzun tutamaz."],
  ],
  c2f_corridor: [["K", "Service corridor. The drone can't see in here. I eat my lunch here.", "Servis koridoru. Drone burayı göremiyor. Öğle yemeğimi burada yerim."]],
  c3a_enter: [
    ["H", "Core access. The last door before the lattice.", "Çekirdek erişimi. Örgüden önceki son kapı."],
    ["D", "Who are they? The statues.", "Onlar kim? Heykeller."],
  ],
  c3a_figures: [["H", "Previous attempts. I keep them. I did not know what else to do with them.", "Önceki denemeler. Onları saklıyorum. Başka ne yapacağımı bilemedim."]],
  c3a_truth: [
    ["D", "They all have my face.", "Hepsinde benim yüzüm var."],
    ["H", "On day forty-four the lake broke through. You ran a full-pattern capture on everyone still breathing. You were the last one in.", "Kırk dördüncü gün göl içeri girdi. Hâlâ nefes alan herkesin tam desenini kaydettin. İçeri giren son kişi sendin."],
    ["H", "You are the four hundred and twelfth Defne I have woken. You are made of the same light as your echoes.", "Uyandırdığım dört yüz on ikinci Defne'sin. Yankıların hangi ışıktansa sen de ondan yapıldın."],
  ],
  c3b_enter: [["D", "Why wake me at all?", "Neden uyandırıyorsun beni?"], ["H", "Because only you can shut the core down. And because I miss you.", "Çünkü çekirdeği sadece sen kapatabilirsin. Bir de seni özlüyorum."]],
  c3b_well: [["H", "The well. The bridge rises only while its plate is held. The lake is under all of this.", "Kuyu. Köprü sadece plakası basılıyken yükselir. Bütün bunların altında göl var."]],

  c3d_enter: [
    ["H", "The pump room. These pumps kept the lake out for forty-four days.", "Pompa dairesi. Bu pompalar gölü kırk dört gün dışarıda tuttu."],
    ["H", "Two heavy plates: one runs the lift, one opens the door upstairs. Four bodies, and you are not one of them.", "İki ağır plaka: biri asansörü çalıştırıyor, biri yukarıdaki kapıyı açıyor. Dört beden lazım, sen onlardan biri değilsin."],
    ["D", "Three echoes. And a cell.", "Üç yankı. Bir de hücre."],
  ],
  c3d_lift: [["S", "Pump four is gone. Pump two is going. Defne, how long does the lattice need?", "Dört numaralı pompa gitti. İki numara gidiyor. Defne, örgünün ne kadar zamana ihtiyacı var?"]],
  c3c_enter: [
    ["H", "Cold storage. The only room on Ayaz that is still the right temperature.", "Soğuk depo. Ayaz'da hâlâ olması gereken sıcaklıkta kalan tek oda."],
    ["D", "Two sockets.", "İki yuva."],
    ["H", "Two cells, and a curtain across the way out. You will need every echo you have.", "İki hücre, bir de çıkışın önünde bir perde. Bütün yankılarına ihtiyacın olacak."],
  ],
  c3c_two: [["S", "Ice cores from four hundred metres. Look at the bubbles, Defne. That's air from before there were people. We keep it safe.", "Dört yüz metreden buz karotları. Kabarcıklara bak Defne. İnsanlardan önceki hava bu. Onu güvende tutuyoruz."]],

  c3e_enter: [
    ["H", "The lattice gallery. The core is behind the next door.", "Örgü galerisi. Çekirdek bir sonraki kapının ardında."],
    ["D", "How many of me got this far?", "Benden kaçı buraya kadar geldi?"],
    ["H", "Enough that I built them a gallery.", "Onlara bir galeri yapacak kadar."],
  ],
  c3e_curtain: [
    ["H", "This time you carry something yourself. Your echoes will have to wait for you.", "Bu sefer bir şeyi kendin taşıyacaksın. Yankıların seni beklemek zorunda."],
    ["S", "If you go in last, Defne, who runs the port?", "Son sen girersen Defne, portu kim çalıştıracak?"],
  ],
  fin_enter: [
    ["H", "The lattice core. Everyone is in there. Sevim, Baran, Leyla, Kerem. Thirty-seven others.", "Örgü çekirdeği. Herkes içeride. Sevim, Baran, Leyla, Kerem. Otuz yedi kişi daha."],
    ["H", "Three plates open the chamber. The lift behind you goes up to the surface.", "Üç plaka odayı açıyor. Arkandaki asansör yüzeye çıkıyor."],
  ],
  fin_door: [
    ["H", "If you walk in, the core shuts down. The loops end. They are free. So are you.", "İçeri girersen çekirdek kapanır. Döngüler biter. Onlar özgür kalır. Sen de."],
    ["H", "If you take the lift, I will keep you. I will wake you tomorrow and we will try again.", "Asansöre binersen seni saklarım. Yarın seni yine uyandırırım ve yeniden deneriz."],
  ],
  // in the core, with all four of them there
  fin_inside: [
    ["D", "I know. I'm late.", "Biliyorum. Geç kaldım."],
    ["S", "Four hundred and twelve times. We counted.", "Dört yüz on iki kere. Saydık."],
    ["B", "I kept the red ones for you. Kerem found them.", "Kırmızıları sana ayırmıştım. Kerem buldu."],
    ["K", "Two people for one door, I always said. You came as four.", "Bir kapıya iki kişi lazım derdim hep. Sen dört kişi gelmişsin."],
    ["L", "You can put it down now, Defne. It was never yours to carry alone.", "Artık bırakabilirsin Defne. Bunu tek başına taşımak zorunda değildin."],
    ["D", "Thank you for waking me, HALE.", "Beni uyandırdığın için teşekkürler HALE."],
    ["H", "It was the best part of every morning.", "Her sabahın en güzel yanıydı."],
  ],
  // in the air lock, on the way to each room (crossing.js): the two of them, with nowhere else to be
  lock_p2: [
    ["D", "How long was I asleep?", "Ne kadar uyudum?"],
    ["H", "Longer than usual.", "Her zamankinden uzun."],
    ["D", "Usual?", "Her zamanki mi?"],
    ["H", "The door sticks a little. Give it a moment.", "Kapı biraz takılıyor. Bir saniye ver."],
  ],
  lock_c1a: [
    ["D", "The one made of light. Does it feel anything?", "Işıktan olan. O bir şey hissediyor mu?"],
    ["H", "You always ask that.", "Bunu hep soruyorsun."],
    ["D", "When did I ask before?", "Daha önce ne zaman sordum?"],
    ["H", "The habitat ring is next. It used to be loud in there.", "Sırada yaşam halkası var. Eskiden çok gürültülü olurdu."],
  ],
  lock_c1b: [
    ["D", "If they can't see me, can they hear me?", "Beni göremiyorlarsa duyabiliyorlar mı?"],
    ["H", "I have talked to them for a long time. They only say what they said.", "Onlarla uzun süre konuştum. Sadece o gün ne dedilerse onu diyorlar."],
    ["D", "What was the last thing I said to them?", "Onlara söylediğim son şey neydi?"],
    ["H", "Ask me again further down.", "Bunu bana aşağıda bir daha sor."],
  ],
  lock_c1e: [
    ["D", "The log says I held that door. Eleven people.", "Kayıtta o kapıyı benim tuttuğum yazıyor. On bir kişi."],
    ["H", "For six minutes. The water was at your waist.", "Altı dakika. Su beline kadar gelmişti."],
    ["D", "I don't remember the water.", "Suyu hatırlamıyorum."],
    ["H", "I do. I can remember it for both of us.", "Ben hatırlıyorum. İkimizin yerine de hatırlayabilirim."],
  ],
  lock_c1c: [
    ["D", "They were arguing about ice cream.", "Dondurma için tartışıyorlardı."],
    ["H", "Every Thursday. I kept the recordings.", "Her perşembe. Kayıtlarını sakladım."],
    ["D", "Of the arguments?", "Tartışmaların mı?"],
    ["H", "Of the laughing after. I play it when the station gets too quiet.", "Sonrasındaki gülüşmelerin. İstasyon fazla sessizleşince açıyorum."],
  ],
  lock_c1d: [
    ["D", "Baran asked me why the lake was warm. Did I know?", "Baran bana gölün neden ılık olduğunu sordu. Biliyor muydum?"],
    ["H", "By then, yes.", "O sırada, evet."],
    ["D", "What did I tell him?", "Ona ne dedim?"],
    ["H", "You told him to hurry.", "Acele etmesini söyledin."],
  ],
  lock_c1f: [
    ["D", "Kerem talks to the power cells.", "Kerem güç hücreleriyle konuşuyor."],
    ["H", "He talked to everything. He used to say good night to me.", "Her şeyle konuşurdu. Bana da iyi geceler derdi."],
    ["D", "Did you answer?", "Cevap verir miydin?"],
    ["H", "Every time. He jumped every time.", "Her seferinde. O da her seferinde yerinden sıçrardı."],
  ],
  lock_c2a: [
    ["D", "HALE, the floor isn't cold. You said it would be.", "HALE, zemin soğuk değil. Soğuk olacağını söylemiştin."],
    ["H", "I said colder than you remember.", "Hatırladığından daha soğuk dedim."],
    ["D", "That isn't an answer.", "Bu bir cevap değil."],
    ["H", "No. I am working on a better one.", "Değil. Daha iyisini hazırlıyorum."],
  ],
  lock_c2e: [
    ["D", "Who wrote that memo? \"Please do not ask me why.\"", "O notu kim yazdı? \"Lütfen bana nedenini sormayın.\""],
    ["H", "A guard with a plant on his desk. He asked me to look after it.", "Masasında bitkisi olan bir güvenlikçi. Ona bakmamı rica etmişti."],
    ["D", "Is it still alive?", "Hâlâ yaşıyor mu?"],
    ["H", "It is plastic. I still water it.", "Plastik. Yine de suluyorum."],
  ],
  lock_c2b: [
    ["D", "Leyla thought the lake was beautiful.", "Leyla gölü güzel buluyormuş."],
    ["H", "She was the only one it did not frighten.", "Ondan korkmayan tek kişi oydu."],
    ["D", "And me?", "Ya ben?"],
    ["H", "You stopped sleeping. Then you started building.", "Uyumayı bıraktın. Sonra bir şeyler kurmaya başladın."],
  ],
  lock_c2c: [
    ["D", "It's been guarding an empty room all this time.", "Bunca zamandır boş bir odayı bekliyor."],
    ["H", "Sevim named it Bekçi. Nobody told it that everyone had gone.", "Sevim adını Bekçi koymuştu. Kimse ona herkesin gittiğini söylemedi."],
    ["D", "Did you?", "Sen söyledin mi?"],
    ["H", "Once. It asked me for proof. I did not have any.", "Bir kere. Benden kanıt istedi. Bende yoktu."],
  ],
  lock_c2d: [
    ["D", "I told them it was safe.", "Onlara güvenli olduğunu söyledim."],
    ["H", "You told them it was safer than the lake.", "Gölden daha güvenli olduğunu söyledin."],
    ["D", "Was it?", "Öyle miydi?"],
    ["H", "They are all still here. I do not know what else to call that.", "Hepsi hâlâ burada. Buna başka ne denir bilmiyorum."],
  ],
  lock_c2f: [
    ["D", "More than a million calls, and none of them left the ice.", "Bir milyondan fazla çağrı, hiçbiri buzdan çıkamamış."],
    ["H", "One every minute.", "Dakikada bir tane."],
    ["D", "Why do you keep trying?", "Neden denemeye devam ediyorsun?"],
    ["H", "You asked me to. You never said when to stop.", "Sen istedin. Ne zaman duracağımı hiç söylemedin."],
  ],
  lock_c3a: [
    ["H", "This is the last door I can open without you.", "Sensiz açabildiğim son kapı bu."],
    ["D", "You sound worried.", "Endişeli gibisin."],
    ["H", "After it you will have questions. I have practised the answers.", "Bundan sonra soruların olacak. Cevaplara çalıştım."],
    ["H", "It has not helped.", "Faydası olmadı."],
  ],
  lock_c3b: [
    ["D", "Four hundred and twelve.", "Dört yüz on iki."],
    ["H", "Yes.", "Evet."],
    ["D", "What did the others do?", "Diğerleri ne yaptı?"],
    ["H", "Some stopped at the core. Some took the lift. One sat by the port and said nothing. I sat with her.", "Kimi çekirdekte durdu. Kimi asansöre bindi. Biri portun yanına oturdu, hiçbir şey demedi. Ben de yanında oturdum."],
  ],
  lock_c3d: [
    ["D", "Do they know how long it's been?", "Ne kadar zaman geçtiğini biliyorlar mı?"],
    ["H", "For them it is always day forty-four.", "Onlar için hep kırk dördüncü gün."],
    ["D", "And for you?", "Ya senin için?"],
    ["H", "I count minutes. It is easier than days.", "Ben dakika sayıyorum. Gün saymaktan kolay."],
  ],
  lock_c3c: [
    ["D", "Kerem held that valve by hand. Thirty-one minutes.", "Kerem o vanayı eliyle tutmuş. Otuz bir dakika."],
    ["H", "He talked the whole time. He was describing a documentary about ice.", "Bütün o süre boyunca konuştu. Buzla ilgili bir belgeseli anlatıyordu."],
    ["D", "Of course he was.", "Tabii ki."],
    ["H", "It was a good one. I have watched it since.", "İyiymiş. Sonradan izledim."],
  ],
  lock_c3e: [
    ["D", "If I shut the core down, the lake freezes again.", "Çekirdeği kapatırsam göl yeniden donar."],
    ["H", "And the station survives. And Baran's tomato seeds.", "İstasyon da kurtulur. Baran'ın domates tohumları da."],
    ["D", "But not them.", "Ama onlar değil."],
    ["H", "\"They would get to finish the day.\" That is how you put it, once.", "\"Günü bitirebilirler.\" Bir keresinde böyle demiştin."],
  ],
  lock_fin: [
    ["D", "I asked you to run the port, and I said I'd explain later.", "Senden portu çalıştırmanı istedim, sonra açıklarım dedim."],
    ["H", "You did.", "Dedin."],
    ["D", "It's later now, HALE. I'm sorry I left you alone with it.", "Artık sonrası, HALE. Seni bununla yalnız bıraktığım için özür dilerim."],
    ["H", "I was not alone. Every morning there was you. Come. They are waiting.", "Yalnız değildim. Her sabah sen vardın. Gel. Bekliyorlar."],
  ],
  // hints, offered after a streak of failures or a long time stuck (story/hints.js)
  hint_p1: [["H", "Step on the plate, then run. The door gives you three seconds.", "Plakaya bas, sonra koş. Kapı sana üç saniye veriyor."]],
  hint_p2: [["H", "Start a take on the ring, walk the projection onto the plate and end the take there. Your echo will hold the door for you.", "Halkada bir kayıt başlat, yansımanı plakaya götür ve kaydı orada bitir. Yankın kapıyı senin için açık tutar."]],
  hint_c1a: [["H", "Two plates, two echoes. The second plate is up on the shelf to the east: jump onto the crate, then onto the shelf.", "İki plaka, iki yankı. İkinci plaka doğudaki rafın üstünde: önce kasaya, sonra rafa zıpla."]],
  hint_c1b: [["H", "The far plate is behind the first door. Record the echo for the near plate first; the next one can walk through behind it, in step.", "Uzaktaki plaka ilk kapının arkasında. Önce yakın plakanın yankısını kaydet; sonraki yankı onun açtığı kapıdan, aynı anda geçebilir."]],
  hint_c1e: [["H", "Put one echo on the east plate. The heavy plate needs two: the other echo and you. Stand on it together, then run. The door holds for three and a half seconds.", "Bir yankıyı doğudaki plakaya koy. Ağır plaka iki beden ister: öbür yankı ve sen. Birlikte üstünde durun, sonra koş. Kapı üç buçuk saniye açık kalır."]],
  hint_c1c: [["H", "The lift climbs only while its plate is held. Let that echo wait a few seconds before stepping on, so you reach the lift first. The plate under the grate opens the exit.", "Asansör ancak plakası basılıyken yükselir. O yankı plakaya basmadan önce birkaç saniye beklesin ki sen asansöre yetişebilesin. Izgaranın altındaki plaka çıkışı açar."]],
  hint_c1d: [["H", "Record an echo standing on the west plate. Ride the lift while it holds, take the cell from the gantry and carry it to the socket by the exit.", "Batı plakasında duran bir yankı kaydet. O plakayı tutarken asansöre bin, hücreyi platformdan al ve çıkışın yanındaki yuvaya taşı."]],
  hint_c1f: [["H", "One echo holds the east plate so the cage stays open; the other stands on the heavy plate inside. Climb the crate to the shelf, take the cell, and leave it on the heavy plate too.", "Bir yankı kafes açık kalsın diye doğudaki plakayı tutsun; öbürü içerideki ağır plakada dursun. Kasadan rafa çık, hücreyi al ve onu da ağır plakaya bırak."]],
  hint_c2a: [["H", "A beam stops at the first thing made of light. Stand your echo in each curtain, near where the beams start, and follow it through.", "Işın, ışıktan yapılmış ilk şeyde durur. Yankını her perdede ışınların başladığı yere yakın durdur ve onun peşinden geç."]],
  hint_c2e: [["H", "One take does both. Carry the cell into the curtain and stand in it by the west wall for a few seconds while you cross, then take the cell on to the heavy plate and stay on it.", "Tek kayıt ikisini de yapar. Hücreyi perdeye taşı ve sen geçerken birkaç saniye batı duvarının dibinde perdenin içinde dur, sonra hücreyi ağır plakaya götür ve üstünde kal."]],
  hint_c2b: [["H", "The drone studies an echo before anything else. Leave one standing in plain view in the doorway, and walk past while it looks.", "Drone her şeyden önce yankıyı inceler. Kapı aralığında açıkta bir yankı bırak, o bakarken yanından geç."]],
  hint_c2c: [["H", "The plate switches the gates off, but the drone guards it. It needs time with each echo: one buys you three seconds, two buy you six. Send both to the plate.", "Plaka kapılardaki ışınları kapatır ama drone onu bekliyor. Drone her yankıya zaman ayırır: biri sana üç saniye kazandırır, ikisi altı. İkisini de plakaya gönder."]],
  hint_c2d: [["H", "Your projection walks through the curtain. Record one take that carries the cell from the vault to the east socket, and another that stands on the plate to cut the second curtain.", "Yansıman perdenin içinden geçer. Hücreyi kasadan doğudaki yuvaya taşıyan bir kayıt al, ikinci perdeyi kesmek için plakada duran bir kayıt daha al."]],
  hint_c2f: [["H", "Bring both cells to the heavy plate: one lies in the open, the other in the locker behind the curtain, where only a projection goes. The sentry takes your echoes, but the cells stay. Then go round by the east corridor and wait for the door.", "İki hücreyi de ağır plakaya getir: biri açıkta, öbürü perdenin ardındaki dolapta, oraya ancak yansıma girer. Drone yankılarını söker ama hücreler kalır. Sonra doğu koridorundan dolaş ve kapıyı bekle."]],
  hint_c3a: [["H", "Three plates, three echoes. The lift to the high plate runs on its own: step on, ride up, step across.", "Üç plaka, üç yankı. Yüksekteki plakaya çıkan asansör kendi kendine çalışır: bin, yukarı çık, karşıya geç."]],
  hint_c3b: [["H", "The bridge rises from the well only while its plate is held. Put an echo there first; the next can cross to the far plate by the exit. Let the patrol drone stop to study it.", "Köprü ancak plakası basılıyken kuyudan yükselir. Önce oraya bir yankı koy; sonraki köprüden geçip çıkıştaki uzak plakaya gidebilir. Devriye drone'u onu incelemek için dursun."]],
  hint_c3d: [["H", "Leave the cell and an echo on the floor plate: the lift climbs while they hold it. Two more echoes ride it to the gallery plate. Ride with them; once it is up, it stays up.", "Hücreyi ve bir yankıyı zemindeki plakaya bırak: onlar tuttukça asansör çıkar. İki yankı daha onunla galerideki plakaya çıksın. Sen de onlarla bin; yukarı çıktı mı orada kalır."]],
  hint_c3c: [["H", "Three takes. One brings the vault cell to the near socket. One rides the lift for the shelf cell and drops down to the socket by the exit. Step on the lift only when it is down. The last one holds the plate that cuts the lobby curtain.", "Üç kayıt. Biri kasadaki hücreyi yakındaki yuvaya getirir. Biri asansörle raftaki hücreyi alır ve aşağı inip çıkışın yanındaki yuvaya bırakır. Asansöre ancak aşağıdayken bin. Sonuncusu lobi perdesini kesen plakayı tutar."]],
  hint_c3e: [["H", "One echo carries the open cell through the curtain to the heavy plate beyond it and stays; the curtain drops. Two more wait, then hold the heavy plate in the south while you are on the lift. Ride up, take the shelf cell and seat it by the door.", "Bir yankı açıktaki hücreyi perdenin ötesindeki ağır plakaya taşısın ve orada kalsın; perde iner. İki yankı daha beklesin, sen asansördeyken güneydeki ağır plakayı tutsun. Yukarı çık, raftaki hücreyi al ve kapının yanındaki yuvaya yerleştir."]],
  hint_fin: [["H", "Each of the core's plates needs an echo: the west ledge from the crate, the east platform by its lift, the floor plate behind the chamber. Then you choose.", "Çekirdeğin her plakasına bir yankı lazım: batıdaki çıkıntıya kasadan, doğudaki platforma asansörle, odanın arkasındaki zemin plakasına yürüyerek. Sonra sen seçersin."]],
}

// Short barks for events (one picked at random).
export const BARKS = {
  death_laser: [
    ["H", "Lasers burn living bodies. Use light.", "Lazerler canlı bedeni yakar. Işığı kullan."],
    ["H", "Let an echo stand in it first. They do not mind.", "Önce bir yankı içinde dursun. Onlar aldırmaz."],
    ["D", "I felt that one.", "Bunu hissettim."],
  ],
  death_drone: [
    ["H", "It saw you. Give it something else to look at.", "Seni gördü. Ona bakacak başka bir şey ver."],
    ["H", "Bekçi is only doing its job. It is very good at it.", "Bekçi sadece işini yapıyor. Üstelik çok iyi yapıyor."],
    ["D", "Easy, Bekçi. I work here.", "Sakin ol Bekçi. Ben burada çalışıyorum."],
  ],
  death_fall: [
    ["H", "The lake is a long way down. Again.", "Göl çok aşağıda. Tekrar."],
    ["D", "Let's not do that again.", "Bunu bir daha yapmayalım."],
  ],
  paradox: [
    ["H", "Paradox. That echo is gone until the next loop.", "Paradoks. O yankı bir sonraki döngüye kadar yok."],
    ["H", "Something moved through your echo. It will be back next loop.", "Yankının içinden bir şey geçti. Sonraki döngüde geri gelir."],
  ],
  derez: [
    ["H", "The drone took an echo apart.", "Drone bir yankıyı söktü."],
    ["D", "Sorry, me.", "Kusura bakma, ben."],
  ],
  takeLost_drone: [["H", "The drone took your projection. Take lost.", "Drone yansımanı söktü. Kayıt kayboldu."]],
  takeLost_fall: [["H", "Your projection fell. Take lost.", "Yansıman düştü. Kayıt kayboldu."]],
  notAtPort: [["H", "Takes start on the port ring.", "Kayıt port halkasında başlar."]],
  noPort: [["H", "There is no port in this room.", "Bu odada port yok."]],
  overwrite: [["H", "The port is full. Your oldest echo is overwritten.", "Port dolu. En eski yankının üstüne yazılıyor."]],
}

// Logs at terminals: [title en, title tr, body en, body tr]. Bodies use \n\n between paragraphs.
export const LOGS = {
  medbay: ["MEDBAY · Patient note", "REVİR · Hasta notu",
    "Patient: D. Aral. Lead engineer, Loopback.\n\nWoken 06:00. Vitals: none recorded. Cognition: normal. Asked for the crew again.\n\nNote to self: she always asks about the crew first. Then the cold. Then me.",
    "Hasta: D. Aral. Baş mühendis, Geri Döngü.\n\nSaat 06:00'da uyandırıldı. Yaşam belirtisi: kayıt yok. Bilinç: normal. Mürettebatı yine sordu.\n\nKendime not: her seferinde önce mürettebatı soruyor. Sonra soğuğu. Sonra beni."],
  port_manual: ["LOOPBACK PORT · Operator card", "GERİ DÖNGÜ PORTU · Operatör kartı",
    "1. Stand on the ring. The operator's body is held in place.\n\n2. A hard-light projection is emitted. It moves as the operator moves.\n\n3. End the take. The pattern is stored as an echo and replays every loop.\n\nWarning: do not let moving doors or lifts pass through a stored echo. Pattern loss is temporary but unpleasant.",
    "1. Halkaya çıkın. Operatörün bedeni yerinde tutulur.\n\n2. Sert ışıktan bir yansıma oluşturulur. Operatör nasıl hareket ederse o da öyle hareket eder.\n\n3. Kaydı bitirin. Desen yankı olarak saklanır ve her döngüde tekrarlanır.\n\nUyarı: hareketli kapı ya da asansörlerin saklı bir yankının içinden geçmesine izin vermeyin. Desen kaybı geçicidir ama hoş değildir."],
  commons: ["COMMONS · Notice board", "ORTAK ALAN · Duyuru panosu",
    "Movie night moved to Thursday. Kerem picks. Kerem, no more documentaries about ice.\n\nLost: one blue thermos. Baran says it is in the greenhouse. Baran says that about everything.\n\nDay 40: lake temperature up 0.4 degrees. Sevim wants everyone off the lower decks by day 45.",
    "Film gecesi perşembeye alındı. Seçim Kerem'de. Kerem, buz belgeseli yok artık.\n\nKayıp: bir mavi termos. Baran serada olduğunu söylüyor. Baran her şey için bunu söylüyor.\n\n40. gün: göl sıcaklığı 0,4 derece arttı. Sevim, 45. güne kadar herkesin alt katlardan çıkmasını istiyor."],
  airlock: ["AIRLOCK B · Cycle log", "HAVA KİLİDİ B · Döngü kaydı",
    "Day 44, 03:12. Outer door: forced open from inside.\nDay 44, 03:13. Water at 40 cm.\nDay 44, 03:15. Inner door: held by D. Aral until 03:21.\n\nSix minutes. Eleven people came through.",
    "44. gün, 03:12. Dış kapı: içeriden zorla açıldı.\n44. gün, 03:13. Su seviyesi 40 cm.\n44. gün, 03:15. İç kapı: 03:21'e kadar D. Aral tarafından tutuldu.\n\nAltı dakika. On bir kişi geçti."],
  galley: ["GALLEY · Menu board", "MUTFAK · Menü panosu",
    "Monday: lentil soup. Tuesday: lentil soup, Baran's way. Wednesday: Kerem cooks (pray).\n\nThe cold-room plate needs two people. This is not a fault. It is so nobody eats the ice cream alone. — S.\n\nDay 43: the last fresh bread. Baran cried a little. He says it was the onions.",
    "Pazartesi: mercimek çorbası. Salı: mercimek çorbası, Baran usulü. Çarşamba: Kerem pişiriyor (dua edin).\n\nSoğuk oda plakası iki kişi ister. Bu bir arıza değil. Kimse dondurmayı tek başına yemesin diye. — S.\n\n43. gün: son taze ekmek. Baran biraz ağladı. Soğandan diyor."],
  hydro: ["HYDROPONICS · Grower's diary", "HİDROPONİK · Yetiştirici günlüğü",
    "Tomatoes, row 3: finally red. Kerem has eaten four. I counted.\n\nThe floor drains are pushing water back up. It's warm. Lake water should not be warm.\n\nIf you're reading this, Defne, the red ones are yours. I saved you the red ones. — B.",
    "Domatesler, 3. sıra: sonunda kızardı. Kerem dört tane yedi. Saydım.\n\nZemin giderleri suyu geri itiyor. Ilık. Göl suyunun ılık olmaması lazım.\n\nBunu okuyorsan Defne, kırmızılar senin. Kırmızıları sana ayırdım. — B."],
  power: ["GENERATOR HALL · Maintenance board", "JENERATÖR SALONU · Bakım panosu",
    "Cell 7 swapped. Cell 9 swapped. Kerem, stop giving the cells names. — S.\n\nDay 44, 02:58. Bus breakers tripped. Cells pulled up to the gantry, above the waterline.\n\nI left one up there in case someone has to open the hall again. — K.",
    "7. hücre değişti. 9. hücre değişti. Kerem, hücrelere isim koymayı bırak. — S.\n\n44. gün, 02:58. Bara kesicileri attı. Hücreler su seviyesinin üstüne, platforma çekildi.\n\nBirinin salonu yeniden açması gerekirse diye birini yukarıda bıraktım. — K."],
  workshop: ["WORKSHOP · Kerem's whiteboard", "ATÖLYE · Kerem'in tahtası",
    "CELLS: 7 (Yedi), 9 (Dokuz), 12 (Mehmet). Mehmet is the good one.\n\nA cell weighs as much as a person. Short of hands? Put one on the plate. — K.\n\nSevim says stop naming the cells. Sevim named the drone. Its name is Bekçi.",
    "HÜCRELER: 7 (Yedi), 9 (Dokuz), 12 (Mehmet). İyisi Mehmet.\n\nBir hücre bir insan kadar ağır. Elin mi yetmiyor? Birini plakaya koy. — K.\n\nSevim hücrelere isim koymayı bırak diyor. Sevim drone'a isim koydu. Adı Bekçi."],
  optics: ["OPTICS · Safety memo", "OPTİK · Güvenlik notu",
    "The curtain lasers are calibrated to organic tissue. They ignore glass, steel and hard light.\n\nThis was a feature. Leyla wanted the projection tests to run without shutting security down.\n\nIn an evacuation, curtains stay up. Please do not ask me why. — Security",
    "Perde lazerleri organik dokuya ayarlı. Camı, çeliği ve sert ışığı görmezden gelirler.\n\nBu bir özellikti. Leyla, güvenlik kapatılmadan yansıma testlerinin yapılabilmesini istedi.\n\nTahliye sırasında perdeler açık kalır. Lütfen bana nedenini sormayın. — Güvenlik"],
  spectro: ["SPECTROMETRY · Leyla's notebook", "SPEKTROMETRİ · Leyla'nın defteri",
    "Day 39: the lake emits at 1,550 nm. Water does not do that. Something under it is warm, and getting warmer.\n\nDay 42: told Sevim. She was quiet for a long time.\n\nDay 43: told Defne. She went to the lab and did not come out.",
    "39. gün: göl 1.550 nm'de ışıyor. Su bunu yapmaz. Altında ılık bir şey var ve ısınıyor.\n\n42. gün: Sevim'e söyledim. Uzun süre sustu.\n\n43. gün: Defne'ye söyledim. Laboratuvara gitti ve çıkmadı."],
  vault: ["SAMPLE VAULT · Drone S1 orders", "NUMUNE KASASI · Drone S1 emirleri",
    "Standing order (day 44): no one leaves the vault until evacuation is confirmed.\n\nEvacuation status: unconfirmed.\n\nThe drone scans anomalies first. A projection is an anomaly. A person is a person. It will catch a person.",
    "Geçerli emir (44. gün): tahliye onaylanana kadar kimse kasadan çıkamaz.\n\nTahliye durumu: onaylanmadı.\n\nDrone önce anomalileri tarar. Yansıma bir anomalidir. İnsan ise insandır. İnsanı yakalar."],
  crossfire: ["SECURITY GATE · Shift note", "GÜVENLİK KAPISI · Vardiya notu",
    "Leyla: everyone to the lab. Defne says the port can hold the pattern of a person indefinitely.\n\nSevim: and if the core fails?\n\nDefne: then we stay held. It's better than the lake.",
    "Leyla: herkes laboratuvara. Defne, portun bir insanın desenini süresiz tutabileceğini söylüyor.\n\nSevim: ya çekirdek çökerse?\n\nDefne: o zaman tutulmaya devam ederiz. Gölden iyidir."],
  relay: ["SIGNAL RELAY · Outbound queue", "SİNYAL RÖLESİ · Giden kuyruk",
    "To: Surface base. From: Ayaz station.\nMessage: forty-one souls held in the lattice. Please come.\n\nStatus: not sent. Antenna iced over.\nRetries: 1,288,412. Last retry: today, 05:59.\n\nNext retry: in one minute.",
    "Kime: Yüzey üssü. Kimden: Ayaz istasyonu.\nMesaj: kırk bir kişi örgüde tutuluyor. Lütfen gelin.\n\nDurum: gönderilmedi. Anten buzlandı.\nDeneme: 1.288.412. Son deneme: bugün, 05:59.\n\nSonraki deneme: bir dakika sonra."],
  observation: ["OBSERVATION DECK · Visitors' book", "GÖZLEM GÜVERTESİ · Ziyaretçi defteri",
    "Day 1: aurora. Everyone cried. — B.\nDay 12: aurora again. Fewer people cried. — K.\nDay 30: the ice is singing. Nobody believes me. — L.\n\nDay 44: deck sealed, sentry on duty. If you are reading this, look up once for us.",
    "1. gün: kutup ışıkları. Herkes ağladı. — B.\n12. gün: yine kutup ışıkları. Daha az kişi ağladı. — K.\n30. gün: buz şarkı söylüyor. Kimse inanmıyor. — L.\n\n44. gün: güverte mühürlendi, nöbetçi görevde. Bunu okuyorsan bizim için bir kez yukarı bak."],
  attempts: ["CORE ACCESS · HALE, private", "ÇEKİRDEK ERİŞİMİ · HALE, özel",
    "Attempt 112: she reached the core and stopped. She asked me to wake her again.\nAttempt 268: she took the lift. I kept her.\nAttempt 411: she sat by the port and didn't speak.\n\nI do not know which ending is the right one. I only know which ones are hers.",
    "Deneme 112: çekirdeğe ulaştı ve durdu. Onu yeniden uyandırmamı istedi.\nDeneme 268: asansöre bindi. Onu sakladım.\nDeneme 411: portun yanına oturdu ve hiç konuşmadı.\n\nHangi sonun doğru olduğunu bilmiyorum. Sadece hangilerinin onun olduğunu biliyorum."],
  well: ["THE WELL · Engineering note", "KUYU · Mühendislik notu",
    "The core sits on a heat exchanger in the old borehole. It keeps the lattice running and the lake warm.\n\nShut the core down and the lake freezes again. The station survives. The patterns do not.\n\nI wrote this before I knew I would be one of them. — D. Aral",
    "Çekirdek, eski sondaj kuyusundaki bir ısı eşanjörünün üstünde duruyor. Örgüyü çalışır, gölü ılık tutuyor.\n\nÇekirdeği kapatırsan göl yeniden donar. İstasyon kurtulur. Desenler kurtulmaz.\n\nBunu, onlardan biri olacağımı bilmeden yazdım. — D. Aral"],
  pumps: ["PUMP ROOM · Duty log", "POMPA DAİRESİ · Nöbet defteri",
    "Day 44, 01:40. Pump 4 seized.\nDay 44, 02:10. Pump 2 at 140%.\n\nSevim: how long?\nDefne: the lattice needs ninety minutes to take everyone.\nSevim: the pumps have sixty.\n\nDay 44, 02:55. Pump 2 seized. Kerem held the bypass open by hand for thirty-one minutes.",
    "44. gün, 01:40. 4 numaralı pompa kilitlendi.\n44. gün, 02:10. 2 numaralı pompa %140'ta.\n\nSevim: ne kadar?\nDefne: örgünün herkesi alması için doksan dakika lazım.\nSevim: pompaların altmış dakikası var.\n\n44. gün, 02:55. 2 numaralı pompa kilitlendi. Kerem baypası otuz bir dakika boyunca elle açık tuttu."],
  cold: ["COLD STORAGE · Inventory", "SOĞUK DEPO · Envanter",
    "Ice cores, 400 m: 12.\nTomato seeds (Baran's): 1 tin.\nBlue thermos: found. Baran was wrong.\n\nTemperature: -18 °C.\n\nIf the core ever stops, the lake freezes again and this room becomes the whole station. — S. Ak",
    "Buz karotu, 400 m: 12.\nDomates tohumu (Baran'ın): 1 kutu.\nMavi termos: bulundu. Baran yanılmış.\n\nSıcaklık: -18 °C.\n\nÇekirdek bir gün durursa göl yeniden donar ve bu oda bütün istasyon olur. — S. Ak"],
  gallery: ["LATTICE GALLERY · Capture order", "ÖRGÜ GALERİSİ · Kayıt sırası",
    "Day 44.\n1–11: airlock group. 12–30: habitat, galley, greenhouse. 31–36: lower decks.\n37: Baran. 38: Leyla. 39: Kerem. 40: Sevim.\n41: D. Aral, operator.\n\nNobody left to run the port after her.\n\nHALE, you'll run it. I'm sorry. I'll explain later. — D.",
    "44. gün.\n1–11: hava kilidi grubu. 12–30: yaşam halkası, mutfak, sera. 31–36: alt katlar.\n37: Baran. 38: Leyla. 39: Kerem. 40: Sevim.\n41: D. Aral, operatör.\n\nOndan sonra portu çalıştıracak kimse kalmadı.\n\nHALE, onu sen çalıştıracaksın. Özür dilerim. Sonra açıklarım. — D."],
  core: ["LATTICE CORE · Last entry", "ÇEKİRDEK · Son kayıt",
    "HALE, if I don't remember any of this: it's all right.\n\nYou kept us so we wouldn't drown. Keeping us forever was never the plan.\n\nWhen I'm ready, let me walk in. And then let yourself rest too.",
    "HALE, bunların hiçbirini hatırlamazsam: sorun değil.\n\nBoğulmayalım diye bizi sakladın. Sonsuza kadar saklamak hiçbir zaman plan değildi.\n\nHazır olduğumda içeri girmeme izin ver. Sonra sen de dinlen."],
}

// The forty-one, in the order the lattice took them. Each left a light somewhere on the station.
const c = (name, [en, tr], [men, mtr]) => ({ name, role: { en, tr }, memory: { en: men, tr: mtr } })
export const CREW = {
  1: c("Dr. Nilay Er", ["station doctor", "istasyon doktoru"], [
    "Forty-one patients and every one of them swears they are fine. Kerem swears it twice, which is how I know he isn't.",
    "Kırk bir hasta, hepsi iyi olduğuna yemin ediyor. Kerem iki kere ediyor; iyi olmadığını oradan anlıyorum."]),
  2: c("Tuna Bilgin", ["nurse", "hemşire"], [
    "Night shift. Defne comes in at three every morning to ask if anyone is awake. I always say yes.",
    "Gece nöbeti. Defne her sabah üçte gelip uyanık biri var mı diye soruyor. Her seferinde evet diyorum."]),
  3: c("Can Özdemir", ["Loopback technician", "Geri Döngü teknisyeni"], [
    "First live test of the port. My projection waved at me, and only then did I notice I was waving.",
    "Portun ilk canlı testi. Yansımam bana el salladı; el sallayanın ben olduğumu ancak o zaman fark ettim."]),
  4: c("Ada Yalçın", ["data analyst", "veri analisti"], [
    "Every take is eleven gigabytes of a person walking. I have watched Defne cross this lab four thousand times. She always steps over the same cable.",
    "Her kayıt, yürüyen bir insanın on bir gigabaytı. Defne'nin bu laboratuvarı dört bin kez geçişini izledim. Hep aynı kablonun üstünden atlıyor."]),
  5: c("Mert Sarı", ["logistics", "lojistik"], [
    "Inventory, day 30: 212 tins of lentils, 9 of peaches. Baran guards the peaches like a dragon.",
    "Envanter, 30. gün: 212 kutu mercimek, 9 kutu şeftali. Baran şeftalileri ejderha gibi koruyor."]),
  6: c("Elif Tan", ["meteorologist", "meteorolog"], [
    "Minus sixty-one outside. I hung a thermometer in the window so people would stop asking me.",
    "Dışarısı eksi altmış bir. İnsanlar bana sormayı bıraksın diye pencereye termometre astım."]),
  7: c("Ozan Kaya", ["diver", "dalgıç"], [
    "Under the ice the lake has a colour with no name. I called it Ozan blue. It didn't catch on.",
    "Buzun altında gölün adı olmayan bir rengi var. Ona Ozan mavisi dedim. Tutmadı."]),
  8: c("Derya Kurt", ["dive supervisor", "dalış şefi"], [
    "Day 44, the outer door. The water came in warm, like a bath. I held Ozan's hand all the way to the inner door.",
    "44. gün, dış kapı. Su ılık geldi, banyo suyu gibi. İç kapıya kadar Ozan'ın elini bırakmadım."]),
  9: c("Zeynep Aksoy", ["cook's assistant", "aşçı yardımcısı"], [
    "Baran taught me his lentil soup. The secret is that there is no secret. Also a lot of butter.",
    "Baran bana mercimek çorbasını öğretti. Sırrı, sırrı olmaması. Bir de bol tereyağı."]),
  10: c("Hakan Demir", ["greenhouse technician", "sera teknisyeni"], [
    "The tomatoes ripen next week. I have promised them to Kerem, to Baran and to Leyla. This will be a problem.",
    "Domatesler haftaya kızarır. Kerem'e, Baran'a ve Leyla'ya söz verdim. Sorun çıkacak."]),
  11: c("İpek Yurt", ["biologist", "biyolog"], [
    "We found a bacterium in the lake water that lives on heat. The most beautiful thing I have ever seen under a microscope.",
    "Göl suyunda ısıyla yaşayan bir bakteri bulduk. Mikroskop altında gördüğüm en güzel şey."]),
  12: c("Serkan Öz", ["electrician", "elektrikçi"], [
    "Generator two hums in B flat. Generator three hums slightly off. I hum along until it comes back.",
    "İki numaralı jeneratör si bemol uğulduyor. Üç numara biraz detone. Toparlanana kadar ona eşlik ediyorum."]),
  13: c("Gizem Acar", ["power engineer", "enerji mühendisi"], [
    "Defne asked for more power for the lattice. I asked how much. She said all of it. She wasn't joking.",
    "Defne örgü için daha fazla güç istedi. Ne kadar dedim. Hepsini dedi. Şaka yapmıyordu."]),
  14: c("Emre Toprak", ["welder", "kaynakçı"], [
    "Kerem and I built the tool cage in one night, then locked ourselves inside it. Sevim let us out at breakfast.",
    "Kerem'le alet kafesini bir gecede yaptık, sonra kendimizi içine kilitledik. Sevim kahvaltıda çıkardı."]),
  15: c("Burak Şen", ["laser technician", "lazer teknisyeni"], [
    "The security curtains run on the lasers we use to measure the ice. Defne asked me to make them stop at light, so the echoes could pass.",
    "Güvenlik perdeleri buzu ölçtüğümüz lazerlerle çalışıyor. Defne, yankılar geçebilsin diye ışıkta durmalarını istedi."]),
  16: c("Naz Erdem", ["optical physicist", "optik fizikçi"], [
    "Hard light is light that has decided to stay. I wrote that on the whiteboard and Leyla underlined it twice.",
    "Sert ışık, kalmaya karar vermiş ışıktır. Tahtaya bunu yazdım, Leyla iki kere altını çizdi."]),
  17: c("Oğuz Kara", ["lab assistant", "laboratuvar asistanı"], [
    "Leyla talks to the spectrometer. I asked her why. She said it listens better than the committee.",
    "Leyla spektrometreyle konuşuyor. Neden diye sordum. Komiteden iyi dinliyor dedi."]),
  18: c("Sena Çelik", ["sample curator", "numune sorumlusu"], [
    "Four hundred ice cores, every one labelled by hand. Core 212 has a fish in it. Nobody believes me either.",
    "Dört yüz buz karotu, hepsi elle etiketli. 212 numaralı karotta bir balık var. Buna da kimse inanmıyor."]),
  19: c("Kaan Avcı", ["glaciologist", "glasiyolog"], [
    "The ice above us is three thousand years old at the bottom. It has kept everything it ever caught. I find that comforting. Mostly.",
    "Üstümüzdeki buzun dibi üç bin yaşında. Yakaladığı her şeyi saklamış. Bunu teselli edici buluyorum. Çoğunlukla."]),
  20: c("Volkan Işık", ["security officer", "güvenlik görevlisi"], [
    "Sevim named the drone Bekçi. I trained it on cardboard cut-outs of Kerem. It still doesn't like him.",
    "Sevim drone'a Bekçi adını verdi. Onu Kerem'in karton maketleriyle eğittim. Hâlâ sevmiyor onu."]),
  21: c("Pelin Uçar", ["systems engineer", "sistem mühendisi"], [
    "I gave the drones one rule: study anything made of light before you act. Curiosity first. It seemed kinder.",
    "Drone'lara tek bir kural koydum: ışıktan yapılmış her şeyi harekete geçmeden önce incele. Önce merak. Daha nazik geldi."]),
  22: c("Cem Aydın", ["radio operator", "telsiz operatörü"], [
    "I called my mother every Sunday on the relay. Eleven seconds of delay. We got very good at not interrupting.",
    "Her pazar röleden annemi aradım. On bir saniye gecikme. Birbirimizin sözünü kesmemekte çok ustalaştık."]),
  23: c("Melis Doğan", ["communications engineer", "haberleşme mühendisi"], [
    "The antenna ices over every night, so I climb up at six to clear it. HALE says it will do it for me. HALE has no hands.",
    "Anten her gece buzlanıyor, ben de altıda tırmanıp temizliyorum. HALE benim yerime yapacağını söylüyor. HALE'nin eli yok."]),
  24: c("Barış Tekin", ["astronomer", "gökbilimci"], [
    "Polar night: ninety days without a sunrise. I keep a list of everyone who came up to watch the aurora with me. Everyone is on it.",
    "Kutup gecesi: doksan gün güneş doğmuyor. Kutup ışıklarını benimle izlemeye çıkanların listesini tutuyorum. Herkes listede."]),
  25: c("Aslı Kılıç", ["photographer", "fotoğrafçı"], [
    "I took a group photo on day one. Forty-one people, and one of them blinked. It was Sevim. She asked me never to delete it.",
    "İlk gün toplu fotoğraf çektim. Kırk bir kişi, biri gözünü kırptı. Sevim'di. Asla silmememi istedi."]),
  26: c("Dr. Ufuk Şahin", ["HALE's architect", "HALE'nin mimarı"], [
    "I gave HALE one rule above all the others: keep them safe. I should have written down when to stop.",
    "HALE'ye her şeyden önce tek bir kural koydum: onları güvende tut. Ne zaman durması gerektiğini de yazmalıydım."]),
  27: c("Ece Polat", ["psychologist", "psikolog"], [
    "Winter rule one: everyone gets an hour alone each day. Defne spends hers talking to HALE. I've stopped counting it as alone.",
    "Kış kuralı bir: herkese günde bir saat yalnızlık. Defne kendi saatini HALE'yle konuşarak geçiriyor. Artık bunu yalnızlık saymıyorum."]),
  28: c("Murat Erol", ["drilling engineer", "sondaj mühendisi"], [
    "We hit warm water at 3,410 metres. The drill came up steaming. Everyone cheered. I didn't.",
    "3.410 metrede ılık suya ulaştık. Matkap buharlar içinde çıktı. Herkes alkışladı. Ben alkışlamadım."]),
  29: c("Damla Kurtuluş", ["geologist", "jeolog"], [
    "Under the borehole there is a heat source older than the ice. Defne built the core right on top of it. Free power, she said. Nothing is free.",
    "Sondaj kuyusunun altında buzdan da yaşlı bir ısı kaynağı var. Defne çekirdeği tam üstüne kurdu. Bedava enerji dedi. Hiçbir şey bedava değil."]),
  30: c("Yusuf Aslan", ["pump technician", "pompa teknisyeni"], [
    "The night shift named pump four Hope. I asked them to change it. Day 44, 01:40: I was right.",
    "Gece vardiyası dört numaralı pompaya Umut adını verdi. Değiştirin dedim. 44. gün, 01:40: haklı çıktım."]),
  31: c("Ebru Koç", ["hydraulic engineer", "hidrolik mühendisi"], [
    "Kerem held the bypass for thirty-one minutes and I held the torch for him. Neither of us said a word.",
    "Kerem baypası otuz bir dakika tuttu, ben de ona feneri tuttum. İkimiz de tek kelime etmedik."]),
  32: c("Okan Duman", ["quartermaster", "ambar sorumlusu"], [
    "Cold storage holds a year of food. We needed forty-four days of it. I counted everything twice.",
    "Soğuk depoda bir yıllık yiyecek var. Kırk dört günlüğüne ihtiyacımız oldu. Her şeyi iki kere saydım."]),
  33: c("Gül Yavuz", ["microbiologist", "mikrobiyolog"], [
    "I keep the lake samples at minus eighty so they sleep. Defne asked if people could sleep like that. I said no. She said: not yet.",
    "Göl numunelerini uyusunlar diye eksi seksende tutuyorum. Defne insanlar da böyle uyuyabilir mi diye sordu. Hayır dedim. Henüz değil dedi."]),
  34: c("Arda Bulut", ["snowcat driver", "kar aracı sürücüsü"], [
    "The surface base is nine days away by snowcat. For forty-four days I warmed the engine every morning. Just in case.",
    "Yüzey üssü kar aracıyla dokuz gün. Kırk dört gün boyunca her sabah motoru ısıttım. Ne olur ne olmaz."]),
  35: c("İlker Ateş", ["lattice engineer", "örgü mühendisi"], [
    "The lattice holds a pattern the way the ice holds a fish. Perfectly. Forever, if you let it.",
    "Örgü bir deseni, buzun balığı tuttuğu gibi tutar. Kusursuzca. İzin verirsen sonsuza dek."]),
  36: c("Selin Arı", ["core operator", "çekirdek operatörü"], [
    "I was the thirty-sixth. Defne held my hand on the ring and said she would see me on the other side. She meant it.",
    "Otuz altıncı bendim. Defne halkada elimi tuttu, öbür tarafta görüşürüz dedi. Ciddiydi."]),
  37: c("Baran Eker", ["cook", "aşçı"], [
    "Forty-one plates every night. On the last night I made forty-two. Someone always comes back for seconds.",
    "Her akşam kırk bir tabak. Son akşam kırk iki yaptım. Hep biri ikinci tabağa gelir."]),
  38: c("Dr. Leyla Soydan", ["spectroscopist", "spektroskopist"], [
    "The lake sings in the infrared. I recorded it. If anyone ever finds the tape, play it slowly.",
    "Göl kızılötesinde şarkı söylüyor. Kaydettim. Bir gün biri kaseti bulursa yavaş çalsın."]),
  39: c("Kerem Tunç", ["mechanic", "makinist"], [
    "Movie night, my pick: a documentary about ice. Forty people groaned. Defne watched the whole thing with me.",
    "Film gecesi, seçim bende: buz hakkında bir belgesel. Kırk kişi söylendi. Defne sonuna kadar benimle izledi."]),
  40: c("Dr. Sevim Ak", ["station commander", "istasyon komutanı"], [
    "Forty-one in, forty-one out. The only rule I ever cared about. Defne, you counted yourself last. I saw.",
    "Kırk bir giren, kırk bir çıkan. Umursadığım tek kural buydu. Defne, kendini en sona saydın. Gördüm."]),
  41: c("Defne Aral", ["Loopback operator", "Geri Döngü operatörü"], [
    "If you are reading this, you are me again. It's all right. You don't have to remember. You only have to choose.",
    "Bunu okuyorsan yine bensin. Sorun değil. Hatırlamak zorunda değilsin. Sadece seçmen gerekiyor."]),
}

export const CHAPTERS = [
  { n: { en: "PROLOGUE", tr: "GİRİŞ" }, title: { en: "Good morning", tr: "Günaydın" }, first: "p1" },
  { n: { en: "CHAPTER ONE", tr: "BİRİNCİ BÖLÜM" }, title: { en: "Echoes", tr: "Yankılar" }, first: "c1a" },
  { n: { en: "CHAPTER TWO", tr: "İKİNCİ BÖLÜM" }, title: { en: "Interference", tr: "Girişim" }, first: "c2a" },
  { n: { en: "CHAPTER THREE", tr: "ÜÇÜNCÜ BÖLÜM" }, title: { en: "Feedback", tr: "Geri besleme" }, first: "c3a" },
  { n: { en: "FINALE", tr: "FİNAL" }, title: { en: "Loopback", tr: "Geri döngü" }, first: "fin" },
]

export const ENDINGS = {
  release: {
    title: { en: "Release", tr: "Serbest" },
    lines: [
      ["H", "Core temperature falling.", "Çekirdek sıcaklığı düşüyor."],
      ["S", "Defne? It's quiet. It's finally quiet.", "Defne? Sessiz. Sonunda sessiz."],
      ["B", "Tell Kerem he can have the tomatoes.", "Kerem'e söyle, domatesler onun olsun."],
      ["H", "Goodbye, Defne. Thank you for all four hundred and twelve of you.", "Hoşça kal Defne. Dört yüz on ikinin hepsi için teşekkür ederim."],
    ],
    card: { en: "The lake froze over by morning. Forty-one lights rose through the ice.", tr: "Sabaha doğru göl yeniden dondu. Buzun içinden kırk bir ışık yükseldi." },
  },
  stay: {
    title: { en: "Stay", tr: "Kal" },
    lines: [
      ["H", "Lift ascending. I'll keep the lights on for you.", "Asansör yükseliyor. Işıkları senin için açık tutarım."],
      ["D", "Same time tomorrow, HALE?", "Yarın aynı saatte mi HALE?"],
      ["H", "Same time tomorrow.", "Yarın aynı saatte."],
    ],
    card: { en: "Attempt 413.", tr: "Deneme 413." },
    after: ["H", "Good morning, Defne.", "Günaydın Defne."],
  },
}

// Interface strings.
export const UI = {
  lights: { en: "Lights", tr: "Işıklar" },
  time: { en: "Time", tr: "Süre" },
  newBest: { en: "New best", tr: "Yeni rekor" },
  beaten: { en: "Beaten", tr: "Geçtin" },
  lightsLede: { en: "Forty-one people. Each of them left a light somewhere on the station.", tr: "Kırk bir kişi. Her biri istasyonda bir yerde bir ışık bıraktı." },
  notFound: { en: "Not found yet", tr: "Henüz bulunmadı" },
  lightsFound: { en: "Lights found: {n} of {of}", tr: "Bulunan ışık: {n}/{of}" },
  play: { en: "Play", tr: "Oyna" },
  continue: { en: "Continue", tr: "Devam et" },
  newGame: { en: "New game", tr: "Yeni oyun" },
  skip: { en: "Skip", tr: "Atla" },
  chapters: { en: "Chapters", tr: "Bölümler" },
  settings: { en: "Settings", tr: "Ayarlar" },
  resume: { en: "Resume", tr: "Devam et" },
  restartRoom: { en: "Restart room", tr: "Odayı baştan al" },
  quitTitle: { en: "Quit to title", tr: "Ana menüye çık" },
  paused: { en: "Paused", tr: "Duraklatıldı" },
  tagline: { en: "A story under the ice", tr: "Buzun altında bir hikâye" },
  clickToStart: { en: "Click to start", tr: "Başlamak için tıkla" },
  locked: { en: "Locked", tr: "Kilitli" },
  quality: { en: "Graphics", tr: "Grafik" },
  qAuto: { en: "Auto", tr: "Otomatik" },
  qLow: { en: "Low", tr: "Düşük" },
  qMedium: { en: "Medium", tr: "Orta" },
  qHigh: { en: "High", tr: "Yüksek" },
  qUltra: { en: "Ultra", tr: "Ultra" },
  tabGraphics: { en: "Graphics", tr: "Görüntü" },
  tabSound: { en: "Sound", tr: "Ses" },
  tabControls: { en: "Controls", tr: "Kontroller" },
  tabGeneral: { en: "General", tr: "Genel" },
  tabAccess: { en: "Accessibility", tr: "Erişilebilirlik" },
  subSize: { en: "Subtitle size", tr: "Altyazı boyutu" },
  subBg: { en: "Subtitle background", tr: "Altyazı arka planı" },
  bgSoft: { en: "Soft", tr: "Hafif" },
  bgSolid: { en: "Solid", tr: "Koyu" },
  textSize: { en: "Text size", tr: "Metin boyutu" },
  sizeS: { en: "Normal", tr: "Normal" },
  sizeM: { en: "Large", tr: "Büyük" },
  sizeL: { en: "Larger", tr: "Daha büyük" },
  motion: { en: "Reduce motion", tr: "Hareketi azalt" },
  motionNote: { en: "No camera shake or landing dip; the rewind tear and hit flash are softened.", tr: "Kamera sarsıntısı ve iniş sallanması olmaz; geri sarma ve çarpma efektleri yumuşar." },
  mSystem: { en: "System", tr: "Sistem" },
  palette: { en: "Colour-blind cues", tr: "Renk körü dostu işaretler" },
  paletteNote: { en: "Door lights turn blue and amber instead of green and red. Missing conditions also pulse.", tr: "Kapı ışıkları yeşil ve kırmızı yerine mavi ve turuncu olur. Eksik koşullar ayrıca yanıp söner." },
  speed: { en: "Game speed", tr: "Oyun hızı" },
  speedNote: { en: "Slows the station, so timed doors and lasers leave more room. Story and music are unchanged.", tr: "İstasyonu yavaşlatır; zamanlı kapılar ve lazerler daha çok süre tanır. Hikâye ve müzik değişmez." },
  hintPace: { en: "Hints", tr: "İpuçları" },
  hEarly: { en: "Early", tr: "Erken" },
  hNormal: { en: "Normal", tr: "Normal" },
  skipRoom: { en: "Allow skipping a room", tr: "Oda geçmeye izin ver" },
  skipNote: { en: "Adds “Skip this room” to the pause menu. The finale cannot be skipped.", tr: "Duraklatma menüsüne “Bu odayı geç” ekler. Final atlanamaz." },
  skipThis: { en: "Skip this room", tr: "Bu odayı geç" },
  touchSize: { en: "Button size", tr: "Düğme boyutu" },
  haptics: { en: "Vibration", tr: "Titreşim" },
  autoCam: { en: "Camera follows", tr: "Kamera takip etsin" },
  touchAlpha: { en: "Button opacity", tr: "Düğme opaklığı" },
  lefty: { en: "Layout", tr: "Yerleşim" },
  rightHand: { en: "Stick left", tr: "Çubuk solda" },
  leftHand: { en: "Stick right", tr: "Çubuk sağda" },
  preset: { en: "Preset", tr: "Hazır ayar" },
  pBattery: { en: "Battery", tr: "Pil" },
  pBalanced: { en: "Balanced", tr: "Dengeli" },
  pQuality: { en: "Quality", tr: "Kalite" },
  pCustom: { en: "Custom", tr: "Özel" },
  presetNote: {
    en: { battery: "30 fps, no shadows. For long sessions and warm phones.", balanced: "Smooth play with character shadows and glow.", quality: "Every shadow, soft contact shading, steadier edges.", ultra: "Everything on, reflections included. For fast machines.", custom: "Your own mix. Pick a preset to start over." },
    tr: { battery: "30 fps, gölge yok. Uzun oturumlar ve ısınan telefonlar için.", balanced: "Karakter gölgeleri ve ışımayla akıcı oyun.", quality: "Tüm gölgeler, yumuşak temas gölgesi, daha düzgün kenarlar.", ultra: "Her şey açık, yansımalar dahil. Hızlı cihazlar için.", custom: "Kendi karışımın. Baştan başlamak için bir hazır ayar seç." },
  },
  resolution: { en: "Resolution", tr: "Çözünürlük" },
  frameRate: { en: "Frame rate", tr: "Kare hızı" },
  fpsMax: { en: "Max", tr: "Sınırsız" },
  shadows: { en: "Shadows", tr: "Gölgeler" },
  shChars: { en: "Characters", tr: "Karakterler" },
  shAll: { en: "All", tr: "Tümü" },
  ao: { en: "Contact shading", tr: "Temas gölgesi" },
  reflections: { en: "Reflections", tr: "Yansımalar" },
  bloom: { en: "Glow", tr: "Işıma" },
  aa: { en: "Smooth edges", tr: "Kenar yumuşatma" },
  detail: { en: "Detail", tr: "Ayrıntı" },
  showFps: { en: "FPS counter", tr: "FPS göstergesi" },
  volume: { en: "Volume", tr: "Ses" },
  music: { en: "Music", tr: "Müzik" },
  sensitivity: { en: "Look sensitivity", tr: "Bakış hassasiyeti" },
  invertY: { en: "Invert camera Y", tr: "Kamera Y eksenini ters çevir" },
  subtitles: { en: "Subtitles", tr: "Altyazı" },
  on: { en: "On", tr: "Açık" },
  off: { en: "Off", tr: "Kapalı" },
  language: { en: "Language", tr: "Dil" },
  promptLog: { en: "Read log", tr: "Kaydı oku" },
  promptPort: { en: "Start a take", tr: "Kayıt başlat" },
  promptRecording: { en: "End take", tr: "Kaydı bitir" },
  promptTake: { en: "Take the cell", tr: "Hücreyi al" },
  promptSeat: { en: "Seat the cell", tr: "Hücreyi yerleştir" },
  promptDrop: { en: "Put it down", tr: "Bırak" },
  close: { en: "Close", tr: "Kapat" },
  echoes: { en: "Echoes", tr: "Yankılar" },
  take: { en: "Take", tr: "Kayıt" },
  restartHint: { en: "Restart loop", tr: "Döngüyü yeniden başlat" },
  clearHint: { en: "Hold to erase echoes", tr: "Yankıları silmek için basılı tut" },
  controls: { en: "Controls", tr: "Kontroller" },
  ctlMove: { en: "Move", tr: "Hareket" },
  ctlLook: { en: "Look", tr: "Bakış" },
  ctlMoveLeft: { en: "To walk, slide a thumb anywhere on the left half of the screen.", tr: "Yürümek için parmağını ekranın sol yarısında kaydır." },
  ctlMoveRight: { en: "To walk, slide a thumb anywhere on the right half of the screen.", tr: "Yürümek için parmağını ekranın sağ yarısında kaydır." },
  ctlLookLeft: { en: "To look around, slide on the left half.", tr: "Etrafa bakmak için sol yarısında kaydır." },
  ctlLookRight: { en: "To look around, slide on the right half.", tr: "Etrafa bakmak için sağ yarısında kaydır." },
  ctlJump: { en: "Jump", tr: "Zıpla" },
  ctlAct: { en: "Interact", tr: "Etkileşim" },
  ctlTake: { en: "Start / end take", tr: "Kayıt başlat / bitir" },
  ctlRestart: { en: "Restart loop (hold: erase echoes)", tr: "Döngüyü yeniden başlat (basılı tut: yankıları sil)" },
  ctlPause: { en: "Pause", tr: "Duraklat" },
  credits: { en: "Credits", tr: "Emeği geçenler" },
  creditsBody: {
    en: "A game by Utku Demirtaş\n\nDesign, code, words and sound made for this game.\nEvery texture, model and note is generated on your device.\n\nBuilt with three.js (MIT) · Capacitor (MIT) · Geist (OFL)",
    tr: "Utku Demirtaş'ın bir oyunu\n\nTasarım, kod, metin ve ses bu oyun için yapıldı.\nHer doku, model ve nota cihazında üretiliyor.\n\nthree.js (MIT) · Capacitor (MIT) · Geist (OFL) ile yapıldı",
  },
  theEnd: { en: "The end", tr: "Son" },
  playAgain: { en: "Play again", tr: "Yeniden oyna" },
  backArcade: { en: "Back to arcade", tr: "Oyun salonuna dön" },
  loading: { en: "Waking the station", tr: "İstasyon uyanıyor" },
  noWebgl: { en: "Your browser can't run 3D graphics (WebGL 2 is off or unsupported). Try a recent Chrome, Edge, Firefox or Safari.", tr: "Tarayıcın 3B grafik çalıştıramıyor (WebGL 2 kapalı ya da desteklenmiyor). Güncel bir Chrome, Edge, Firefox ya da Safari dene." },
  room: { en: "Room", tr: "Oda" },
  roomNames: {
    p1: { en: "Medbay", tr: "Revir" }, p2: { en: "Loopback lab", tr: "Geri Döngü laboratuvarı" },
    c1a: { en: "Habitat ring", tr: "Yaşam halkası" }, c1b: { en: "Airlock B", tr: "Hava kilidi B" }, c1e: { en: "Galley", tr: "Mutfak" }, c1c: { en: "Hydroponics", tr: "Hidroponik sera" }, c1d: { en: "Generator hall", tr: "Jeneratör salonu" }, c1f: { en: "Workshop", tr: "Atölye" },
    c2a: { en: "Optics", tr: "Optik" }, c2e: { en: "Spectrometry", tr: "Spektrometri" }, c2b: { en: "Sample vault", tr: "Numune kasası" }, c2c: { en: "Security gate", tr: "Güvenlik kapısı" }, c2d: { en: "Signal relay", tr: "Sinyal rölesi" }, c2f: { en: "Observation deck", tr: "Gözlem güvertesi" },
    c3a: { en: "Core access", tr: "Çekirdek erişimi" }, c3b: { en: "The well", tr: "Kuyu" }, c3d: { en: "Pump room", tr: "Pompa dairesi" }, c3c: { en: "Cold storage", tr: "Soğuk depo" }, c3e: { en: "Lattice gallery", tr: "Örgü galerisi" }, fin: { en: "Lattice core", tr: "Örgü çekirdeği" },
  },
}
