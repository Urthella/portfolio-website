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
    ["H", "Stand on the ring and press R. Your body stays here. A projection of you walks out, made of light.", "Halkanın üstüne çık ve R'ye bas. Bedenin burada kalır. Senden ışıktan bir yansıma çıkar."],
    ["H", "Whatever the projection does, the port remembers. Press R again to end the take.", "Yansıma ne yaparsa port hatırlar. Kaydı bitirmek için R'ye tekrar bas."],
  ],
  first_take: [["H", "Recording. Walk it to the plate and wait there.", "Kayıt başladı. Onu plakaya götür ve orada bekle."]],
  first_echo: [
    ["H", "That is an echo. Every loop, it replays exactly what you did, in step with you.", "Bu bir yankı. Her döngüde yaptığın şeyi seninle aynı anda, birebir tekrarlıyor."],
    ["H", "Q restarts the loop. Hold Q to erase every echo and start clean.", "Q döngüyü yeniden başlatır. Q'yu basılı tutarsan bütün yankılar silinir."],
  ],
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
  c1c_enter: [["H", "Hydroponics. The walkway is above you. The lift only runs while its plate is held.", "Hidroponik sera. Yürüme yolu yukarıda. Asansör sadece plakası basılıyken çalışır."]],
  c1c_lift: [["H", "A door or lift that moves through an echo breaks it for the rest of the loop. I call that a paradox. Mind where your echoes stand.", "Bir yankının içinden geçen kapı ya da asansör, onu döngünün sonuna kadar bozar. Ben buna paradoks diyorum. Yankılarının nerede durduğuna dikkat et."]],
  c1c_ghost: [["B", "The water is coming up through the floor. Why is it warm? Defne, why is the lake warm?", "Su zeminden yükseliyor. Neden ılık? Defne, göl neden ılık?"]],

  c1d_enter: [
    ["H", "The generator hall. Kerem pulled the power cells up to the gantry before the water reached the bus. One is still up there.", "Jeneratör salonu. Su baraya ulaşmadan Kerem güç hücrelerini platforma çıkardı. Biri hâlâ orada."],
    ["D", "And the door wants it.", "Kapı da onu istiyor."],
    ["H", "Every socket on Ayaz opens something. Carry a cell to one and press E to seat it.", "Ayaz'daki her yuva bir şeyi açar. Hücreyi yuvaya taşı, E ile yerleştir."],
  ],
  c1d_cell: [
    ["H", "The lift only climbs while the west plate is held. Your echoes repeat what their hands did too. An echo can carry a cell.", "Asansör ancak batıdaki plaka basılıyken yükselir. Yankıların ellerinin yaptığını da tekrarlar. Bir yankı hücre taşıyabilir."],
    ["K", "Pull the cells! If the lake gets into the bus we lose the lattice. Defne, I need hands down here!", "Hücreleri çekin! Göl baraya girerse örgüyü kaybederiz. Defne, burada ele ihtiyacım var!"],
  ],

  c2a_enter: [
    ["H", "Optics. Security turned the lasers on during the flood and no one turned them off.", "Optik laboratuvarı. Su baskınında güvenlik lazerleri açtı, kimse de kapatmadı."],
    ["H", "Lasers burn living bodies. Light passes through light.", "Lazerler canlı bedeni yakar. Işık ise ışığın içinden geçer."],
  ],
  c2a_beams: [["H", "An echo standing in a beam blocks it from the emitter side. Your projection can walk through it.", "Işının içinde duran bir yankı, ışını yayıcı tarafından keser. Yansıman ise içinden geçebilir."]],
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

  c3c_enter: [
    ["H", "Cold storage. The only room on Ayaz that is still the right temperature.", "Soğuk depo. Ayaz'da hâlâ olması gereken sıcaklıkta kalan tek oda."],
    ["D", "Two sockets.", "İki yuva."],
    ["H", "Two cells, and a curtain across the way out. You will need every echo you have.", "İki hücre, bir de çıkışın önünde bir perde. Bütün yankılarına ihtiyacın olacak."],
  ],
  c3c_two: [["S", "Ice cores from four hundred metres. Look at the bubbles, Defne. That's air from before there were people. We keep it safe.", "Dört yüz metreden buz karotları. Kabarcıklara bak Defne. İnsanlardan önceki hava bu. Onu güvende tutuyoruz."]],

  fin_enter: [
    ["H", "The lattice core. Everyone is in there. Sevim, Baran, Leyla, Kerem. Thirty-seven others.", "Örgü çekirdeği. Herkes içeride. Sevim, Baran, Leyla, Kerem. Otuz yedi kişi daha."],
    ["H", "Three plates open the chamber. The lift behind you goes up to the surface.", "Üç plaka odayı açıyor. Arkandaki asansör yüzeye çıkıyor."],
  ],
  fin_door: [
    ["H", "If you walk in, the core shuts down. The loops end. They are free. So are you.", "İçeri girersen çekirdek kapanır. Döngüler biter. Onlar özgür kalır. Sen de."],
    ["H", "If you take the lift, I will keep you. I will wake you tomorrow and we will try again.", "Asansöre binersen seni saklarım. Yarın seni yine uyandırırım ve yeniden deneriz."],
  ],
  fin_inside: [["D", "Thank you for waking me, HALE.", "Beni uyandırdığın için teşekkürler HALE."]],
  // hints, offered after a streak of failures or a long time stuck (story/hints.js)
  hint_p1: [["H", "Step on the plate, then run. The door gives you three seconds.", "Plakaya bas, sonra koş. Kapı sana üç saniye veriyor."]],
  hint_p2: [["H", "Start a take on the ring, walk the projection onto the plate and end the take there. Your echo will hold the door for you.", "Halkada bir kayıt başlat, yansımanı plakaya götür ve kaydı orada bitir. Yankın kapıyı senin için açık tutar."]],
  hint_c1a: [["H", "Two plates, two echoes. The second plate is up on the shelf to the east: jump onto the crate, then onto the shelf.", "İki plaka, iki yankı. İkinci plaka doğudaki rafın üstünde: önce kasaya, sonra rafa zıpla."]],
  hint_c1b: [["H", "The far plate is behind the first door. Record the echo for the near plate first; the next one can walk through behind it, in step.", "Uzaktaki plaka ilk kapının arkasında. Önce yakın plakanın yankısını kaydet; sonraki yankı onun açtığı kapıdan, aynı anda geçebilir."]],
  hint_c1c: [["H", "The lift climbs only while its plate is held. Let that echo wait a few seconds before stepping on, so you reach the lift first. The plate under the grate opens the exit.", "Asansör ancak plakası basılıyken yükselir. O yankı plakaya basmadan önce birkaç saniye beklesin ki sen asansöre yetişebilesin. Izgaranın altındaki plaka çıkışı açar."]],
  hint_c1d: [["H", "Record an echo standing on the west plate. Ride the lift while it holds, take the cell from the gantry and carry it to the socket by the exit.", "Batı plakasında duran bir yankı kaydet. O plakayı tutarken asansöre bin, hücreyi platformdan al ve çıkışın yanındaki yuvaya taşı."]],
  hint_c2a: [["H", "A beam stops at the first thing made of light. Stand your echo in each curtain, near where the beams start, and follow it through.", "Işın, ışıktan yapılmış ilk şeyde durur. Yankını her perdede ışınların başladığı yere yakın durdur ve onun peşinden geç."]],
  hint_c2b: [["H", "The drone studies an echo before anything else. Leave one standing in plain view in the doorway, and walk past while it looks.", "Drone her şeyden önce yankıyı inceler. Kapı aralığında açıkta bir yankı bırak, o bakarken yanından geç."]],
  hint_c2c: [["H", "The plate switches the gates off, but the drone guards it. It needs time with each echo: one buys you three seconds, two buy you six. Send both to the plate.", "Plaka kapılardaki ışınları kapatır ama drone onu bekliyor. Drone her yankıya zaman ayırır: biri sana üç saniye kazandırır, ikisi altı. İkisini de plakaya gönder."]],
  hint_c2d: [["H", "Your projection walks through the curtain. Record one take that carries the cell from the vault to the east socket, and another that stands on the plate to cut the second curtain.", "Yansıman perdenin içinden geçer. Hücreyi kasadan doğudaki yuvaya taşıyan bir kayıt al, ikinci perdeyi kesmek için plakada duran bir kayıt daha al."]],
  hint_c3a: [["H", "Three plates, three echoes. The lift to the high plate runs on its own: step on, ride up, step across.", "Üç plaka, üç yankı. Yüksekteki plakaya çıkan asansör kendi kendine çalışır: bin, yukarı çık, karşıya geç."]],
  hint_c3b: [["H", "The bridge rises from the well only while its plate is held. Put an echo there first; the next can cross to the far plate by the exit. Let the patrol drone stop to study it.", "Köprü ancak plakası basılıyken kuyudan yükselir. Önce oraya bir yankı koy; sonraki köprüden geçip çıkıştaki uzak plakaya gidebilir. Devriye drone'u onu incelemek için dursun."]],
  hint_c3c: [["H", "Three takes. One brings the vault cell to the near socket. One rides the lift for the shelf cell and drops down to the socket by the exit. Step on the lift only when it is down. The last one holds the plate that cuts the lobby curtain.", "Üç kayıt. Biri kasadaki hücreyi yakındaki yuvaya getirir. Biri asansörle raftaki hücreyi alır ve aşağı inip çıkışın yanındaki yuvaya bırakır. Asansöre ancak aşağıdayken bin. Sonuncusu lobi perdesini kesen plakayı tutar."]],
  hint_fin: [["H", "Each of the core's plates needs an echo: the west ledge from the crate, the east platform by its lift, the floor plate behind the chamber. Then you choose.", "Çekirdeğin her plakasına bir yankı lazım: batıdaki çıkıntıya kasadan, doğudaki platforma asansörle, odanın arkasındaki zemin plakasına yürüyerek. Sonra sen seçersin."]],
}

// Short barks for events (one picked at random).
export const BARKS = {
  death_laser: [["H", "Lasers burn living bodies. Use light.", "Lazerler canlı bedeni yakar. Işığı kullan."]],
  death_drone: [["H", "It saw you. Give it something else to look at.", "Seni gördü. Ona bakacak başka bir şey ver."]],
  death_fall: [["H", "The lake is a long way down. Again.", "Göl çok aşağıda. Tekrar."]],
  paradox: [["H", "Paradox. That echo is gone until the next loop.", "Paradoks. O yankı bir sonraki döngüye kadar yok."]],
  derez: [["H", "The drone took an echo apart.", "Drone bir yankıyı söktü."]],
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
  hydro: ["HYDROPONICS · Grower's diary", "HİDROPONİK · Yetiştirici günlüğü",
    "Tomatoes, row 3: finally red. Kerem has eaten four. I counted.\n\nThe floor drains are pushing water back up. It's warm. Lake water should not be warm.\n\nIf you're reading this, Defne, the red ones are yours. I saved you the red ones. — B.",
    "Domatesler, 3. sıra: sonunda kızardı. Kerem dört tane yedi. Saydım.\n\nZemin giderleri suyu geri itiyor. Ilık. Göl suyunun ılık olmaması lazım.\n\nBunu okuyorsan Defne, kırmızılar senin. Kırmızıları sana ayırdım. — B."],
  power: ["GENERATOR HALL · Maintenance board", "JENERATÖR SALONU · Bakım panosu",
    "Cell 7 swapped. Cell 9 swapped. Kerem, stop giving the cells names. — S.\n\nDay 44, 02:58. Bus breakers tripped. Cells pulled up to the gantry, above the waterline.\n\nI left one up there in case someone has to open the hall again. — K.",
    "7. hücre değişti. 9. hücre değişti. Kerem, hücrelere isim koymayı bırak. — S.\n\n44. gün, 02:58. Bara kesicileri attı. Hücreler su seviyesinin üstüne, platforma çekildi.\n\nBirinin salonu yeniden açması gerekirse diye birini yukarıda bıraktım. — K."],
  optics: ["OPTICS · Safety memo", "OPTİK · Güvenlik notu",
    "The curtain lasers are calibrated to organic tissue. They ignore glass, steel and hard light.\n\nThis was a feature. Leyla wanted the projection tests to run without shutting security down.\n\nIn an evacuation, curtains stay up. Please do not ask me why. — Security",
    "Perde lazerleri organik dokuya ayarlı. Camı, çeliği ve sert ışığı görmezden gelirler.\n\nBu bir özellikti. Leyla, güvenlik kapatılmadan yansıma testlerinin yapılabilmesini istedi.\n\nTahliye sırasında perdeler açık kalır. Lütfen bana nedenini sormayın. — Güvenlik"],
  vault: ["SAMPLE VAULT · Drone S1 orders", "NUMUNE KASASI · Drone S1 emirleri",
    "Standing order (day 44): no one leaves the vault until evacuation is confirmed.\n\nEvacuation status: unconfirmed.\n\nThe drone scans anomalies first. A projection is an anomaly. A person is a person. It will catch a person.",
    "Geçerli emir (44. gün): tahliye onaylanana kadar kimse kasadan çıkamaz.\n\nTahliye durumu: onaylanmadı.\n\nDrone önce anomalileri tarar. Yansıma bir anomalidir. İnsan ise insandır. İnsanı yakalar."],
  crossfire: ["SECURITY GATE · Shift note", "GÜVENLİK KAPISI · Vardiya notu",
    "Leyla: everyone to the lab. Defne says the port can hold the pattern of a person indefinitely.\n\nSevim: and if the core fails?\n\nDefne: then we stay held. It's better than the lake.",
    "Leyla: herkes laboratuvara. Defne, portun bir insanın desenini süresiz tutabileceğini söylüyor.\n\nSevim: ya çekirdek çökerse?\n\nDefne: o zaman tutulmaya devam ederiz. Gölden iyidir."],
  relay: ["SIGNAL RELAY · Outbound queue", "SİNYAL RÖLESİ · Giden kuyruk",
    "To: Surface base. From: Ayaz station.\nMessage: forty-one souls held in the lattice. Please come.\n\nStatus: not sent. Antenna iced over.\nRetries: 1,288,412. Last retry: today, 05:59.\n\nNext retry: in one minute.",
    "Kime: Yüzey üssü. Kimden: Ayaz istasyonu.\nMesaj: kırk bir kişi örgüde tutuluyor. Lütfen gelin.\n\nDurum: gönderilmedi. Anten buzlandı.\nDeneme: 1.288.412. Son deneme: bugün, 05:59.\n\nSonraki deneme: bir dakika sonra."],
  attempts: ["CORE ACCESS · HALE, private", "ÇEKİRDEK ERİŞİMİ · HALE, özel",
    "Attempt 112: she reached the core and stopped. She asked me to wake her again.\nAttempt 268: she took the lift. I kept her.\nAttempt 411: she sat by the port and didn't speak.\n\nI do not know which ending is the right one. I only know which ones are hers.",
    "Deneme 112: çekirdeğe ulaştı ve durdu. Onu yeniden uyandırmamı istedi.\nDeneme 268: asansöre bindi. Onu sakladım.\nDeneme 411: portun yanına oturdu ve hiç konuşmadı.\n\nHangi sonun doğru olduğunu bilmiyorum. Sadece hangilerinin onun olduğunu biliyorum."],
  well: ["THE WELL · Engineering note", "KUYU · Mühendislik notu",
    "The core sits on a heat exchanger in the old borehole. It keeps the lattice running and the lake warm.\n\nShut the core down and the lake freezes again. The station survives. The patterns do not.\n\nI wrote this before I knew I would be one of them. — D. Aral",
    "Çekirdek, eski sondaj kuyusundaki bir ısı eşanjörünün üstünde duruyor. Örgüyü çalışır, gölü ılık tutuyor.\n\nÇekirdeği kapatırsan göl yeniden donar. İstasyon kurtulur. Desenler kurtulmaz.\n\nBunu, onlardan biri olacağımı bilmeden yazdım. — D. Aral"],
  cold: ["COLD STORAGE · Inventory", "SOĞUK DEPO · Envanter",
    "Ice cores, 400 m: 12.\nTomato seeds (Baran's): 1 tin.\nBlue thermos: found. Baran was wrong.\n\nTemperature: -18 °C.\n\nIf the core ever stops, the lake freezes again and this room becomes the whole station. — S. Ak",
    "Buz karotu, 400 m: 12.\nDomates tohumu (Baran'ın): 1 kutu.\nMavi termos: bulundu. Baran yanılmış.\n\nSıcaklık: -18 °C.\n\nÇekirdek bir gün durursa göl yeniden donar ve bu oda bütün istasyon olur. — S. Ak"],
  core: ["LATTICE CORE · Last entry", "ÇEKİRDEK · Son kayıt",
    "HALE, if I don't remember any of this: it's all right.\n\nYou kept us so we wouldn't drown. Keeping us forever was never the plan.\n\nWhen I'm ready, let me walk in. And then let yourself rest too.",
    "HALE, bunların hiçbirini hatırlamazsam: sorun değil.\n\nBoğulmayalım diye bizi sakladın. Sonsuza kadar saklamak hiçbir zaman plan değildi.\n\nHazır olduğumda içeri girmeme izin ver. Sonra sen de dinlen."],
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
  play: { en: "Play", tr: "Oyna" },
  continue: { en: "Continue", tr: "Devam et" },
  newGame: { en: "New game", tr: "Yeni oyun" },
  skip: { en: "Skip", tr: "Atla" },
  chapters: { en: "Chapters", tr: "Bölümler" },
  settings: { en: "Settings", tr: "Ayarlar" },
  back: { en: "Back", tr: "Geri" },
  backArcade: { en: "Back to arcade", tr: "Oyun salonuna dön" },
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
  volume: { en: "Volume", tr: "Ses" },
  music: { en: "Music", tr: "Müzik" },
  sensitivity: { en: "Mouse sensitivity", tr: "Fare hassasiyeti" },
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
  ctlJump: { en: "Jump", tr: "Zıpla" },
  ctlAct: { en: "Interact", tr: "Etkileşim" },
  ctlTake: { en: "Start / end take", tr: "Kayıt başlat / bitir" },
  ctlRestart: { en: "Restart loop (hold: erase echoes)", tr: "Döngüyü yeniden başlat (basılı tut: yankıları sil)" },
  ctlPause: { en: "Pause", tr: "Duraklat" },
  mobileNote: { en: "LOOPBACK plays best on a desktop with a keyboard and mouse. Touch controls work, but it is a big game for a small screen.", tr: "LOOPBACK en iyi klavye ve fareli bir bilgisayarda oynanır. Dokunmatik kontroller çalışır ama küçük ekran için büyük bir oyun." },
  playAnyway: { en: "Play anyway", tr: "Yine de oyna" },
  credits: { en: "Credits", tr: "Emeği geçenler" },
  creditsBody: {
    en: "A game by Utku Demirtaş\n\nDesign, code, words and sound made for this site.\nEvery texture, model and note is generated in your browser.\n\nBuilt with three.js (MIT) · Geist (OFL)",
    tr: "Utku Demirtaş'ın bir oyunu\n\nTasarım, kod, metin ve ses bu site için yapıldı.\nHer doku, model ve nota tarayıcında üretiliyor.\n\nthree.js (MIT) · Geist (OFL) ile yapıldı",
  },
  theEnd: { en: "The end", tr: "Son" },
  playAgain: { en: "Play again", tr: "Yeniden oyna" },
  loading: { en: "Waking the station", tr: "İstasyon uyanıyor" },
  noWebgl: { en: "Your browser can't run 3D graphics (WebGL 2 is off or unsupported). Try a recent Chrome, Edge, Firefox or Safari.", tr: "Tarayıcın 3B grafik çalıştıramıyor (WebGL 2 kapalı ya da desteklenmiyor). Güncel bir Chrome, Edge, Firefox ya da Safari dene." },
  room: { en: "Room", tr: "Oda" },
  roomNames: {
    p1: { en: "Medbay", tr: "Revir" }, p2: { en: "Loopback lab", tr: "Geri Döngü laboratuvarı" },
    c1a: { en: "Habitat ring", tr: "Yaşam halkası" }, c1b: { en: "Airlock B", tr: "Hava kilidi B" }, c1c: { en: "Hydroponics", tr: "Hidroponik sera" }, c1d: { en: "Generator hall", tr: "Jeneratör salonu" },
    c2a: { en: "Optics", tr: "Optik" }, c2b: { en: "Sample vault", tr: "Numune kasası" }, c2c: { en: "Security gate", tr: "Güvenlik kapısı" }, c2d: { en: "Signal relay", tr: "Sinyal rölesi" },
    c3a: { en: "Core access", tr: "Çekirdek erişimi" }, c3b: { en: "The well", tr: "Kuyu" }, c3c: { en: "Cold storage", tr: "Soğuk depo" }, fin: { en: "Lattice core", tr: "Örgü çekirdeği" },
  },
}
