// Althea's Canva strips (3 to 6 shots). Load AFTER strip-designs.js and BEFORE app.js.
(() => {
  const SHOTS = 3;
  const W = 600, H = 1800;
  const STEP = 498;   // distance from one photo window to the next
  // photo windows in each PNG: [x, y, width, height]
  const WINDOWS = [[102, 108, 398, 394], [102, 606, 398, 394], [101, 1104, 399, 394]];
  const FRAMES = {
    "photo-pastel":   { label: "Pastel",   file: "pastel", cut: 201,   text: "#5a3d8a", panel: "#f1e9ff", swatch: ["#c9b4f0", "#f5c6e6"] },
    "photo-night":    { label: "Night",    file: "night", cut: 659,    text: "#1f2a4d", panel: "#e8ecf7", swatch: ["#000000", "#c9d0e8"] },
    "photo-tropical": { label: "Tropical", file: "tropical", cut: 136, text: "#0b5d4a", panel: "#fff6d8", swatch: ["#f08cc8", "#f9d75c"] },
    "photo-pink":     { label: "Pink",     file: "pink", cut: 707,     text: "#b0005c", panel: "#ffe3f1", swatch: ["#d6187c", "#f48cbc"] },
    "photo-pop":      { label: "Pop",      file: "pop", cut: 196,      text: "#b0005c", panel: "#ffe3f1", swatch: ["#111111", "#ff2199"] },
    "photo-gold":    { label: "Gold Swirl", file: "gold",    big: true, text: "#5a2d6e", panel: "#fbeefa", swatch: ["#7a4a94", "#e9b96e"] },
    "photo-berry":   { label: "Berry",      file: "berry",   big: true, text: "#8a0f45", panel: "#ffe3f1", swatch: ["#2a0414", "#d6336c"] },
    "photo-scarlet": { label: "Scarlet",    file: "scarlet", big: true, text: "#7a0d12", panel: "#fbeade", swatch: ["#170506", "#b3121d"] },
  };

  const images = {};
  const load = (src) => images[src] || (images[src] = new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => { delete images[src]; fail(new Error("Could not load " + src)); };
    img.src = src;
  }));

  const grid = document.getElementById("template-grid");
  for (const [id, f] of Object.entries(FRAMES)) {
    STRIP_TEMPLATES[id] = { bg: f.swatch[0], frame: "#fff", border: "#fff", text: f.text, accent: f.text };
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "template-swatch";
    btn.dataset.template = id;
    btn.title = f.label;
    btn.setAttribute("aria-label", btn.title);
    btn.style.setProperty("--swatch-bg", f.swatch[0]);
    btn.style.setProperty("--swatch-accent", f.swatch[1]);
    grid.appendChild(btn);
  }

  // remove the Checkered and Summer styles
  ["checkered", "summer"].forEach((id) => {
    delete STRIP_TEMPLATES[id];
    grid.querySelector(`[data-template="${id}"]`)?.remove();
  });

  /* ---- fonts for the text on any strip ---- */
  const FONTS = {
    "Clean":   { family: "Fredoka",          style: "600" },
    "Script":  { family: "Pacifico",         style: "400" },
    "Pop":     { family: "Bangers",          style: "400" },
    "Elegant": { family: "Playfair Display", style: "italic 700" },
  };
  let font = FONTS.Clean;
  window.stripFontCss = (size) => `${font.style} ${size}px '${font.family}', sans-serif`;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "https://fonts.googleapis.com/css2?family=Fredoka:wght@600&family=Pacifico&family=Bangers&family=Playfair+Display:ital,wght@1,700&display=swap";
  document.head.appendChild(link);

  function addFontPicker() {
    const card = document.querySelector(".strip-text-card");
    if (!card) return;
    const style = document.createElement("style");
    style.textContent = `
      .font-dd { margin-top: 14px; }
      .font-dd summary, .font-dd button { display: flex; justify-content: space-between; align-items: center;
        width: 100%; box-sizing: border-box; padding: 12px 16px; border: 3px solid #111; border-radius: 14px;
        background: #fff; color: #111; font-size: 18px; cursor: pointer; list-style: none; }
      .font-dd summary { box-shadow: 4px 4px 0 #111; }
      .font-dd summary::-webkit-details-marker { display: none; }
      .font-dd summary::after { content: "▾"; color: #ff5fb7; font-size: 20px; }
      .font-dd[open] summary::after { content: "▴"; }
      .font-dd div { display: grid; gap: 8px; margin-top: 10px; padding: 10px; border: 3px solid #111;
        border-radius: 18px; background: #ffe3f1; box-shadow: 4px 4px 0 #8b5cf6; }
      .font-dd button.active { background: #ff5fb7; }
      .font-dd button.active::after { content: "✓"; }
    `;
    document.head.appendChild(style);

    const dd = document.createElement("details");
    dd.className = "font-dd";
    dd.innerHTML = "<summary></summary><div></div>";
    const [summary, menu] = dd.children;
    const look = (el, name) => {
      el.textContent = name;
      el.style.font = `${FONTS[name].style} 18px '${FONTS[name].family}', sans-serif`;
    };
    look(summary, "Clean");
    Object.keys(FONTS).forEach((name, i) => {
      const b = document.createElement("button");
      b.type = "button";
      look(b, name);
      if (i === 0) b.className = "active";
      b.addEventListener("click", async () => {
        font = FONTS[name];
        look(summary, name);
        menu.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
        dd.open = false;
        await document.fonts.load(window.stripFontCss(40)).catch(() => {});
        renderStrip(state.template);
      });
      menu.appendChild(b);
    });
    card.appendChild(dd);
  }

  /* ---- sticker size slider (replaces S M L XL) ---- */
  function addSizeSlider() {
    const picker = document.getElementById("sticker-grid");
    const old = picker.previousElementSibling;
    if (old && old.classList.contains("sticker-grid")) old.remove();
    const row = document.createElement("label");
    row.style.cssText = "display:flex;align-items:center;gap:12px;margin-bottom:16px;font-weight:700";
    row.innerHTML = `Size <input type="range" min="20" max="160" value="${state.stickerSize}" style="flex:1;accent-color:#ff5fb7">`;
    const input = row.querySelector("input");
    input.addEventListener("input", () => {
      state.stickerSize = Number(input.value);
      const last = state.stickers[state.stickers.length - 1];
      if (last && !sharedStickersOn()) {   // solo: resize the last sticker live
        last.size = state.stickerSize;
        renderStrip(state.template);
      }
    });
    picker.before(row);
  }

  const extras = () => { addFontPicker(); addSizeSlider(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", extras);
  else extras();

  const drawCodeStrip = renderStrip;
  let ticket = 0;

  renderStrip = async function (id) {
    const mine = ++ticket;
    const people = state.participants;
    const rows = Math.max(0, ...people.map((p) => p.shots.length));
    const f = FRAMES[id];
    if (!f || rows === 0) {
      renderTicket++; // cancel any older drawing
      return drawCodeStrip(id);
    }
    state.template = id;
    const own = ++renderTicket;
    const overlay = await load(`/static/images/frames/${f.file}${rows > SHOTS ? "-" + rows : ""}.png`);
    const shots = await Promise.all(people.map((p) =>
      Promise.all(p.shots.map((s) => (s ? load(s) : null)))));
    await document.fonts.ready;
    if (mine !== ticket || own !== renderTicket) return;

    const canvas = document.getElementById("strip-canvas");
    const ctx = canvas.getContext("2d");
    canvas.width = W * people.length;   // booth: one strip per friend, side by side
    // 4 to 6 shots use their own picture, e.g. pink-6.png
    const extra = Math.max(0, rows - SHOTS);
    const fullH = H + extra * STEP;
    canvas.height = fullH;
    applyStripDisplaySize(canvas, people.length);
    const text = cleanStripText(state.stripText);

    people.forEach((person, i) => {
      ctx.save();
      ctx.translate(i * W, 0);
      // big: background goes under, so the large windows cover the old white frames
      if (f.big) ctx.drawImage(overlay, 0, 0, W, fullH);
      for (let r = 0; r < SHOTS + extra; r++) {
        const [x, top, w, h] = f.big ? [30, 66, 540, 480] : WINDOWS[0];
        const y = top + r * STEP;
        const img = shots[i][r];
        ctx.fillStyle = "#e8e8e8";
        ctx.fillRect(x, y, w, h);
        if (img) {
          const { sx, sy, sw, sh } = coverRect(img, w, h);
          ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
        }
        if (f.big) {
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 5;
          ctx.strokeRect(x, y, w, h);
        }
      }
      if (!f.big) ctx.drawImage(overlay, 0, 0, W, fullH); // your design goes on top
      ctx.translate(0, extra * STEP); // text box moves down with the bottom

      // text box at the bottom (same style as the pink strip)
      ctx.fillStyle = f.panel;
      roundedRectPath(ctx, 40, 1622, 520, 150, 18);
      ctx.fill();

      ctx.fillStyle = f.text;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      const main = people.length > 1 ? String(person.name || "").slice(0, 14) : text;
      if (main) {
        let size = 42;
        ctx.font = window.stripFontCss(size);
        while (size > 20 && ctx.measureText(main).width > 480) ctx.font = window.stripFontCss(--size);
        ctx.fillText(main, W / 2, 1678);
      }
      ctx.font = "600 18px 'Nunito', sans-serif";
      ctx.globalAlpha = 0.75;
      ctx.fillText(new Date().toLocaleDateString(undefined,
        { year: "numeric", month: "short", day: "numeric" }), W / 2, main ? 1712 : 1680);
      ctx.globalAlpha = 1;
      ctx.font = "italic 600 38px 'Cormorant Garamond', serif";
      ctx.fillText("teytals", W / 2, main ? 1755 : 1735);
      ctx.restore();
    });

    
  /* ---- loading spinner while a strip is being built ---- */
  const loader = document.createElement("div");
  loader.style.cssText = "position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;pointer-events:none";
  loader.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;gap:14px;padding:22px 28px;background:#ffe3f1;color:#111;border:3px solid #111;border-radius:18px;box-shadow:6px 6px 0 #8b5cf6;font-weight:700">
      <div class="spin" style="width:42px;height:42px;border:6px solid #fff;border-top-color:#ff5fb7;border-radius:50%"></div>
      Building your strip...
    </div>`;
  document.body.appendChild(loader);
  loader.querySelector(".spin").animate({ transform: "rotate(360deg)" }, { duration: 800, iterations: Infinity });

  const buildStrip = renderStrip;
  let busy = 0;
  renderStrip = async function (id) {
    busy++;
    // only show it if the wait is noticeable, so it doesn't flicker
    const timer = setTimeout(() => { loader.style.display = "flex"; }, 200);
    try {
      await buildStrip(id);
    } finally {
      clearTimeout(timer);
      if (--busy === 0) loader.style.display = "none";
    }
  };

  /* ---- download the chosen design while the shots are being taken ---- */
  const shoot = runShotSequence;
  runShotSequence = function () {
    const f = FRAMES[state.template];
    if (f) {
      const n = state.totalShots > SHOTS ? "-" + state.totalShots : "";
      load(`/static/images/frames/${f.file}${n}.png`).catch(() => {});
    }
    return shoot();
  };

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    state.stickers.forEach((st) => {
      ctx.font = `${st.size || 40}px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif`;
      ctx.fillText(st.glyph, st.xPct * canvas.width, st.yPct * fullH);
    });
  };
})();