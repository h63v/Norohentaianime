const fs = require("node:fs");
const path = require("node:path");

const ROOT = process.cwd();
const OUT = path.join(ROOT, "dist");
const SOURCE_ANIME = path.join(ROOT, "Anime");
const OUT_ANIME = path.join(OUT, "Anime");

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT_ANIME, { recursive: true });

for (const file of ["index.html", "style.css", "script.js"]) {
  if (!fs.existsSync(path.join(ROOT, file))) {
    throw new Error(`Missing required file: ${file}`);
  }
  fs.copyFileSync(path.join(ROOT, file), path.join(OUT, file));
}

const animeFiles = fs.readdirSync(SOURCE_ANIME)
  .filter(name => name.toLowerCase().endsWith(".html"))
  .sort((a, b) => a.localeCompare(b, "en"));

const index = [];
for (const file of animeFiles) {
  const source = path.join(SOURCE_ANIME, file);
  const html = fs.readFileSync(source, "utf8");
  if (!html.includes('id="anime-data"')) {
    console.warn(`Skipping ${file}: missing #anime-data`);
    continue;
  }
  const id = path.basename(file, ".html");
  fs.copyFileSync(source, path.join(OUT_ANIME, file));
  index.push({ id, path: `Anime/${file}` });
}

fs.writeFileSync(path.join(OUT_ANIME, "index.json"), JSON.stringify(index, null, 2), "utf8");
console.log(`Built NoroHentai: ${index.length} anime files indexed.`);
