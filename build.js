const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const ANIME_DIR = path.join(ROOT, 'Anime');
const INDEX_FILE = path.join(ANIME_DIR, 'index.json');

if (!fs.existsSync(ANIME_DIR) || !fs.statSync(ANIME_DIR).isDirectory()) {
  throw new Error('مجلد Anime غير موجود في جذر المشروع.');
}

// كل ملف HTML داخل Anime يُضاف تلقائياً إذا احتوى بيانات anime-data صالحة.
const files = fs.readdirSync(ANIME_DIR, { withFileTypes: true })
  .filter(entry => entry.isFile() && entry.name.toLowerCase().endsWith('.html'))
  .map(entry => entry.name)
  .sort((a, b) => a.localeCompare(b, 'en'));

const entries = [];
const errors = [];

for (const file of files) {
  const fullPath = path.join(ANIME_DIR, file);
  const html = fs.readFileSync(fullPath, 'utf8');
  const match = html.match(/<script\b[^>]*\bid=["']anime-data["'][^>]*>([\s\S]*?)<\/script>/i);

  if (!match) {
    errors.push(`${file}: لم يتم العثور على anime-data`);
    continue;
  }

  try {
    const data = JSON.parse(match[1].trim());
    const id = path.basename(file, path.extname(file));

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('بيانات الأنمي يجب أن تكون JSON object');
    }

    entries.push({ id, path: `Anime/${file}` });
  } catch (error) {
    errors.push(`${file}: ${error.message}`);
  }
}

fs.writeFileSync(INDEX_FILE, `${JSON.stringify(entries, null, 2)}\n`, 'utf8');

console.log(`تم تحديث Anime/index.json بنجاح. عدد الأنميات: ${entries.length}`);
if (errors.length) {
  console.warn('\nملفات تم تجاهلها:');
  for (const error of errors) console.warn(`- ${error}`);
}
