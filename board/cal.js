/* RewordLife 현황판 — 상단 주차 선택을 달력으로 바꾸는 애드온 (기존 select 는 숨겨 두고 그대로 사용) */
(function () {
  var sel = document.getElementById("wk");
  if (!sel) return;
  sel.style.display = "none";

  var btn = document.createElement("button");
  btn.id = "wkb";
  btn.type = "button";
  btn.className = "btn";
  btn.setAttribute("aria-label", "주차 선택 (달력)");
  btn.style.cssText = "display:inline-flex;align-items:center;gap:6px;white-space:nowrap;max-width:240px;overflow:hidden;text-overflow:ellipsis;font:inherit;padding:6px 10px;cursor:pointer";
  sel.parentNode.insertBefore(btn, sel.nextSibling);

  var pop = document.createElement("div");
  pop.id = "wkpop";
  pop.style.cssText = "position:fixed;z-index:60;display:none;width:300px;max-width:calc(100vw - 16px);background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:12px;padding:12px;box-shadow:0 8px 28px rgba(0,0,0,.22)";
  document.body.appendChild(pop);

  var vy = 0, vm = 0;
  function pad(n) { return String(n).padStart(2, "0"); }
  function fmt(d) { return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
  function sunOf(d) { return fmt(new Date(d.getTime() - d.getUTCDay() * 86400000)); }
  function weeks() { return Array.prototype.map.call(sel.options, function (o) { return o.value; }); }
  function label() {
    var o = sel.options[sel.selectedIndex];
    var t = o ? o.text : "주차";
    btn.textContent = "📅 " + t;
    btn.title = t;
  }
  function today() {
    var k = new Date(Date.now() + 9 * 3600000);
    return fmt(k);
  }
  function build() {
    var W = weeks(), cur = sel.value, td = today();
    var first = new Date(Date.UTC(vy, vm, 1));
    var start = new Date(first.getTime() - first.getUTCDay() * 86400000);
    var h = '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">' +
      '<button type="button" data-nav="-1" class="btn" style="padding:4px 10px" aria-label="이전 달">‹</button>' +
      '<b>' + vy + '년 ' + (vm + 1) + '월</b>' +
      '<button type="button" data-nav="1" class="btn" style="padding:4px 10px" aria-label="다음 달">›</button></div>';
    h += '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center;font-size:12px;color:var(--mute);margin-bottom:4px">' +
      "일월화수목금토".split("").map(function (c) { return "<span>" + c + "</span>"; }).join("") + "</div>";
    h += '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px">';
    for (var i = 0; i < 42; i++) {
      var d = new Date(start.getTime() + i * 86400000);
      var ymd = fmt(d), wkid = sunOf(d), has = W.indexOf(wkid) >= 0, selw = wkid === cur;
      var inM = d.getUTCMonth() === vm, isSun = d.getUTCDay() === 0;
      var st = "border:0;font:inherit;font-size:13px;padding:7px 0;border-radius:8px;background:transparent;color:var(--ink);";
      if (!inM) st += "opacity:.45;";
      if (!has) st += "opacity:.3;cursor:default;";
      else st += "cursor:pointer;";
      if (has && !selw) st += "background:var(--accbg);";
      if (selw) st += isSun ? "background:var(--acc);color:#fff;font-weight:700;" : "background:var(--accbg);font-weight:600;";
      if (ymd === td) st += "outline:2px solid var(--acc);outline-offset:-2px;";
      if (isSun && !selw) st += "color:#d4483b;";
      h += '<button type="button" ' + (has ? 'data-wk="' + wkid + '"' : "disabled") + ' style="' + st + '" title="' + ymd + '">' + d.getUTCDate() + "</button>";
    }
    h += "</div>";
    h += '<div style="margin-top:8px;font-size:11px;color:var(--mute)">색칠된 날짜를 누르면 그 주(일~토)가 열립니다. 빨간 글씨는 주일, 테두리는 오늘.</div>';
    pop.innerHTML = h;
    pop.querySelectorAll("[data-nav]").forEach(function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        vm += +b.dataset.nav;
        if (vm < 0) { vm = 11; vy--; } else if (vm > 11) { vm = 0; vy++; }
        build();
      };
    });
    pop.querySelectorAll("[data-wk]").forEach(function (b) {
      b.onclick = function () {
        sel.value = b.dataset.wk;
        sel.dispatchEvent(new Event("change"));
        label();
        close();
      };
    });
  }
  function place() {
    var r = btn.getBoundingClientRect();
    var left = Math.max(8, Math.min(window.innerWidth - pop.offsetWidth - 8, r.right - pop.offsetWidth));
    pop.style.left = left + "px";
    pop.style.top = r.bottom + 6 + "px";
  }
  function open() {
    var c = sel.value || today();
    var d = new Date(c + "T00:00:00Z");
    vy = d.getUTCFullYear(); vm = d.getUTCMonth();
    build();
    pop.style.display = "block";
    place();
  }
  function close() { pop.style.display = "none"; }
  btn.onclick = function (e) { e.stopPropagation(); pop.style.display === "block" ? close() : open(); };
  pop.onclick = function (e) { e.stopPropagation(); };
  document.addEventListener("click", close);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  window.addEventListener("resize", function () { if (pop.style.display === "block") place(); });
  sel.addEventListener("change", label);
  label();
  setInterval(function () { label(); if (pop.style.display === "block") build(); }, 1500);
})();
