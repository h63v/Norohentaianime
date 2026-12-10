
/* NoroHentai - Image & Anime Loader */

const FALLBACK_IMAGE =
  "https://placehold.co/600x850/21172f/ffffff?text=NoroHentai";

// تحديد جذر الموقع تلقائياً
const SCRIPT_URL =
  document.currentScript?.src ||
  new URL("script.js", location.href).href;

const SITE_ROOT = new URL(".", SCRIPT_URL);

const $ = (id) => document.getElementById(id);

const params = new URLSearchParams(location.search);

const currentEpisode = Math.max(
  1,
  Number.parseInt(params.get("ep") || "1", 10) || 1
);

// تنظيف النصوص
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

// معالجة روابط الصور
function safeImage(url) {
  const value = String(url || "").trim();

  if (!value) return FALLBACK_IMAGE;

  // روابط الصور الخارجية
  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  // منع الروابط غير الآمنة
  if (
    /^[a-z][a-z0-9+.-]*:/i.test(value) ||
    value.startsWith("//")
  ) {
    return FALLBACK_IMAGE;
  }

  try {
    // دعم المسارات المحلية
    // images/photo.jpg
    // /images/photo.jpg
    // ../images/photo.jpg

    const cleanPath = value
      .replace(/^\/+/, "")
      .replace(/^(\.\.\/)+/, "")
      .replace(/^(\.\/)+/, "");

    return new URL(cleanPath, SITE_ROOT).href;

  } catch (error) {
    console.error("Image path error:", value, error);
    return FALLBACK_IMAGE;
  }
}

// روابط صفحات الأنمي
function animeLink(anime) {
  const file = `${encodeURIComponent(anime.id)}.html`;

  return /\/Anime\//i.test(location.pathname)
    ? file
    : `Anime/${file}`;
}

// روابط الحلقات
function episodeLink(anime, number) {
  const suffix = `?ep=${encodeURIComponent(number)}`;

  return /\/Anime\//i.test(location.pathname)
    ? suffix
    : `${animeLink(anime)}${suffix}`;
}

// بطاقة الأنمي
function cardTemplate(anime) {
  const genres = (anime.genres || [])
    .slice(0, 2)
    .map(escapeHTML)
    .join(" · ");

  const title = escapeHTML(anime.title);

  const cover = safeImage(anime.cover);

  return `
    <a class="anime-card"
       href="${animeLink(anime)}"
       style="text-decoration:none;color:inherit">

      <div class="poster">

        <img
          src="${cover}"
          alt="${title}"
          loading="lazy"
          onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}'"
        >

        <span class="tag">
          ${escapeHTML(anime.status || "أنمي")}
        </span>

        <span class="rating">
          ★ ${escapeHTML(anime.rating || "—")}
        </span>

      </div>

      <div class="card-title">
        ${title}
      </div>

      <div class="card-meta">
        ${escapeHTML(anime.year || "")} · ${genres}
      </div>

    </a>
  `;
}

// بطاقة الحلقة
function episodeTemplate(anime, episode) {
  const title = escapeHTML(anime.title);

  const label =
    `الحلقة ${escapeHTML(episode.number)}` +
    (episode.title
      ? " - " + escapeHTML(episode.title)
      : "");

  const thumbnail = safeImage(
    episode.thumbnail || anime.cover
  );

  const fallback = safeImage(anime.cover);

  return `
    <a class="episode-card"
       href="${episodeLink(anime, episode.number)}">

      <div class="episode-thumb">

        <img
          src="${thumbnail}"
          alt="${title} ${label}"
          loading="lazy"
          onerror="this.onerror=null;this.src='${fallback}'"
        >

        <span class="episode-play">▶</span>

      </div>

      <div class="episode-card-info">

        <strong>${label}</strong>

        <span>${title}</span>

      </div>

    </a>
  `;
}

// إعدادات عامة
function setCommon() {

  if ($("year")) {
    $("year").textContent = new Date().getFullYear();
  }

  $("menuBtn")?.addEventListener("click", () => {
    $("navLinks")?.classList.toggle("open");
  });

}

// قراءة جميع الأنميات
async function loadAllAnime() {

  const manifestURL = new URL(
    "Anime/index.json",
    SITE_ROOT
  );

  const response = await fetch(manifestURL, {
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(
      `تعذر تحميل الفهرس: ${response.status}`
    );
  }

  const files = await response.json();

  const records = await Promise.all(
    files.map(async item => {

      try {

        const animeURL = new URL(
          item.path,
          SITE_ROOT
        );

        const res = await fetch(animeURL);

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const html = await res.text();

        const doc = new DOMParser().parseFromString(
          html,
          "text/html"
        );

        const node = doc.querySelector("#anime-data");

        if (!node) {
          throw new Error("anime-data غير موجود");
        }

        const data = JSON.parse(node.textContent);

        data.id = item.id;

        return data;

      } catch (error) {

        console.error(
          "Anime loading error:",
          item.path,
          error
        );

        return null;
      }

    })
  );

  return records.filter(Boolean);
}

// الصفحة الرئيسية
function renderHome() {

  const grid = $("animeGrid");

  if (!grid) return;

  grid.innerHTML =
    '<p class="card-meta">جارٍ تحميل مكتبة الأنمي...</p>';

  loadAllAnime()
    .then(all => {

      let genre = "الكل";
      let query = "";

      const render = () => {

        const list = all.filter(anime => {

          const matchesGenre =
            genre === "الكل" ||
            (anime.genres || []).includes(genre);

          const matchesSearch =
            `${anime.title} ${anime.english || ""}`
              .toLowerCase()
              .includes(query.toLowerCase());

          return matchesGenre && matchesSearch;
        });

        grid.innerHTML = list
          .map(cardTemplate)
          .join("");

        if ($("emptyState")) {
          $("emptyState").style.display =
            list.length ? "none" : "block";
        }

        if ($("popularGrid")) {
          $("popularGrid").innerHTML =
            all.slice(0, 5).map(cardTemplate).join("");
        }

        if ($("libraryGrid")) {
          $("libraryGrid").innerHTML =
            all.map(cardTemplate).join("");
        }
      };

      document.querySelectorAll(".chip").forEach(btn => {

        btn.addEventListener("click", () => {

          document.querySelectorAll(".chip")
            .forEach(x => x.classList.remove("active"));

          btn.classList.add("active");

          genre = btn.dataset.genre;

          render();
        });

      });

      $("searchInput")?.addEventListener("input", e => {
        query = e.target.value;
        render();
      });

      $("searchBtn")?.addEventListener("click", () => {
        $("searchInput")?.focus();
      });

      render();

    })
    .catch(error => {

      console.error("Library error:", error);

      grid.innerHTML = `
        <p class="card-meta">
          تعذر تحميل المكتبة:
          ${escapeHTML(error.message)}
        </p>
      `;

    });

}

// صفحة الأنمي والحلقات
function renderAnimeFile() {

  const node = $("anime-data");

  if (!node) return;

  let anime;

  try {

    anime = JSON.parse(node.textContent);

  } catch (error) {

    console.error("JSON error:", error);

    $("animeDetails").innerHTML =
      '<div class="note-box">بيانات الأنمي غير صالحة.</div>';

    return;
  }

  const episodes = Array.isArray(anime.episodes)
    ? anime.episodes
    : [];

  const requestedEpisode = params.get("ep");

  const selectedIndex = requestedEpisode
    ? episodes.findIndex(
        ep => Number(ep.number) === currentEpisode
      )
    : -1;

  document.title = requestedEpisode
    ? `${anime.title} - الحلقة ${currentEpisode} | NoroHentai`
    : `${anime.title} | NoroHentai`;

  $("crumbTitle").textContent = anime.title;

  const cover = safeImage(anime.cover);

  $("animeDetails").innerHTML = `

    <section class="page-hero">

      <img
        class="page-cover"
        src="${cover}"
        alt="${escapeHTML(anime.title)}"
        onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}'"
      >

      <div class="page-info">

        <div class="eyebrow">تفاصيل العمل</div>

        <h1>${escapeHTML(anime.title)}</h1>

        <div class="card-meta">
          ${escapeHTML(anime.english || "")}
        </div>

        <div class="meta-pills">

          <span class="meta-pill">
            ★ ${escapeHTML(anime.rating || "—")}
          </span>

          <span class="meta-pill">
            ${escapeHTML(anime.year || "—")}
          </span>

          <span class="meta-pill">
            ${escapeHTML(anime.status || "غير محدد")}
          </span>

          <span class="meta-pill">
            ${escapeHTML(anime.type || "أنمي")}
          </span>

          <span class="meta-pill">
            ${(anime.genres || []).map(escapeHTML).join(" · ")}
          </span>

        </div>

        <p class="description">
          ${escapeHTML(anime.story || "لا يوجد وصف لهذا الأنمي بعد.")}
        </p>

        <p class="card-meta">
          الاستوديو: ${escapeHTML(anime.studio || "غير محدد")}
          · الموسم: ${escapeHTML(anime.season || "غير محدد")}
          · عدد الحلقات: ${episodes.length}
        </p>

        ${
          episodes.length
            ? `<a class="primary"
                 style="display:inline-block;text-decoration:none"
                 href="${episodeLink(anime, episodes[0].number)}">
                 ▶ ابدأ المشاهدة
               </a>`
            : ""
        }

      </div>

    </section>
  `;

  $("episodeCount").textContent =
    `${episodes.length} حلقة`;

  $("episodeGrid").innerHTML = episodes.length
    ? episodes.map(ep => episodeTemplate(anime, ep)).join("")
    : '<p class="card-meta">لم تتم إضافة حلقات لهذا الأنمي بعد.</p>';

  // عرض مشغل الحلقة
  if (requestedEpisode) {

    $("watchSection").hidden = false;

    $("episodesSection").hidden = false;

    $("backToAnime").href = animeLink(anime);

    $("episodesHeading").textContent =
      "حلقات هذا الأنمي";

    if (selectedIndex < 0) {

      $("watchHeading").textContent =
        "الحلقة غير موجودة";

      $("videoEmbed").innerHTML =
        '<div class="video-empty">هذه الحلقة غير موجودة.</div>';

      return;
    }

    const episode = episodes[selectedIndex];

    $("watchHeading").textContent =
      `${anime.title} — الحلقة ${episode.number}`;

    const embed = String(episode.embed || "").trim();

    if (/^https:\/\//i.test(embed)) {

      const iframe = document.createElement("iframe");

      iframe.src = embed;

      iframe.title =
        `${anime.title} الحلقة ${episode.number}`;

      iframe.allowFullscreen = true;

      iframe.loading = "lazy";

      iframe.referrerPolicy =
        "strict-origin-when-cross-origin";

      $("videoEmbed").replaceChildren(iframe);

    } else {

      $("videoEmbed").innerHTML =
        '<div class="video-empty">لم تتم إضافة رابط مشاهدة صالح.</div>';

    }

    const previous = episodes[selectedIndex - 1];
    const next = episodes[selectedIndex + 1];

    $("prevEpisode").href = previous
      ? episodeLink(anime, previous.number)
      : "#";

    $("nextEpisode").href = next
      ? episodeLink(anime, next.number)
      : "#";

    $("prevEpisode").classList.toggle(
      "disabled",
      !previous
    );

    $("nextEpisode").classList.toggle(
      "disabled",
      !next
    );

  } else {

    $("watchSection").hidden = true;

  }

}

// تشغيل الموقع
document.addEventListener("DOMContentLoaded", () => {

  setCommon();

  if (document.body.dataset.page === "anime-file") {
    renderAnimeFile();
  } else {
    renderHome();
  }

});
