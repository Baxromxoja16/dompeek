# dompeek
# 🔍 DomPeek - Web Element Inspector Extension

**DomPeek** — bu veb-dasturchilar va dizaynerlar uchun yaratilgan yengil va tezkor Chrome Extension. U sahifadagi ixtiyoriy elementning stillarini (CSS), o'lchamlarini va atributlarini sichqonchani ustiga olib borish (hover) orqali darhol ko'rish imkonini beradi.

---

# ✨ Xususiyatlari

- ⚡ **Quick Inspect** — `Alt` tugmasini bosgan holda element ustiga olib boring
- 🎨 **Deep Info** — Tag, ID, Class, ranglar, shrift va o‘lchamlarni ko‘ring
- 🌈 **Color Swatch** — Ranglarni vizual va HEX formatda ko‘rsatadi
- 📋 **One-Click Copy** — Element ustiga bosilganda CSS avtomatik copy bo‘ladi
- 🛡️ **Shadow DOM Protection** — Sayt stillari bilan aralashib ketmaydi
- 🚀 **Lightweight & Fast** — Minimal va juda tez ishlaydi

---

# 📦 O‘rnatish (Installation)

## 1. Loyihani yuklab olish

Repository’ni clone qiling:

```bash
git clone https://github.com/USERNAME/dompeek.git
```

Yoki:

- `Code`
- `Download ZIP`
- ZIP faylni extract qiling

---

## 2. Loyiha papkasiga kirish

```bash
cd dompeek
```

---

## 3. Dependency’larni o‘rnatish

```bash
npm install
```

Bu kerakli package va kutubxonalarni yuklaydi.

---

## 4. TypeScript kodini build qilish

```bash
npm run build
```

Build’dan keyin quyidagi fayl hosil bo‘ladi:

```bash
dist/content.js
```

---

# 📁 Loyiha strukturasi

```bash
dompeek/
│
├── manifest.json
├── package.json
├── tsconfig.json
│
├── src/
│   └── content.ts
│
├── dist/
│   └── content.js
│
├── icons/
│
└── README.md
```

---

# 🌐 Chrome brauzerga o‘rnatish

## 1. Chrome Extensions sahifasini oching

Brauzerga quyidagini yozing:

```text
chrome://extensions
```

---

## 2. Developer Mode ni yoqing

O‘ng yuqori burchakdagi:

```text
Developer mode
```

toggle’ni yoqing.

---

## 3. Load unpacked tugmasini bosing

Quyidagini tanlang:

```text
Load unpacked
```

---

## 4. Extension papkasini tanlang

Quyidagi asosiy papkani tanlang:

```text
dompeek/
```

> `manifest.json` aynan shu papka ichida bo‘lishi kerak.

---

# ✅ Extension muvaffaqiyatli o‘rnatildi

Agar hammasi to‘g‘ri bo‘lsa:

- DomPeek extension ro‘yxatda ko‘rinadi
- Toolbar’da ikonka chiqadi
- Extension ishlashga tayyor bo‘ladi

---

# 🚀 Qanday ishlatiladi

## Quick Inspect

1. Klaviaturada `Alt` tugmasini bosib turing
2. Sichqonchani istalgan element ustiga olib boring

DomPeek quyidagilarni ko‘rsatadi:

- Tag nomi
- ID
- Class
- Width / Height
- Font-size
- Font-family
- Text color
- Background color
- HEX ranglar

---

# 📋 CSS nusxalash

Element ustiga bosilganda:

- asosiy CSS property’lari
- avtomatik clipboard’ga copy qilinadi

Misol:

```css
width: 200px;
height: 50px;
color: #ffffff;
background: #000000;
font-size: 16px;
```

---

# 🔄 Kodni o‘zgartirgandan keyin

## TypeScript’ni qayta build qiling

```bash
npx tsc
```

---

## Chrome extension’ni reload qiling

`chrome://extensions`

sahifasiga o‘ting va:

```text
↻ Reload
```

tugmasini bosing.

---

# ⚡ Watch mode (Tavsiya etiladi)

Har safar qo‘lda build qilmaslik uchun:

```bash
npx tsc --watch
```

Bu TypeScript fayllarni avtomatik compile qiladi.

---

# 🛠️ Manifest misoli

```json
{
  "manifest_version": 3,
  "name": "DomPeek",
  "version": "1.0.0",
  "description": "Inspect DOM elements instantly on hover.",
  "permissions": [
    "activeTab",
    "scripting",
    "clipboardWrite"
  ],
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["dist/content.js"]
    }
  ]
}
```

---

# ⚠️ Muammolar va yechimlar

## `dist/content.js not found`

### Sabab:

TypeScript hali compile qilinmagan.

### Yechim:

```bash
npx tsc
```

---

## `Manifest file is missing`

### Sabab:

Noto‘g‘ri papka tanlangan.

### Yechim:

`manifest.json` joylashgan asosiy papkani tanlang.

---

## Extension ishlamayapti

Quyidagilarni tekshiring:

- Extension enabled holatda ekanligi
- `Alt` tugmasi bosib turilgani
- Console’da error yo‘qligi

---

# 🧪 Development maslahatlari

## Source map yoqish

`tsconfig.json`

```json
{
  "compilerOptions": {
    "sourceMap": true
  }
}
```

---

## Tavsiya etilgan development tools

- Extensions Reloader
- CRXJS
- Live Reload

---

# 📌 Texnologiyalar

- TypeScript
- Chrome Extension API
- Shadow DOM
- CSSOM

---

# 📄 License

MIT License

---

# ❤️ DomPeek

Lightweight. Fast. Developer Friendly.
