"use strict";
const $ = (id) => document.getElementById(id);
const decks = window.LASBOOK_DATA.decks;
let currentDeck = null;
let currentPage = 1;
let toastTimer;
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const imagePath = (deck, page) => `${deck.id}-slide-${String(page).padStart(3, "0")}.webp`;

$("cards").innerHTML = decks.map((deck, index) => `
  <article class="card">
    <a href="#${deck.id}/1" class="cover-link" aria-label="${escapeHTML(deck.title)} 슬라이드 보기">
      <img src="${imagePath(deck, 1)}" alt="${escapeHTML(deck.title)} 첫 슬라이드" width="800" height="450" fetchpriority="high">
      <span class="cover-badge">${deck.pages} SLIDES</span>
    </a>
    <div class="card-body">
      <div class="card-heading"><h2>${escapeHTML(deck.title)}</h2><span class="card-number">0${index + 1}</span></div>
      <p class="card-description">${escapeHTML(deck.description)}</p>
      <div class="card-actions"><a href="#${deck.id}/1" class="button">슬라이드 보기 <span aria-hidden="true">→</span></a><a href="${escapeHTML(deck.downloadUrl)}" class="button secondary" download="${escapeHTML(deck.filename)}">PPT 원본 <span aria-hidden="true">↓</span></a></div>
      <p class="file-info">${escapeHTML(deck.filename)} · ${(deck.sizeBytes / 1000000).toFixed(1)} MB · ${deck.pages}장</p>
    </div>
  </article>`).join("");

function notify(message) {
  $("toast").textContent = message;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $("toast").hidden = true; }, 3200);
}
function navigate(page) {
  if (!currentDeck) return;
  const next = Math.max(1, Math.min(currentDeck.pages, Math.round(Number(page)) || 1));
  if (next === currentPage) { $("page-number").value = currentPage; return; }
  location.hash = `${currentDeck.id}/${next}`;
}
function render() {
  const match = location.hash.match(/^#([a-z-]+)\/(\d+)$/);
  const deck = match && decks.find((d) => d.id === match[1]);
  if (!deck) {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    $("home").hidden = false; $("viewer").hidden = true;
    document.title = "LASBOOK · 자료실";
    currentDeck = null;
    return;
  }
  const changedDeck = currentDeck?.id !== deck.id;
  currentDeck = deck;
  currentPage = Math.min(deck.pages, Math.max(1, Number(match[2])));
  const normalized = `#${deck.id}/${currentPage}`;
  if (location.hash !== normalized) history.replaceState(null, "", normalized);
  $("home").hidden = true; $("viewer").hidden = false;
  document.title = `${deck.title} ${currentPage}/${deck.pages} · 자료실`;
  $("deck-title").textContent = deck.title;
  $("viewer-download").href = deck.downloadUrl;
  $("viewer-download").download = deck.filename;
  $("slide-stage").style.setProperty("--slide-ratio", deck.width / deck.height);
  $("slide-image").alt = `${deck.title} ${currentPage} / ${deck.pages} 슬라이드`;
  $("slide-error").hidden = true;
  $("slide-image").src = imagePath(deck, currentPage);
  $("page-number").value = currentPage; $("page-number").max = deck.pages;
  $("page-total").textContent = `/ ${deck.pages}`;
  $("previous").disabled = currentPage === 1;
  $("next").disabled = currentPage === deck.pages;
  $("progress-fill").style.width = `${currentPage / deck.pages * 100}%`;
  $("announcement").textContent = `${deck.title}, ${deck.pages}장 중 ${currentPage}장`;
  $("slide-viewport").classList.remove("zoomed");
  $("zoom").setAttribute("aria-pressed", "false"); $("zoom").textContent = "확대";
  if (changedDeck) {
    $("index-count").textContent = `${deck.pages}장`;
    $("thumbnails").innerHTML = Array.from({length: deck.pages}, (_, i) => `<a class="thumbnail" href="#${deck.id}/${i + 1}" aria-label="${i + 1}번 슬라이드로 이동"><img src="${imagePath(deck, i + 1, true)}" loading="lazy" alt="${i + 1}번 슬라이드"><span>${String(i + 1).padStart(2, "0")}</span></a>`).join("");
    window.scrollTo({top: 0, behavior: "instant"});
  }
  document.querySelectorAll(".thumbnail").forEach((a, i) => a.setAttribute("aria-current", String(i + 1 === currentPage)));
  for (const neighbor of [currentPage - 1, currentPage + 1]) {
    if (neighbor >= 1 && neighbor <= deck.pages) { const image = new Image(); image.src = imagePath(deck, neighbor); }
  }
}
$("previous").addEventListener("click", () => navigate(currentPage - 1));
$("next").addEventListener("click", () => navigate(currentPage + 1));
$("page-number").addEventListener("change", (event) => navigate(event.target.value));
$("page-number").addEventListener("keydown", (event) => { if (event.key === "Enter") { navigate(event.target.value); event.target.blur(); } });
document.addEventListener("keydown", (event) => {
  if (!currentDeck || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
  if (["ArrowRight", "PageDown", "ArrowLeft", "PageUp", "Home", "End"].includes(event.key)) event.preventDefault();
  if (["ArrowRight", "PageDown"].includes(event.key)) navigate(currentPage + 1);
  if (["ArrowLeft", "PageUp"].includes(event.key)) navigate(currentPage - 1);
  if (event.key === "Home") navigate(1);
  if (event.key === "End") navigate(currentDeck.pages);
});
$("zoom").addEventListener("click", () => {
  const enabled = $("slide-viewport").classList.toggle("zoomed");
  $("zoom").setAttribute("aria-pressed", String(enabled));
  $("zoom").textContent = enabled ? "맞춤" : "확대";
});
$("fullscreen").hidden = !document.fullscreenEnabled;
$("fullscreen").addEventListener("click", async () => {
  try { if (document.fullscreenElement) await document.exitFullscreen(); else await $("viewer-shell").requestFullscreen(); }
  catch { notify("이 브라우저에서는 전체 화면을 열 수 없습니다."); }
});
document.addEventListener("fullscreenchange", () => {
  $("fullscreen").textContent = document.fullscreenElement ? "전체 화면 닫기" : "전체 화면";
  $("exit-fullscreen").hidden = !document.fullscreenElement;
});
$("exit-fullscreen").addEventListener("click", () => document.exitFullscreen().catch(() => {}));
$("copy-link").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(location.href); notify("이 슬라이드의 링크를 복사했습니다."); }
  catch { notify("주소창의 링크를 복사해 공유해 주세요."); }
});
let touchStart;
$("slide-viewport").addEventListener("touchstart", (event) => {
  touchStart = event.touches.length === 1 ? {x: event.touches[0].clientX, y: event.touches[0].clientY} : null;
}, {passive: true});
$("slide-viewport").addEventListener("touchend", (event) => {
  if (!touchStart || $("slide-viewport").classList.contains("zoomed") || !event.changedTouches.length) return;
  const dx = event.changedTouches[0].clientX - touchStart.x;
  const dy = event.changedTouches[0].clientY - touchStart.y;
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) navigate(currentPage + (dx < 0 ? 1 : -1));
  touchStart = null;
}, {passive: true});
$("slide-image").addEventListener("error", () => { $("slide-error").hidden = false; });
$("retry-slide").addEventListener("click", () => { $("slide-error").hidden = true; $("slide-image").src = `${imagePath(currentDeck, currentPage)}?retry=${Date.now()}`; });
window.addEventListener("hashchange", render);
render();
