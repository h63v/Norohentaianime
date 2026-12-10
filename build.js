
const fs = require("node:fs");
const path = require("node:path");

const ROOT = process.cwd();

const OUT = path.join(ROOT, "dist");

const SOURCE_ANIME = path.join(ROOT, "Anime");
const OUT_ANIME = path.join(OUT, "Anime");

const SOURCE_IMAGES = path.join(ROOT, "images");
const OUT_IMAGES = path.join(OUT, "images");

// التأكد من وجود مجلد الأنميات
if (!fs.existsSync(SOURCE_ANIME)) {
  throw new Error("مجلد Anime غير موجود!");
}

// حذف مجلد النشر القديم
fs.rmSync(OUT, {
  recursive: true,
  force: true
});

// إنشاء مجلدات النشر
fs.mkdirSync(OUT_ANIME, {
  recursive: true
});

// نسخ ملفات الموقع الرئيسية
for (const file of [
  "index.html",
  "style.css",
  "script.js"
]) {

  const source = path.join(ROOT, file);

  if (!fs.existsSync(source)) {
    throw new Error(`الملف غير موجود: ${file}`);
  }

  fs.copyFileSync(
    source,
    path.join(OUT, file)
  );

}

// نسخ مجلد الصور كاملاً
if (fs.existsSync(SOURCE_IMAGES)) {

  fs.cpSync(
    SOURCE_IMAGES,
    OUT_IMAGES,
    {
      recursive: true
    }
  );

  console.log("تم نسخ جميع الصور بنجاح.");

} else {

  console.warn("تحذير: مجلد images غير موجود.");

}

// نسخ إعدادات Cloudflare
const headers = path.join(ROOT, "_headers");

if (fs.existsSync(headers)) {

  fs.copyFileSync(
    headers,
    path.join(OUT, "_headers")
  );

}

// اكتشاف الأنميات تلقائياً
const animeFiles = fs.readdirSync(SOURCE_ANIME)
  .filter(file => file.toLowerCase().endsWith(".html"))
  .sort();

const animeIndex = [];

for (const file of animeFiles) {

  const source = path.join(SOURCE_ANIME, file);

  const html = fs.readFileSync(
    source,
    "utf8"
  );

  if (!html.includes('id="anime-data"')) {
    console.warn(`تم تجاهل ${file}: بيانات الأنمي غير موجودة.`);
    continue;
  }

  const id = path.basename(file, ".html");

  fs.copyFileSync(
    source,
    path.join(OUT_ANIME, file)
  );

  animeIndex.push({
    id: id,
    path: `Anime/${file}`
  });

}

// إنشاء فهرس الأنميات
fs.writeFileSync(
  path.join(OUT_ANIME, "index.json"),
  JSON.stringify(animeIndex, null, 2),
  "utf8"
);

console.log(
  `تم بناء الموقع بنجاح. عدد الأنميات: ${animeIndex.length}`
);
