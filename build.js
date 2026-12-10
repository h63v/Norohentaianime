
const fs = require("node:fs");
const path = require("node:path");

const ROOT = process.cwd();
const OUT = path.join(ROOT, "dist");

const SOURCE_ANIME = path.join(ROOT, "Anime");
const OUT_ANIME = path.join(OUT, "Anime");

// ضع رابط موقعك هنا
const SITE_URL = (
  process.env.SITE_URL ||
  "https://YOUR-DOMAIN.pages.dev"
).replace(/\/+$/, "");

// تنظيف النصوص داخل HTML
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

// تحويل رابط الصورة إلى رابط كامل
function getAbsoluteImage(image, pageURL) {
  if (!image) return "";

  image = String(image).trim();

  try {
    if (/^https?:\/\//i.test(image)) {
      return image;
    }

    if (image.startsWith("images/")) {
      return `${SITE_URL}/${image}`;
    }

    return new URL(image, pageURL).href;

  } catch (error) {
    console.error("Image URL error:", image);
    return "";
  }
}

// إنشاء بيانات Embed للأنمي
function addEmbed(html, anime, filename) {

  const pageURL =
    `${SITE_URL}/Anime/${encodeURIComponent(filename)}`;

  const title =
    anime.english ||
    anime.title ||
    "NoroHentai Anime";

  const description = String(
    anime.story ||
    `Watch ${title} on NoroHentai.`
  )
    .replace(/\s+/g, " ")
    .slice(0, 300);

  const image = getAbsoluteImage(
    anime.banner || anime.cover,
    pageURL
  );

  const tags = `

    <title>${escapeHTML(title)} | NoroHentai</title>

    <meta name="description"
      content="${escapeHTML(description)}">

    <link rel="canonical"
      href="${escapeHTML(pageURL)}">

    <meta property="og:type"
      content="website">

    <meta property="og:site_name"
      content="NoroHentai">

    <meta property="og:title"
      content="${escapeHTML(title)}">

    <meta property="og:description"
      content="${escapeHTML(description)}">

    <meta property="og:url"
      content="${escapeHTML(pageURL)}">

    <meta property="og:locale"
      content="ar_AR">

    ${image ? `
    <meta property="og:image"
      content="${escapeHTML(image)}">

    <meta property="og:image:secure_url"
      content="${escapeHTML(image)}">

    <meta property="og:image:alt"
      content="${escapeHTML(title)}">
    ` : ""}

    <meta name="twitter:card"
      content="summary_large_image">

    <meta name="twitter:title"
      content="${escapeHTML(title)}">

    <meta name="twitter:description"
      content="${escapeHTML(description)}">

    ${image ? `
    <meta name="twitter:image"
      content="${escapeHTML(image)}">
    ` : ""}

  `;

  // حذف بيانات المعاينة القديمة
  html = html.replace(
    /<meta\s+(?:property|name)=["'](?:og:[^"']+|twitter:[^"']+|description)["'][^>]*>\s*/gi,
    ""
  );

  html = html.replace(
    /<link\s+rel=["']canonical["'][^>]*>\s*/gi,
    ""
  );

  html = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    ""
  );

  // إضافة بيانات المعاينة داخل head
  if (!/<\/head>/i.test(html)) {
    throw new Error(`وسم head غير موجود: ${filename}`);
  }

  return html.replace(
    /<\/head>/i,
    `${tags}\n</head>`
  );
}

// التأكد من وجود مجلد Anime
if (!fs.existsSync(SOURCE_ANIME)) {
  throw new Error("مجلد Anime غير موجود!");
}

// تنظيف مجلد dist
fs.rmSync(OUT, {
  recursive: true,
  force: true
});

fs.mkdirSync(OUT_ANIME, {
  recursive: true
});

// نسخ ملفات الموقع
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

// نسخ الصور
const SOURCE_IMAGES = path.join(ROOT, "images");

if (fs.existsSync(SOURCE_IMAGES)) {

  fs.cpSync(
    SOURCE_IMAGES,
    path.join(OUT, "images"),
    { recursive: true }
  );

  console.log("Images copied successfully.");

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

  let html = fs.readFileSync(
    source,
    "utf8"
  );

  // استخراج بيانات JSON
  const match = html.match(
    /<script\b[^>]*\bid=["']anime-data["'][^>]*>([\s\S]*?)<\/script>/i
  );

  if (!match) {
    console.warn(`Skipped: ${file}`);
    continue;
  }

  let anime;

  try {

    anime = JSON.parse(match[1]);

  } catch (error) {

    console.error(
      `JSON error in ${file}:`,
      error.message
    );

    continue;
  }

  // إنشاء بيانات المعاينة
  html = addEmbed(html, anime, file);

  // نسخ صفحة الأنمي بعد إضافة Embed
  fs.writeFileSync(
    path.join(OUT_ANIME, file),
    html,
    "utf8"
  );

  const id = path.basename(file, ".html");

  animeIndex.push({
    id: id,
    path: `Anime/${file}`
  });

  console.log(
    `Embed generated: ${anime.english || anime.title}`
  );

}

// إنشاء index.json تلقائياً
fs.writeFileSync(
  path.join(OUT_ANIME, "index.json"),
  JSON.stringify(animeIndex, null, 2),
  "utf8"
);

console.log("--------------------------------");
console.log("NOROHENTAI BUILD SUCCESSFUL");
console.log(`Anime indexed: ${animeIndex.length}`);
console.log("Open Graph generated for all anime.");
console.log("--------------------------------");
