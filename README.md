# বাংলার আকাশ

**তোমার মাথার উপরের রাতের আকাশ, বাংলায়।** The night sky above Bangladesh, in Bangla.

**[খুলে দেখো / Open it](https://iftekhar-sakib.github.io/banglar-akash/)**

![বাংলার আকাশ](screenshot.jpg)

## কী কী আছে

- **জীবন্ত আকাশ:** এই মুহূর্তে বা যেকোনো দিনে তারা, গ্রহ, চাঁদ আর ছায়াপথ কোথায়, টেনে ঘুরিয়ে দেখো
- **আকাশে ধরো:** ফোন যেদিকে ঘোরাবে, আকাশও সেদিকে ঘুরবে। কোনো তারা বাছলে তীর দেখিয়ে খুঁজে দেবে
- **বাংলা নাম:** লুব্ধক, স্বাতী, রোহিণী, কালপুরুষ, সপ্তর্ষি। ৮৮টা তারামণ্ডলের সবগুলোর বাংলা নাম
- **আজ রাতে কী দেখব:** কোন দিকে তাকাবে আর দিগন্ত থেকে কত মুঠো উপরে, সহজ কথায়
- **তারার গল্প:** ধ্রুব, অরুন্ধতী, কৃত্তিকা, আর বাংলা মাসের নাম কোন নক্ষত্র থেকে এলো
- **জন্মদিনের আকাশ:** জন্মের রাতে আকাশ কেমন ছিল, ছবি বানিয়ে উপহার দাও
- ৬৪ জেলা, বাংলা তারিখ, পূর্ণিমা, উল্কাবৃষ্টি, চন্দ্রগ্রহণ, আর অন্ধকারে দেখার জন্য লাল আলো

কোনো অ্যাপ, অ্যাকাউন্ট বা বিজ্ঞাপন নেই। নাম বা জন্মতারিখ তোমার ব্রাউজার থেকে কোথাও যায় না।

## In English

A planetarium that runs in the browser, built around Bangla star names and stories.

- Live sky with 5,044 stars, the planets, the Moon and its phase, the Milky Way, dusk and dawn
- Point a phone at the sky and the map follows it, with arrows that lead to any star or planet you choose
- A guide to what is visible tonight, with directions measured in fists at arm's length
- Stories behind the stars, including the nakshatras that gave the Bangla months their names
- A birthday sky that can be saved as a picture
- Bangla and English, phone and computer, no account and no tracking

### Run it

Download the folder and open `index.html`. There is nothing to install or build, and it works offline.

### Accuracy

`node test.js` checks the calculations. The Sun, Moon and planets agree with NASA's JPL Horizons to within 0.005 degrees in 21 cases from 1998 to 2045. Star positions agree with a separate textbook calculation to within 0.003 degrees. Stars' own slow motion through space is not included, so nearby stars can be off by a small fraction of a degree in distant years.

The Bangla calendar follows the official Bangladesh version. Dates before April 1988 are not shown, because practice varied.

### Files

| File | What it does |
|---|---|
| `astro.js` | Positions, rising and setting, local time, Bangla calendar |
| `guide.js` | Tonight's guide, coming events, search, descriptions |
| `point.js` | Turns phone sensor angles into a direction |
| `render.js` | Draws the sky |
| `poster.js` | Draws the birthday picture |
| `app.js` | Buttons, panels and touch control |
| `names.js` | Bangla names, stories and districts |
| `data.js` | Star data |
| `test.js` | Tests |

### Name sources

Constellation names follow [the list on Bangla Wikipedia](https://bn.wikipedia.org/wiki/তারামণ্ডলের_তালিকা). Star names follow Bangla Wikipedia and the traditional nakshatra list. A few, such as অগস্ত্য and ব্রহ্মহৃদয়, are traditional names added without a page to cite. Stars with no Bangla name that we know of are written as they sound in English. Corrections are welcome: open an issue.

### Credits

- Star, constellation and Milky Way data: [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn (BSD 3-Clause)
- Astronomy calculations: [Astronomy Engine](https://github.com/cosinekitty/astronomy) by Don Cross (MIT)
- Fonts: Tiro Bangla and Hind Siliguri (SIL Open Font License)
- Built with the help of [Claude](https://claude.com/claude-code)

## License

[MIT](LICENSE) for the code. The data, library and fonts keep their own licenses, included in `lib/` and `fonts/`.
