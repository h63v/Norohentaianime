/* NoroHentai — lightweight library, dynamic genres, favorites and gradual reveal */
const FALLBACK_IMAGE = 'https://placehold.co/600x850/171322/e9ddff?text=NoroHentai';
const SCRIPT_URL = document.currentScript?.src || new URL('script.js', location.href).href;
const SITE_ROOT = new URL('.', SCRIPT_URL);
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const currentEpisode = Math.max(1, Number.parseInt(params.get('ep') || '1', 10) || 1);
const FAVORITES_KEY = 'noro_favorites_v2';
const DISCORD_INVITE = 'https://discord.gg/PUT-YOUR-INVITE'; // استبدله برابط سيرفرك الحقيقي
const SUPPORT_URL = new URL('support.html', SITE_ROOT).href;
let animeCache = null;

function esc(v) { return String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function safeImage(v) {
  const s = String(v || '').trim();
  if (!s) return FALLBACK_IMAGE;
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[a-z][a-z0-9+.-]*:/i.test(s) || s.startsWith('//')) return FALLBACK_IMAGE;
  return new URL(s.replace(/^\/+/, '').replace(/^(\.\.\/)+/, '').replace(/^(\.\/)+/, ''), SITE_ROOT).href;
}
function animeLink(a) { const f = `${encodeURIComponent(a.id)}.html`; return /\/Anime\//i.test(location.pathname) ? f : `Anime/${f}`; }
function episodeLink(a,n) { return `${animeLink(a)}?ep=${encodeURIComponent(n)}`; }
function getFavorites() { try { return JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]'); } catch { return []; } }
function isFavorite(id) { return getFavorites().includes(id); }
function toggleFavorite(id) {
  const list = getFavorites(); const next = list.includes(id) ? list.filter(x => x !== id) : [...list,id];
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(next)); return next.includes(id);
}
function reveal(root=document) {
  const items = root.querySelectorAll('.reveal:not([data-revealed])');
  if (!('IntersectionObserver' in window)) { items.forEach(el => {el.dataset.revealed='1';el.classList.add('is-visible');}); return; }
  const io = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.dataset.revealed='1'; entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
  }), {rootMargin:'0px 0px 90px 0px', threshold:.06});
  items.forEach(el => io.observe(el));
}
function logoMarkup() { return `<span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M24 3 44 14.5v19L24 45 4 33.5v-19L24 3Z"/><path d="M15 32V16l18 16V16"/></svg></span><span class="brand-word">Noro<span>Hentai</span></span>`; }
function enhanceBrand() { document.querySelectorAll('.brand').forEach(a => { if (!a.querySelector('.brand-mark')) a.innerHTML=logoMarkup(); }); }
function setupDrawer() {
  if (!$('siteDrawer')) {
    const drawer=document.createElement('div'); drawer.id='siteDrawer'; drawer.className='drawer-backdrop'; drawer.innerHTML=`<aside class="site-drawer" aria-label="القائمة الرئيسية"><div class="drawer-head"><a class="brand" href="${SITE_ROOT.href}">${logoMarkup()}</a><button class="drawer-close" id="drawerClose" aria-label="إغلاق">×</button></div><p class="drawer-caption">تنقّل في NoroHentai</p><a class="drawer-link" href="${SITE_ROOT.href}">⌂ <span>الرئيسية</span></a><a class="drawer-link" href="${new URL('favorites.html',SITE_ROOT)}">♡ <span>المفضلة</span></a><a class="drawer-link" href="${SUPPORT_URL}">✦ <span>دعم الموقع</span></a><a class="drawer-link" href="${DISCORD_INVITE}" target="_blank" rel="noopener">◈ <span>سيرفر الدسكورد</span><b>↗</b></a><div class="drawer-separator"></div><a class="drawer-link" href="${new URL('terms.html',SITE_ROOT)}">الشروط والأحكام</a><a class="drawer-link" href="${new URL('privacy.html',SITE_ROOT)}">سياسة الخصوصية</a><div class="drawer-note">الموقع مخصص للبالغين +18 فقط.</div></aside>`; document.body.append(drawer);
    drawer.addEventListener('click',e=>{if(e.target===drawer) drawer.classList.remove('open');});
    $('drawerClose').addEventListener('click',()=>drawer.classList.remove('open'));
  }
  $('menuBtn')?.addEventListener('click',()=> $('siteDrawer').classList.add('open'));
  document.addEventListener('keydown',e=>{if(e.key==='Escape') $('siteDrawer')?.classList.remove('open');});
}
function cardTemplate(a) {
  const genres=(a.genres||[]).slice(0,2).map(esc).join(' · ');
  return `<article class="anime-card reveal"><a class="card-main" href="${animeLink(a)}"><div class="poster"><img src="${esc(safeImage(a.cover))}" alt="${esc(a.title)}" loading="lazy" decoding="async"><span class="tag">${esc(a.status||'أنمي')}</span><span class="rating">★ ${esc(a.rating||'—')}</span></div><h3 class="card-title">${esc(a.title)}</h3><div class="card-meta">${esc(a.year||'')} ${genres?`· ${genres}`:''}</div></a><button class="favorite-toggle ${isFavorite(a.id)?'active':''}" data-favorite="${esc(a.id)}" aria-label="${isFavorite(a.id)?'إزالة من':'إضافة إلى'} المفضلة">${isFavorite(a.id)?'♥':'♡'}</button></article>`;
}
function episodeTemplate(a,e) {
  const label=`الحلقة ${esc(e.number)}${e.title?` — ${esc(e.title)}`:''}`;
  return `<a class="episode-card reveal" href="${episodeLink(a,e.number)}"><div class="episode-thumb"><img src="${esc(safeImage(e.thumbnail||a.cover))}" alt="${esc(label)}" loading="lazy" decoding="async"><span class="episode-play">▶</span><span class="episode-number">${esc(e.number)}</span></div><div class="episode-card-info"><strong>${label}</strong><span>${esc(a.title)}</span></div></a>`;
}
async function loadAllAnime() {
  if (animeCache) return animeCache;
  const response=await fetch(new URL('Anime/index.json',SITE_ROOT),{cache:'no-cache'});
  if(!response.ok) throw new Error(`تعذر تحميل الفهرس (${response.status})`);
  const files=await response.json();
  const records=await Promise.all(files.map(async item=>{
    try { const r=await fetch(new URL(item.path,SITE_ROOT)); if(!r.ok) throw Error(`HTTP ${r.status}`); const html=await r.text(); const doc=new DOMParser().parseFromString(html,'text/html'); const node=doc.querySelector('#anime-data'); if(!node) throw Error('anime-data غير موجود'); const data=JSON.parse(node.textContent); data.id=item.id; return data; }
    catch(err){console.warn('تعذر تحميل:',item.path,err);return null;}
  }));
  animeCache=records.filter(Boolean); return animeCache;
}
function bindFavorites(root=document) {
  root.querySelectorAll('[data-favorite]:not([data-fav-bound])').forEach(btn=>{btn.dataset.favBound='1';btn.addEventListener('click',e=>{
    e.preventDefault(); e.stopPropagation(); const active=toggleFavorite(btn.dataset.favorite); btn.classList.toggle('active',active); btn.textContent=active?'♥':'♡'; btn.setAttribute('aria-label',active?'إزالة من المفضلة':'إضافة إلى المفضلة');
    if(document.body.dataset.page==='favorites'&&!active) btn.closest('.anime-card')?.remove();
    if(document.body.dataset.page==='favorites'&&!document.querySelector('#favoritesGrid .anime-card')) $('favoritesEmpty')?.classList.add('show');
  });});
}
function renderGenreChips(all) {
  const holder=$('genres'); if(!holder)return;
  const genres=[...new Set(all.flatMap(a=>Array.isArray(a.genres)?a.genres:[]).map(x=>String(x).trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar'));
  holder.innerHTML=['الكل',...genres].map((g,i)=>`<button class="chip ${i===0?'active':''}" data-genre="${esc(g)}">${esc(g)}</button>`).join('');
}

const renderJobs = new WeakMap();
function renderCardsProgressively(target, items, chunkSize=8) {
  if (!target) return;
  const token={cancelled:false}; const old=renderJobs.get(target); if(old) old.cancelled=true; renderJobs.set(target,token);
  target.innerHTML=''; let index=0;
  const append=()=>{
    if(token.cancelled || !target.isConnected) return;
    const part=items.slice(index,index+chunkSize); index+=part.length;
    if(part.length) target.insertAdjacentHTML('beforeend',part.map(cardTemplate).join(''));
    bindFavorites(target); reveal(target);
    if(index<items.length) setTimeout(append,24);
  };
  if(!items.length){target.innerHTML='<p class="card-meta">لا توجد أعمال لعرضها.</p>';return;}
  append();
}

function renderHome() {
  const grid=$('animeGrid'); if(!grid)return;
  grid.innerHTML='<div class="loading-state"><span class="loader"></span><p>نجهّز مكتبة الأنمي…</p></div>';
  loadAllAnime().then(all=>{
    let genre='الكل',query='';
    renderGenreChips(all);
    const render=()=>{
      const list=all.filter(a=>(genre==='الكل'||(a.genres||[]).includes(genre))&&`${a.title||''} ${a.english||''}`.toLowerCase().includes(query.toLowerCase()));
      renderCardsProgressively(grid,list); $('emptyState')?.classList.toggle('show',!list.length);
      if($('popularGrid')) { $('popularGrid').innerHTML=[...all].sort((a,b)=>(Number(b.rating)||0)-(Number(a.rating)||0)).slice(0,5).map(cardTemplate).join(''); bindFavorites($('popularGrid')); reveal($('popularGrid')); }
      if($('libraryGrid')) renderCardsProgressively($('libraryGrid'),all);
    };
    $('genres')?.addEventListener('click',e=>{const b=e.target.closest('[data-genre]');if(!b)return;genre=b.dataset.genre;document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('active',x===b));render();});
    $('searchInput')?.addEventListener('input',e=>{query=e.target.value;render();}); $('searchBtn')?.addEventListener('click',()=>$('searchInput')?.focus()); render();
  }).catch(err=>{grid.innerHTML=`<div class="empty show">تعذر تحميل المكتبة. ${esc(err.message)}</div>`;});
}
function renderFavorites() {
  const grid=$('favoritesGrid'); if(!grid)return;
  loadAllAnime().then(all=>{const list=all.filter(a=>getFavorites().includes(a.id));$('favoritesEmpty')?.classList.toggle('show',!list.length);renderCardsProgressively(grid,list);}).catch(()=>{grid.innerHTML='<p class="card-meta">تعذر تحميل المفضلة حالياً.</p>';});
}
function renderAnimeFile() {
  const node=$('anime-data'); if(!node)return; let anime;
  try{anime=JSON.parse(node.textContent);}catch{$('animeDetails').innerHTML='<div class="note-box">بيانات العمل غير صالحة.</div>';return;}
  const episodes=Array.isArray(anime.episodes)?anime.episodes:[]; const requested=params.get('ep'); const idx=requested?episodes.findIndex(e=>Number(e.number)===currentEpisode):-1;
  document.title=requested?`${anime.title} — الحلقة ${currentEpisode} | NoroHentai`:`${anime.title} | NoroHentai`;
  if($('crumbTitle'))$('crumbTitle').textContent=anime.title;
  const cover=safeImage(anime.cover);
  $('animeDetails').innerHTML=`<section class="page-hero reveal is-visible"><div class="detail-cover-wrap"><img class="page-cover" src="${esc(cover)}" alt="${esc(anime.title)}" loading="eager"></div><div class="page-info"><div class="eyebrow">مكتبة NoroHentai</div><h1>${esc(anime.title)}</h1><div class="card-meta">${esc(anime.english||'')}</div><div class="meta-pills"><span class="meta-pill">★ ${esc(anime.rating||'—')}</span><span class="meta-pill">${esc(anime.year||'غير محدد')}</span><span class="meta-pill">${esc(anime.status||'غير محدد')}</span><span class="meta-pill">${esc(anime.type||'أنمي')}</span><span class="meta-pill">${(anime.genres||[]).map(esc).join(' · ')}</span></div><p class="description">${esc(anime.story||'لا يوجد وصف لهذا العمل بعد.')}</p><p class="card-meta">الاستوديو: ${esc(anime.studio||'غير محدد')} · الموسم: ${esc(anime.season||'غير محدد')} · ${episodes.length} حلقة</p><div class="detail-actions">${episodes.length?`<a class="primary" href="${episodeLink(anime,episodes[0].number)}">▶ ابدأ المشاهدة</a>`:''}<button class="secondary favorite-detail ${isFavorite(anime.id)?'active':''}" id="detailFavorite">${isFavorite(anime.id)?'♥ في المفضلة':'♡ أضف للمفضلة'}</button></div></div></section>`;
  $('detailFavorite')?.addEventListener('click',e=>{const active=toggleFavorite(anime.id);e.currentTarget.classList.toggle('active',active);e.currentTarget.textContent=active?'♥ في المفضلة':'♡ أضف للمفضلة';});
  $('episodeCount').textContent=`${episodes.length} حلقة`; $('episodeGrid').innerHTML=episodes.length?episodes.map(e=>episodeTemplate(anime,e)).join(''):'<p class="card-meta">لم تتم إضافة حلقات بعد.</p>'; reveal($('episodeGrid'));
  if(requested){$('watchSection').hidden=false;$('backToAnime').href=animeLink(anime);if(idx<0){$('watchHeading').textContent='الحلقة غير موجودة';$('videoEmbed').innerHTML='<div class="video-empty">هذه الحلقة غير موجودة.</div>';return;}
    const ep=episodes[idx];$('watchHeading').textContent=`${anime.title} — الحلقة ${ep.number}`;const embed=String(ep.embed||'').trim();$('videoEmbed').replaceChildren();
    if(/^https:\/\//i.test(embed)){const frame=document.createElement('iframe');frame.src=embed;frame.title=`${anime.title} الحلقة ${ep.number}`;frame.allow='autoplay; fullscreen; picture-in-picture';frame.allowFullscreen=true;frame.loading='lazy';frame.referrerPolicy='strict-origin-when-cross-origin';$('videoEmbed').append(frame);}else $('videoEmbed').innerHTML='<div class="video-empty">لم تتم إضافة رابط مشاهدة صالح.</div>';
    const prev=episodes[idx-1],next=episodes[idx+1];$('prevEpisode').href=prev?episodeLink(anime,prev.number):'#';$('nextEpisode').href=next?episodeLink(anime,next.number):'#';$('prevEpisode').classList.toggle('disabled',!prev);$('nextEpisode').classList.toggle('disabled',!next);
  } else $('watchSection').hidden=true;
}
function setupAgeGate(){
  if(localStorage.getItem('noro_age_confirmed_v1')==='yes') return;
  const gate=document.createElement('div');gate.className='age-gate';gate.innerHTML=`<section class="age-dialog" role="dialog" aria-modal="true" aria-labelledby="ageTitle"><div class="age-symbol">18+</div><span class="eyebrow">NoroHentai</span><h2 id="ageTitle">هذا الموقع للبالغين فقط</h2><p>يجب أن يكون عمرك 18 عاماً أو أكثر لمتابعة استخدام الموقع. بالضغط على التأكيد، تقر بأنك بلغت السن القانوني المطلوب في بلدك.</p><div class="age-actions"><button class="primary" id="ageAccept">أؤكد أن عمري 18 عاماً أو أكثر</button><button class="secondary" id="ageLeave">مغادرة الموقع</button></div><small>هذا إقرار ذاتي بالعمر وليس تحققاً رسمياً من الهوية أو العمر.</small></section>`;document.body.append(gate);
  $('ageAccept').addEventListener('click',()=>{localStorage.setItem('noro_age_confirmed_v1','yes');gate.remove();});
  $('ageLeave').addEventListener('click',()=>{location.replace('about:blank');});
}
function commonSetup(){if($('year'))$('year').textContent=new Date().getFullYear();enhanceBrand();setupDrawer();setupAgeGate();}
document.addEventListener('DOMContentLoaded',()=>{commonSetup();const page=document.body.dataset.page;if(page==='anime-file')renderAnimeFile();else if(page==='favorites')renderFavorites();else if(page==='home')renderHome();});
