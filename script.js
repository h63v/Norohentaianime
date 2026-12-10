/* NoroHentai — auto-discovery edition for Cloudflare Pages */
const FALLBACK_IMAGE = "https://placehold.co/600x850/21172f/ffffff?text=NoroHentai";
const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const currentEpisode = Math.max(1, Number.parseInt(params.get("ep") || "1", 10) || 1);

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[ch]));
}
function safeImage(url) {
  return /^https?:\/\//i.test(String(url || "")) ? url : FALLBACK_IMAGE;
}
function animeLink(a) {
  const file = `${encodeURIComponent(a.id)}.html`;
  return /\/Anime\//i.test(location.pathname) ? file : `Anime/${file}`;
}
function episodeLink(a, number) {
  const suffix = `?ep=${encodeURIComponent(number)}`;
  return /\/Anime\//i.test(location.pathname) ? suffix : `${animeLink(a)}${suffix}`;
}
function cardTemplate(a) {
  const genres = (a.genres || []).slice(0, 2).map(escapeHTML).join(" · ");
  const title = escapeHTML(a.title);
  return `<a class="anime-card" href="${animeLink(a)}" style="text-decoration:none;color:inherit">
    <div class="poster"><img src="${safeImage(a.cover)}" alt="${title}" loading="lazy" onerror="this.src='${FALLBACK_IMAGE}'">
      <span class="tag">${escapeHTML(a.status || "أنمي")}</span><span class="rating">★ ${escapeHTML(a.rating || "—")}</span></div>
    <div class="card-title">${title}</div><div class="card-meta">${escapeHTML(a.year || "")} · ${genres}</div></a>`;
}
function episodeTemplate(a, ep) {
  const title = escapeHTML(a.title);
  const label = `الحلقة ${escapeHTML(ep.number)}${ep.title ? " - " + escapeHTML(ep.title) : ""}`;
  return `<a class="episode-card" href="${episodeLink(a, ep.number)}">
    <div class="episode-thumb"><img src="${safeImage(ep.thumbnail || a.cover)}" alt="${title} ${label}" loading="lazy" onerror="this.src='${FALLBACK_IMAGE}'"><span class="episode-play">▶</span></div>
    <div class="episode-card-info"><strong>${label}</strong><span>${title}</span></div></a>`;
}
function setCommon() {
  if ($("year")) $("year").textContent = new Date().getFullYear();
  $("menuBtn")?.addEventListener("click", () => $("navLinks")?.classList.toggle("open"));
}
async function loadAllAnime() {
  const response = await fetch("Anime/index.json", { cache: "no-cache" });
  if (!response.ok) throw new Error("تعذر تحميل فهرس الأنميات");
  const files = await response.json();
  const records = await Promise.all(files.map(async item => {
    try {
      const res = await fetch(item.path);
      if (!res.ok) return null;
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      const node = doc.querySelector("#anime-data");
      if (!node) return null;
      const data = JSON.parse(node.textContent);
      data.id = item.id;
      return data;
    } catch (error) {
      console.error("Anime load error:", item.path, error);
      return null;
    }
  }));
  return records.filter(Boolean);
}
function renderHome() {
  const grid = $("animeGrid");
  if (!grid) return;
  grid.innerHTML = '<p class="card-meta">جارٍ تحميل مكتبة الأنمي...</p>';
  loadAllAnime().then(all => {
    let genre = "الكل", query = "";
    const render = () => {
      const list = all.filter(a =>
        (genre === "الكل" || (a.genres || []).includes(genre)) &&
        `${a.title} ${a.english || ""}`.toLowerCase().includes(query.toLowerCase())
      );
      grid.innerHTML = list.map(cardTemplate).join("");
      if ($("emptyState")) $("emptyState").style.display = list.length ? "none" : "block";
      if ($("popularGrid")) $("popularGrid").innerHTML = all.slice(0, 5).map(cardTemplate).join("");
      if ($("libraryGrid")) $("libraryGrid").innerHTML = all.map(cardTemplate).join("");
    };
    document.querySelectorAll(".chip").forEach(btn => btn.addEventListener("click", () => {
      document.querySelectorAll(".chip").forEach(x => x.classList.remove("active"));
      btn.classList.add("active"); genre = btn.dataset.genre; render();
    }));
    $("searchInput")?.addEventListener("input", e => { query = e.target.value; render(); });
    $("searchBtn")?.addEventListener("click", () => $("searchInput")?.focus());
    render();
  }).catch(error => {
    console.error(error);
    grid.innerHTML = '<p class="card-meta">تعذر تحميل المكتبة. تأكد من نجاح بناء الموقع على Cloudflare Pages.</p>';
  });
}
function renderAnimeFile() {
  const node = $("anime-data");
  if (!node) return;
  let a;
  try { a = JSON.parse(node.textContent); }
  catch (error) {
    console.error(error);
    $("animeDetails").innerHTML = '<div class="note-box">ملف بيانات الأنمي يحتوي على JSON غير صالح.</div>';
    return;
  }
  const episodes = Array.isArray(a.episodes) ? a.episodes : [];
  const requestedEpisode = params.get("ep");
  const selectedIndex = requestedEpisode ? episodes.findIndex(ep => Number(ep.number) === currentEpisode) : -1;

  document.title = requestedEpisode
    ? `${a.title} - الحلقة ${currentEpisode} | NoroHentai`
    : `${a.title} | NoroHentai`;
  $("crumbTitle").textContent = a.title;

  $("animeDetails").innerHTML = `<section class="page-hero">
    <img class="page-cover" src="${safeImage(a.cover)}" alt="${escapeHTML(a.title)}" onerror="this.src='${FALLBACK_IMAGE}'">
    <div class="page-info"><div class="eyebrow">تفاصيل العمل</div><h1>${escapeHTML(a.title)}</h1>
      <div class="card-meta">${escapeHTML(a.english || "")}</div>
      <div class="meta-pills">
        <span class="meta-pill">★ ${escapeHTML(a.rating || "—")}</span>
        <span class="meta-pill">${escapeHTML(a.year || "—")}</span>
        <span class="meta-pill">${escapeHTML(a.status || "غير محدد")}</span>
        <span class="meta-pill">${escapeHTML(a.type || "أنمي")}</span>
        <span class="meta-pill">${(a.genres || []).map(escapeHTML).join(" · ")}</span>
      </div>
      <p class="description">${escapeHTML(a.story || "لا يوجد وصف لهذا الأنمي بعد.")}</p>
      <p class="card-meta">الاستوديو: ${escapeHTML(a.studio || "غير محدد")} · الموسم: ${escapeHTML(a.season || "غير محدد")} · عدد الحلقات: ${episodes.length}</p>
      ${episodes.length ? `<a class="primary" style="display:inline-block;text-decoration:none" href="${episodeLink(a, episodes[0].number)}">▶ ابدأ المشاهدة</a>` : ""}
    </div></section>`;

  $("episodeCount").textContent = `${episodes.length} حلقة`;
  $("episodeGrid").innerHTML = episodes.length
    ? episodes.map(ep => episodeTemplate(a, ep)).join("")
    : '<p class="card-meta">لم تتم إضافة حلقات لهذا الأنمي بعد.</p>';

  if (requestedEpisode) {
    $("watchSection").hidden = false;
    $("episodesSection").hidden = false;
    $("backToAnime").href = animeLink(a);
    $("episodesHeading").textContent = "حلقات هذا الأنمي";
    if (selectedIndex < 0) {
      $("watchHeading").textContent = "الحلقة غير موجودة";
      $("videoEmbed").innerHTML = '<div class="video-empty">هذه الحلقة غير موجودة في ملف الأنمي.</div>';
      return;
    }
    const ep = episodes[selectedIndex];
    $("watchHeading").textContent = `${a.title} — الحلقة ${ep.number}${ep.title ? " · " + ep.title : ""}`;
    const embed = String(ep.embed || "").trim();
    if (/^https:\/\//i.test(embed)) {
      const iframe = document.createElement("iframe");
      iframe.src = embed;
      iframe.title = `${a.title} الحلقة ${ep.number}`;
      iframe.allowFullscreen = true;
      iframe.loading = "lazy";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      $("videoEmbed").replaceChildren(iframe);
    } else if (embed.startsWith("<iframe") && !/<script|onerror|onload|javascript:/i.test(embed)) {
      $("videoEmbed").innerHTML = embed;
      const iframe = $("videoEmbed").querySelector("iframe");
      if (iframe) { iframe.setAttribute("allowfullscreen", ""); iframe.setAttribute("loading", "lazy"); }
    } else {
      $("videoEmbed").innerHTML = '<div class="video-empty"><b>مكان تضمين الحلقة</b>لم تتم إضافة رابط Embed صالح لهذه الحلقة بعد.</div>';
    }
    const prev = episodes[selectedIndex - 1], next = episodes[selectedIndex + 1];
    $("prevEpisode").href = prev ? episodeLink(a, prev.number) : "#";
    $("nextEpisode").href = next ? episodeLink(a, next.number) : "#";
    $("prevEpisode").classList.toggle("disabled", !prev);
    $("nextEpisode").classList.toggle("disabled", !next);
  } else {
    $("watchSection").hidden = true;
  }
}
document.addEventListener("DOMContentLoaded", () => {
  setCommon();
  if (document.body.dataset.page === "anime-file") renderAnimeFile();
  else renderHome();
});
