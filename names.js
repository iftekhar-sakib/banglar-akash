'use strict';
/*
 * Bangla names, stories and places.
 * Constellation names follow the list on Bangla Wikipedia; star names follow
 * Bangla Wikipedia and the traditional nakshatra list.
 */
const NAMES = {
  constellations: {
    And: 'ধ্রুবমাতা', Ant: 'বায়ুযন্ত্র', Aps: 'ধূম্রাট', Aqr: 'কুম্ভ', Aql: 'ঈগল', Ara: 'বেদী', Ari: 'মেষ', Aur: 'ব্রহ্মা', Boo: 'ভূতেশ',
    Cae: 'বায়ুচাপক', Cam: 'চিত্রক্রমেল', Cnc: 'কর্কট', CVn: 'সারমেয়', CMa: 'মৃগব্যাধ', CMi: 'শুনী', Cap: 'মকর', Car: 'ক্যারিনা', Cas: 'কাশ্যপেয়',
    Cen: 'মহিষাসুর', Cep: 'শেফালী', Cet: 'তিমি', Cha: 'কৃকলাস', Cir: 'বৃত্ত', Col: 'কপোত', Com: 'রাজকেশ', CrA: 'দক্ষিণ কিরীট', CrB: 'উত্তর কিরীট',
    Crv: 'করতল', Crt: 'কাংস্য', Cru: 'ত্রিশঙ্কু', Cyg: 'বক', Del: 'শ্রবিষ্ঠা', Dor: 'সুবর্ণাশ্রম', Dra: 'তক্ষক', Equ: 'অশ্বতর', Eri: 'যামী', For: 'যজ্ঞকুণ্ড',
    Gem: 'মিথুন', Gru: 'সারস', Her: 'হারকিউলিস', Hor: 'ঘটিকা', Hya: 'হ্রদসর্প', Hyi: 'হ্রদ', Ind: 'সিন্ধু', Lac: 'গোধা', Leo: 'সিংহ', LMi: 'লঘু সিংহ',
    Lep: 'শশক', Lib: 'তুলা', Lup: 'শার্দূল', Lyn: 'বনমার্জার', Lyr: 'বীণা', Men: 'মেনসা', Mic: 'অণুবীক্ষণ', Mon: 'একশৃঙ্গী', Mus: 'মক্ষিকা', Nor: 'মানদণ্ড',
    Oct: 'অষ্টাংশ', Oph: 'সর্পধারী', Ori: 'কালপুরুষ', Pav: 'ময়ূর', Peg: 'পক্ষীরাজ', Per: 'পরশু', Phe: 'সম্পাতি', Pic: 'চিত্রপট', Psc: 'মীন', PsA: 'দক্ষিণ মীন',
    Pup: 'পাপিস', Pyx: 'পিক্সিস', Ret: 'আড়ক', Sge: 'বাণ', Sgr: 'ধনু', Sco: 'বৃশ্চিক', Scl: 'ভাস্কর', Sct: 'ঢাল', Ser: 'সর্প', Sex: 'ষষ্ঠাংশ', Tau: 'বৃষ',
    Tel: 'দূরবীক্ষণ', Tri: 'ত্রিকোণ', TrA: 'দক্ষিণ ত্রিকোণ', Tuc: 'টুকানা', UMa: 'সপ্তর্ষি', UMi: 'লঘু সপ্তর্ষি', Vel: 'ভেলা', Vir: 'কন্যা', Vol: 'পতত্রীমীন', Vul: 'শৃগাল'
  },
  // By Hipparcos catalogue number.
  stars: {
    32349: 'লুব্ধক', 30438: 'অগস্ত্য', 69673: 'স্বাতী', 91262: 'অভিজিৎ', 24608: 'ব্রহ্মহৃদয়', 24436: 'বাণরাজা', 37279: 'প্রোসিয়ন', 7588: 'নদীমুখ',
    27989: 'আর্দ্রা', 97649: 'শ্রবণা', 21421: 'রোহিণী', 80763: 'জ্যেষ্ঠা', 65474: 'চিত্রা', 37826: 'পোলাক্স', 36850: 'ক্যাস্টর', 113368: 'মৎস্যমুখ',
    102098: 'ডেনেব', 49669: 'মঘা', 11767: 'ধ্রুবতারা', 25336: 'কার্তিকেয়', 27366: 'কার্তবীর্য', 26311: 'অনিরুদ্ধ', 26727: 'ঊষা', 25930: 'চিত্রলেখা',
    26207: 'মৃগশিরা', 54061: 'ক্রতু', 53910: 'পুলহ', 58001: 'পুলস্ত্য', 59774: 'অত্রি', 62956: 'অঙ্গিরা', 65378: 'বশিষ্ঠ', 67301: 'মরীচি', 65477: 'অরুন্ধতী',
    57632: 'উত্তর ফাল্গুনী', 85927: 'মূলা', 8903: 'অশ্বিনী', 71683: 'আলফা সেন্টরাই', 68702: 'হাদার', 60718: 'অ্যাক্রাক্স', 62434: 'মিমোসা', 14576: 'অ্যালগল', 46390: 'আলফার্ড'
  },
  // Approximate distance in light years.
  distance: {
    32349: 8.6, 30438: 310, 69673: 37, 91262: 25, 24608: 43, 24436: 860, 37279: 11.5, 7588: 139, 27989: 550, 97649: 17, 21421: 65, 80763: 550,
    65474: 250, 37826: 34, 36850: 51, 113368: 25, 49669: 79, 11767: 430, 71683: 4.4, 65378: 83, 65477: 82, 57632: 36, 14576: 90
  },
  bodies: {
    Sun: ['সূর্য', 'Sun'], Moon: ['চাঁদ', 'Moon'], Mercury: ['বুধ', 'Mercury'], Venus: ['শুক্র', 'Venus'],
    Mars: ['মঙ্গল', 'Mars'], Jupiter: ['বৃহস্পতি', 'Jupiter'], Saturn: ['শনি', 'Saturn']
  },
  // id: [Bangla, English, RA, Dec, size in degrees, magnitude]
  deep: {
    M45: ['কৃত্তিকা', 'Pleiades', 56.75, 24.12, 1.6, 1.6],
    M42: ['কালপুরুষ নীহারিকা', 'Orion Nebula', 83.82, -5.39, 1, 4],
    M31: ['অ্যান্ড্রোমিডা ছায়াপথ', 'Andromeda Galaxy', 10.68, 41.27, 2.4, 3.4],
    M44: ['পুষ্যার তারাগুচ্ছ', 'Beehive Cluster', 130.1, 19.67, 1.4, 3.7],
    GC: ['ছায়াপথের কেন্দ্র', 'Centre of the Milky Way', 266.42, -29.01, 3, 4.5]
  },
  months: ['বৈশাখ', 'জ্যৈষ্ঠ', 'আষাঢ়', 'শ্রাবণ', 'ভাদ্র', 'আশ্বিন', 'কার্তিক', 'অগ্রহায়ণ', 'পৌষ', 'মাঘ', 'ফাল্গুন', 'চৈত্র'],
  monthsEn: ['Boishakh', 'Joishtho', 'Asharh', 'Srabon', 'Bhadro', 'Ashwin', 'Kartik', 'Ogrohayon', 'Poush', 'Magh', 'Falgun', 'Choitro'],
  // The nakshatra each Bangla month is named after, and where to look for it.
  monthStar: [
    ['বিশাখা', 'Vishakha', 'cLib'], ['জ্যেষ্ঠা', 'Jyeshtha', 's80763'], ['পূর্বাষাঢ়া', 'Purva Ashadha', 'cSgr'], ['শ্রবণা', 'Shravana', 's97649'],
    ['পূর্ব ভাদ্রপদ', 'Purva Bhadrapada', 'cPeg'], ['অশ্বিনী', 'Ashvini', 's8903'], ['কৃত্তিকা', 'Krittika', 'dM45'], ['মৃগশিরা', 'Mrigashira', 's26207'],
    ['পুষ্যা', 'Pushya', 'dM44'], ['মঘা', 'Magha', 's49669'], ['পূর্ব ফাল্গুনী', 'Purva Phalguni', 'cLeo'], ['চিত্রা', 'Chitra', 's65474']
  ],
  // Best sights first: used for the nightly guide.
  showpieces: ['cOri', 's32349', 'dM45', 'cUMa', 'cSco', 'cLeo', 's69673', 's91262', 'cCas', 'cSgr', 's21421', 's65474', 'cGem', 'cCyg', 's30438', 'cPeg', 's97649', 'cCru', 's24608', 's113368', 's49669'],

  stories: {
    cOri: ['আকাশের সবচেয়ে সহজে চেনা মূর্তি। পাশাপাশি তিনটা তারা, চিত্রলেখা, অনিরুদ্ধ আর ঊষা, মিলে কোমরের বেল্ট। বেল্ট ধরে নিচের দিকে গেলে লুব্ধক, উপরের দিকে গেলে রোহিণী।', 'The easiest figure to recognise. Three stars in a row form the belt. Follow the belt one way to reach Sirius and the other way to reach Aldebaran.'],
    s32349: ['রাতের আকাশের সবচেয়ে উজ্জ্বল তারা। লুব্ধক মানে শিকারি। দিগন্তের কাছে থাকলে বাতাসের কাঁপনে লাল, নীল, সবুজ রঙে ঝিকমিক করে।', 'The brightest star in the night sky. Its Bangla name means "hunter". Near the horizon, moving air makes it flash red, blue and green.'],
    dM45: ['ছোট্ট একগুচ্ছ তারা, খালি চোখে সাধারণত ছয়টা দেখা যায়। গল্পে এরা কার্তিকের ছয় ধাত্রী মা। কার্তিক মাসের নাম এই কৃত্তিকা থেকেই।', 'A tiny cluster in which most people see six stars. In legend they are the six foster mothers of Kartik, and the month of Kartik is named after them.'],
    cUMa: ['সাত ঋষির নামে সাতটা তারা, দেখতে বড় চামচের মতো। চামচের মাথার দুই তারা, পুলহ থেকে ক্রতু, সোজা টেনে গেলে ধ্রুবতারা পাবে।', 'Seven stars named after seven sages, shaped like a big ladle. Draw a line through the two stars at the front of the bowl to find the North Star.'],
    s65477: ['বশিষ্ঠের একদম পাশে ছোট তারাটা তাঁর স্ত্রী অরুন্ধতী। আগে চোখের জোর পরীক্ষা করতে এই জোড়া দেখা হতো। বিয়ের আচারেও নতুন দম্পতিকে এই দুই তারা দেখানোর রীতি আছে।', 'The faint star beside Vashistha is his wife, Arundhati. The pair was a traditional eyesight test, and showing them to newlyweds is part of some wedding customs.'],
    s65378: ['সপ্তর্ষির হাতলের মাঝের তারা। ভালো করে তাকালে পাশে ছোট একটা তারা দেখবে: অরুন্ধতী।', 'The middle star of the ladle\'s handle. Look closely for the small star beside it: Arundhati.'],
    s11767: ['সারা রাত প্রায় এক জায়গায় থাকে, বাকি আকাশ একে ঘিরে ঘোরে। এর দিকে মুখ করলে তুমি উত্তরে তাকিয়ে আছ। গল্পে বালক ধ্রুব কঠিন সাধনায় এই অটল আসন পেয়েছিল।', 'It stays almost still all night while the sky turns around it. Face it and you face north. In legend, the boy Dhruva earned this fixed seat through devotion.'],
    s69673: ['কমলা রঙের উজ্জ্বল তারা। লোককথায় আছে, স্বাতী নক্ষত্রের বৃষ্টির ফোঁটা ঝিনুকে পড়লে মুক্তা হয়। সপ্তর্ষির হাতলের বাঁক ধরে এগোলে একে পাবে।', 'A bright orange star. Folklore says that a raindrop falling into an oyster under Swati becomes a pearl. Follow the curve of the ladle\'s handle to find it.'],
    s21421: ['বৃষের লাল চোখ। গল্পে সাতাশ নক্ষত্র চাঁদের স্ত্রী, আর রোহিণী তাঁর সবচেয়ে প্রিয়।', 'The red eye of the Bull. In legend the 27 nakshatras are the wives of the Moon, and Rohini is his favourite.'],
    s80763: ['বৃশ্চিকের বুকে লাল দানব তারা। এত বড় যে সূর্যের জায়গায় বসালে মঙ্গলের কক্ষপথও ভেতরে চলে যেত। জ্যৈষ্ঠ মাসের নাম এর থেকে।', 'A red supergiant at the heart of the Scorpion. Put in place of the Sun, it would reach past the orbit of Mars. The month of Joishtho takes its name.'],
    cSco: ['সত্যিকারের বিছার মতো দেখতে: লাল বুক, বাঁকানো লেজ আর হুল। গ্রীষ্ম আর বর্ষার রাতে দক্ষিণ আকাশে দেখো।', 'It really looks like a scorpion, with a red heart, a curved tail and a sting. Look south on summer nights.'],
    cLeo: ['উল্টো প্রশ্নবোধক চিহ্নের মতো অংশটা সিংহের কেশর, তার নিচের উজ্জ্বল তারা মঘা।', 'The backwards question mark is the Lion\'s mane, with bright Regulus at its foot.'],
    s49669: ['সিংহের হৃদয়। মাঘ মাসের নাম এসেছে মঘা থেকে, কারণ এই মাসের পূর্ণিমায় চাঁদ থাকে এর কাছে।', 'The heart of the Lion. The month of Magh is named after it, because the full Moon of that month is close by.'],
    s65474: ['কন্যার উজ্জ্বল নীলাভ তারা। চৈত্র মাসের নাম চিত্রা থেকে।', 'The bright bluish star of the Maiden. The month of Choitro is named after Chitra.'],
    s91262: ['গ্রীষ্ম আর শরতের আকাশের নীলচে সাদা রত্ন। আজ থেকে প্রায় ১২,০০০ বছর পরে এটাই হবে উত্তর দিকের তারা।', 'A blue-white jewel of summer and autumn. In about 12,000 years it will be the pole star.'],
    s97649: ['ঈগলের উজ্জ্বল তারা, শ্রাবণ মাসের নাম এর থেকে। এত জোরে ঘোরে যে এক পাক দিতে নয় ঘণ্টার মতো লাগে।', 'The bright star of the Eagle, which gave Srabon its name. It spins so fast that one turn takes about nine hours.'],
    s30438: ['রাতের দ্বিতীয় উজ্জ্বলতম তারা, ঋষি অগস্ত্যের নামে। বাংলাদেশ থেকে শীতের রাতে দক্ষিণ দিগন্তের কাছে দেখা যায়। ইউরোপের বেশির ভাগ জায়গা থেকে দেখাই যায় না!', 'The second brightest star, named after the sage Agastya. From Bangladesh it appears low in the south on winter nights. Most of Europe never sees it.'],
    s27989: ['কালপুরুষের কাঁধে লাল তারা। জীবনের শেষ পর্যায়ে আছে, একদিন সুপারনোভা হয়ে বিস্ফোরিত হবে। সেটা আজও হতে পারে, এক লাখ বছর পরেও হতে পারে।', 'The red star on Orion\'s shoulder. It is near the end of its life and will one day explode as a supernova, perhaps in 100,000 years.'],
    s24436: ['কালপুরুষের পায়ের নীলাভ দানব। সূর্যের চেয়ে লক্ষ গুণের কাছাকাছি বেশি আলো দেয়।', 'The blue giant at Orion\'s foot. It gives off around a hundred thousand times as much light as the Sun.'],
    s24608: ['সোনালি আলোর তারা। দেখতে একটা, আসলে দুই জোড়া মিলিয়ে চারটা তারা।', 'A golden star. It looks like one, but is really four stars in two pairs.'],
    cCas: ['পাঁচটা তারা মিলে ইংরেজি W অক্ষর। সপ্তর্ষি ডুবে গেলে এটা দিয়েই উত্তর দিক খুঁজে নিতে পারো।', 'Five stars form a letter W. When the ladle has set, use it to find north.'],
    cSgr: ['চায়ের কেটলির মতো দেখতে! কেটলির নলের কাছেই আমাদের ছায়াপথের কেন্দ্র। গ্রামের অন্ধকার আকাশে এখানটা সবচেয়ে সুন্দর।', 'It looks like a teapot. The centre of our galaxy lies near the spout, the finest view in a dark village sky.'],
    cGem: ['পাশাপাশি দুই উজ্জ্বল তারা ক্যাস্টর আর পোলাক্স, যমজ দুই ভাইয়ের মাথা।', 'Two bright stars side by side, Castor and Pollux, are the heads of the twins.'],
    cCyg: ['ডানা মেলে ছায়াপথ ধরে উড়ে যাওয়া বক। এর উজ্জ্বল তারাগুলো একটা বড় ক্রস বানায়।', 'A bird with open wings flying along the Milky Way. Its bright stars form a large cross.'],
    cPeg: ['বিশাল এক চারকোনা ঘর, পক্ষীরাজ ঘোড়ার শরীর। শরতের আকাশে মাথার উপরে খোঁজো।', 'A huge square forms the body of the winged horse. Look overhead in autumn.'],
    cCru: ['দক্ষিণ আকাশের বিখ্যাত ক্রস। বাংলাদেশ থেকে বসন্ত আর গ্রীষ্মের শুরুতে দিগন্তের ঠিক উপরে দেখা যায়, দক্ষিণে খোলা জায়গা লাগবে।', 'The famous Southern Cross. From Bangladesh it peeks just above the southern horizon in spring. You need a clear view.'],
    s113368: ['শরতের দক্ষিণ আকাশে একা একটা উজ্জ্বল তারা, আশেপাশে আর কেউ নেই।', 'A lonely bright star in the southern sky of autumn.'],
    s14576: ['বদলে যাওয়া তারা: প্রায় তিন দিন পরপর কয়েক ঘণ্টার জন্য ম্লান হয়, কারণ একটা তারা আরেকটাকে ঢেকে দেয়।', 'The winking star. About every three days it fades for a few hours as one star passes in front of another.'],
    dM42: ['কালপুরুষের বেল্টের নিচে ঝাপসা আলোর ছোপ। এখানে এই মুহূর্তে নতুন তারা জন্ম নিচ্ছে।', 'A misty patch below Orion\'s belt, where new stars are being born right now.'],
    dM31: ['খালি চোখে দেখা যায় এমন সবচেয়ে দূরের জিনিসগুলোর একটা। এর আলো প্রায় ২৫ লাখ বছর আগে রওনা দিয়েছে।', 'One of the most distant things you can see without a telescope. Its light set out about 2.5 million years ago.'],
    dM44: ['অন্ধকার আকাশে তুলোর মতো ঝাপসা তারার ঝাঁক, পৌষ মাসের নামের পুষ্যা নক্ষত্রের কাছে।', 'A soft swarm of faint stars, in the nakshatra Pushya that gave the month of Poush its name.'],
    dGC: ['এদিকেই আমাদের ছায়াপথের কেন্দ্র, প্রায় ২৬ হাজার আলোকবর্ষ দূরে। সেখানে সূর্যের চেয়ে ৪০ লাখ গুণ ভারী একটা কৃষ্ণগহ্বর আছে।', 'The centre of our galaxy, about 26,000 light years away. A black hole four million times as heavy as the Sun sits there.'],
    bSun: ['আমাদের নিজের তারা। কখনো খালি চোখে বা দুরবিন দিয়ে সরাসরি তাকাবে না।', 'Our own star. Never look at it directly, with or without binoculars.'],
    bMoon: ['চাঁদ প্রতি রাতে তারাদের মাঝ দিয়ে প্রায় ১৩ ডিগ্রি পূর্ব দিকে সরে যায়।', 'Each night the Moon moves about 13 degrees east among the stars.'],
    bMercury: ['সূর্যের সবচেয়ে কাছের গ্রহ। শুধু ভোরে বা সন্ধ্যায়, দিগন্তের কাছে অল্প সময়ের জন্য দেখা যায়।', 'The planet closest to the Sun. It shows only briefly, low at dawn or dusk.'],
    bVenus: ['সবচেয়ে উজ্জ্বল গ্রহ। সন্ধ্যায় দেখা দিলে সন্ধ্যাতারা, ভোরে দেখা দিলে শুকতারা। আসলে তারা না, একই গ্রহ!', 'The brightest planet, called the evening star or the morning star. Both are the same planet.'],
    bMars: ['লাল গ্রহ। এর মাটিতে লোহার মরিচা আছে বলেই এই রং।', 'The red planet. Rusty iron in its soil gives it the colour.'],
    bJupiter: ['সবচেয়ে বড় গ্রহ, আলো ঝিকমিক করে না। সাধারণ দুরবিনেই এর চারটা চাঁদ দেখা যায়।', 'The largest planet, shining with a steady light. Ordinary binoculars show four of its moons.'],
    bSaturn: ['ছোট টেলিস্কোপেই এর বলয় দেখা যায়। খালি চোখে স্থির হলদেটে তারার মতো লাগে।', 'A small telescope shows its rings. To the eye it looks like a steady, yellowish star.']
  }
};

// Bangla name, English name, latitude, longitude
const PLACES = [
  ['ঢাকা', 'Dhaka', 23.81, 90.41], ['কক্সবাজার', "Cox's Bazar", 21.44, 91.97], ['কিশোরগঞ্জ', 'Kishoreganj', 24.44, 90.78], ['কুমিল্লা', 'Cumilla', 23.46, 91.18], ['কুড়িগ্রাম', 'Kurigram', 25.81, 89.64],
  ['কুষ্টিয়া', 'Kushtia', 23.9, 89.12], ['খাগড়াছড়ি', 'Khagrachhari', 23.11, 91.98], ['খুলনা', 'Khulna', 22.82, 89.55], ['গাইবান্ধা', 'Gaibandha', 25.33, 89.54], ['গাজীপুর', 'Gazipur', 24, 90.42],
  ['গোপালগঞ্জ', 'Gopalganj', 23.01, 89.83], ['চট্টগ্রাম', 'Chattogram', 22.36, 91.78], ['চাঁদপুর', 'Chandpur', 23.23, 90.65], ['চাঁপাইনবাবগঞ্জ', 'Chapainawabganj', 24.6, 88.27], ['চুয়াডাঙ্গা', 'Chuadanga', 23.64, 88.84],
  ['জামালপুর', 'Jamalpur', 24.92, 89.95], ['জয়পুরহাট', 'Joypurhat', 25.1, 89.02], ['ঝালকাঠি', 'Jhalokati', 22.64, 90.2], ['ঝিনাইদহ', 'Jhenaidah', 23.54, 89.17], ['টাঙ্গাইল', 'Tangail', 24.25, 89.92],
  ['ঠাকুরগাঁও', 'Thakurgaon', 26.03, 88.46], ['দিনাজপুর', 'Dinajpur', 25.63, 88.64], ['নওগাঁ', 'Naogaon', 24.8, 88.94], ['নড়াইল', 'Narail', 23.16, 89.5], ['নরসিংদী', 'Narsingdi', 23.92, 90.72],
  ['নাটোর', 'Natore', 24.42, 88.99], ['নারায়ণগঞ্জ', 'Narayanganj', 23.62, 90.5], ['নীলফামারী', 'Nilphamari', 25.93, 88.86], ['নেত্রকোনা', 'Netrokona', 24.87, 90.73], ['নোয়াখালী', 'Noakhali', 22.87, 91.1],
  ['পঞ্চগড়', 'Panchagarh', 26.33, 88.55], ['পটুয়াখালী', 'Patuakhali', 22.36, 90.33], ['পাবনা', 'Pabna', 24.01, 89.24], ['পিরোজপুর', 'Pirojpur', 22.58, 89.97], ['ফরিদপুর', 'Faridpur', 23.61, 89.84],
  ['ফেনী', 'Feni', 23.02, 91.4], ['বগুড়া', 'Bogura', 24.85, 89.37], ['বরগুনা', 'Barguna', 22.15, 90.12], ['বরিশাল', 'Barishal', 22.7, 90.37], ['বাগেরহাট', 'Bagerhat', 22.66, 89.79],
  ['বান্দরবান', 'Bandarban', 22.2, 92.22], ['ব্রাহ্মণবাড়িয়া', 'Brahmanbaria', 23.97, 91.11], ['ভোলা', 'Bhola', 22.69, 90.65], ['মাগুরা', 'Magura', 23.49, 89.42], ['মাদারীপুর', 'Madaripur', 23.17, 90.2],
  ['মানিকগঞ্জ', 'Manikganj', 23.86, 90], ['মুন্সিগঞ্জ', 'Munshiganj', 23.55, 90.53], ['মেহেরপুর', 'Meherpur', 23.76, 88.63], ['মৌলভীবাজার', 'Moulvibazar', 24.48, 91.77], ['ময়মনসিংহ', 'Mymensingh', 24.75, 90.41],
  ['যশোর', 'Jashore', 23.17, 89.21], ['রংপুর', 'Rangpur', 25.74, 89.25], ['রাঙ্গামাটি', 'Rangamati', 22.65, 92.18], ['রাজবাড়ী', 'Rajbari', 23.76, 89.64], ['রাজশাহী', 'Rajshahi', 24.37, 88.6],
  ['লক্ষ্মীপুর', 'Lakshmipur', 22.94, 90.83], ['লালমনিরহাট', 'Lalmonirhat', 25.92, 89.45], ['শরীয়তপুর', 'Shariatpur', 23.21, 90.35], ['শেরপুর', 'Sherpur', 25.02, 90.02], ['সাতক্ষীরা', 'Satkhira', 22.72, 89.07],
  ['সিরাজগঞ্জ', 'Sirajganj', 24.45, 89.7], ['সিলেট', 'Sylhet', 24.9, 91.87], ['সুনামগঞ্জ', 'Sunamganj', 25.07, 91.4], ['হবিগঞ্জ', 'Habiganj', 24.38, 91.42],
  ['কলকাতা', 'Kolkata', 22.57, 88.36, 'Asia/Kolkata'], ['শিলিগুড়ি', 'Siliguri', 26.73, 88.4, 'Asia/Kolkata'], ['আগরতলা', 'Agartala', 23.83, 91.28, 'Asia/Kolkata']
].map(([bn, en, lat, lon, tz]) => ({ bn, en, lat, lon, tz: tz || 'Asia/Dhaka' }));

if (typeof module !== 'undefined') module.exports = { NAMES, PLACES };
