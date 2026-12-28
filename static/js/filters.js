// Filter presets. `css` is applied live to the <video> preview and baked
// into the captured canvas frame so what you see is what you get.
const FILTERS = [
  { id: "original",  label: "Original",     css: "none" },
  { id: "fuji",      label: "Fuji Cam",     css: "contrast(1.1) saturate(1.18) brightness(1.04) sepia(0.08)", fx: drawFuji },
  { id: "bw",        label: "B & W",        css: "grayscale(1) contrast(1.05)" },
  { id: "sepia",     label: "Vintage",      css: "sepia(0.55) contrast(1.05) saturate(1.1)" },
  { id: "warm",      label: "Warm Glow",    css: "saturate(1.25) brightness(1.05) hue-rotate(-6deg)" },
  { id: "cool",      label: "Cool Tone",    css: "saturate(1.1) brightness(1.02) hue-rotate(12deg)" },
  { id: "contrast",  label: "High Contrast",css: "contrast(1.35) saturate(1.15)" },
  { id: "soft",      label: "Soft Film",    css: "contrast(0.95) brightness(1.08) saturate(0.9) blur(0.3px)" },
  { id: "rosy",      label: "Rosy Pink",    css: "sepia(0.3) saturate(1.4) hue-rotate(-20deg) brightness(1.05)" },
  { id: "golden",    label: "Golden Hour",  css: "sepia(0.35) saturate(1.3) brightness(1.1) hue-rotate(-8deg)" },
  { id: "noir",      label: "Noir",         css: "grayscale(1) contrast(1.4) brightness(0.92)" },
  { id: "faded",     label: "Faded",        css: "contrast(0.85) saturate(0.7) brightness(1.1) sepia(0.15)" },
  { id: "dreamy",    label: "Dreamy",       css: "brightness(1.12) saturate(1.15) contrast(0.9) blur(0.5px)" },
  { id: "glare",     label: "Film Glare",   css: "contrast(0.95) brightness(1.06) saturate(1.1) sepia(0.15)", fx: drawGlare },
  { id: "vhs",       label: "VHS",          css: "saturate(1.45) contrast(1.15) brightness(1.02) blur(0.6px)", fx: drawVHS },
  { id: "aesthetic", label: "Aesthetic",    css: "brightness(1.08) contrast(0.9) saturate(0.85) sepia(0.2) hue-rotate(-10deg)", fx: drawAesthetic },
  { id: "grainy",    label: "Grainy",       css: "contrast(1.08) saturate(0.85) brightness(1.03)", fx: drawGrainy },
  { id: "disposable",label: "Disposable",   css: "contrast(1.2) saturate(1.2) brightness(1.08) sepia(0.2)", fx: drawDisposable },
  { id: "y2k",       label: "Y2K Digicam",  css: "brightness(1.15) contrast(1.1) saturate(1.15) hue-rotate(6deg)", fx: drawY2K },
  { id: "peach",     label: "Peach Glow",   css: "brightness(1.1) contrast(0.93) saturate(1.15)", fx: drawPeach },
  { id: "exposure",  label: "Exposure",     css: "brightness(0.72) contrast(1.2) saturate(0.9)", fx: drawVignette },
];

function getFilterById(id) {
  return FILTERS.find(f => f.id === id) || FILTERS[0];
}

function buildFilterGrid() {
  const grid = document.getElementById("filter-grid");
  grid.innerHTML = "";
  FILTERS.forEach((f) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "filter-chip" + (f.id === state.filterId ? " active" : "");
    chip.textContent = f.label;
    chip.dataset.filterId = f.id;
    chip.addEventListener("click", () => {
      state.filterId = f.id;
      [...grid.children].forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
    });
    grid.appendChild(chip);
  });
}

/* ---------- overlay effects (things CSS filters can't do) ---------- */
function fillArea(ctx, w, h, style, mode) {
  ctx.save();
  ctx.globalCompositeOperation = mode || "source-over";
  ctx.fillStyle = style;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function radial(ctx, x, y, r0, r1, inner, outer) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  return g;
}

function drawGlare(ctx, w, h) {
  // warm light leak from the top right, pink leak from the bottom left
  fillArea(ctx, w, h, radial(ctx, w * 0.95, h * 0.05, 0, w * 0.75,
    "rgba(255,190,90,0.75)", "rgba(255,120,60,0)"), "screen");
  fillArea(ctx, w, h, radial(ctx, 0, h, 0, w * 0.55,
    "rgba(255,90,150,0.45)", "rgba(255,90,150,0)"), "screen");
  // soft diagonal streak
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0.38, "rgba(255,255,255,0)");
  g.addColorStop(0.48, "rgba(255,240,220,0.28)");
  g.addColorStop(0.58, "rgba(255,255,255,0)");
  fillArea(ctx, w, h, g, "screen");
}

function drawVHS(ctx, w, h) {
  const u = h / 720; // scale everything to the frame size

  // scan lines
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  for (let y = 0; y < h; y += 6 * u) ctx.fillRect(0, y, w, 2 * u);

  // tape noise
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  for (let i = 0; i < 220; i++) {
    ctx.fillRect(Math.random() * w, Math.random() * h, (2 + Math.random() * 8) * u, 2 * u);
  }

  // tracking band near the bottom
  ctx.fillStyle = "rgba(255,255,255,0.10)";
  ctx.fillRect(0, h * 0.82, w, 18 * u);

  // camcorder text
  const now = new Date();
  const date = now.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }).toUpperCase();
  ctx.font = `bold ${Math.round(34 * u)}px "Courier New", monospace`;
  ctx.fillStyle = "#fff";
  ctx.shadowColor = "rgba(255,0,80,0.9)";
  ctx.shadowOffsetX = 3 * u;
  ctx.fillText("PLAY \u25B6", 30 * u, 55 * u);
  ctx.fillText(date, 30 * u, h - 30 * u);
  ctx.restore();
}

function drawAesthetic(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "rgba(255,170,210,0.35)");
  g.addColorStop(1, "rgba(175,140,255,0.35)");
  fillArea(ctx, w, h, g, "soft-light");
  fillArea(ctx, w, h, radial(ctx, w / 2, h * 0.4, 0, w * 0.7,
    "rgba(255,235,245,0.22)", "rgba(255,235,245,0)"), "screen");
}

function drawVignette(ctx, w, h) {
  fillArea(ctx, w, h, radial(ctx, w / 2, h / 2, h * 0.3, w * 0.7,
    "rgba(0,0,0,0)", "rgba(0,0,0,0.6)"));
}

// One noise tile, made once and reused.
let grainTile = null;
function drawGrain(ctx, w, h, alpha, mode) {
  if (!grainTile) {
    grainTile = document.createElement("canvas");
    grainTile.width = grainTile.height = 256;
    const g = grainTile.getContext("2d");
    const img = g.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }
  const x = Math.random() * 256;
  const y = Math.random() * 256;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = mode || "source-over";
  ctx.translate(-x, -y); // shifts the grain so it "moves" on the live camera
  ctx.fillStyle = ctx.createPattern(grainTile, "repeat");
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

function drawGrainy(ctx, w, h) {
  drawGrain(ctx, w, h, 0.45, "overlay");
}

function drawFuji(ctx, w, h) {
  // film-camera look: green-teal cast, soft highlights, fine grain
  fillArea(ctx, w, h, "rgba(40,170,140,0.28)", "soft-light");
  fillArea(ctx, w, h, radial(ctx, w / 2, h * 0.4, 0, w * 0.7,
    "rgba(255,245,225,0.12)", "rgba(255,245,225,0)"), "screen");
  drawGrain(ctx, w, h, 0.07);
}

function drawDisposable(ctx, w, h) {
  const u = h / 720;
  drawGrain(ctx, w, h, 0.08);
  drawVignette(ctx, w, h);
  // orange date stamp, like an old film camera
  const d = new Date();
  const stamp = `${String(d.getMonth() + 1).padStart(2, "0")} ${String(d.getDate()).padStart(2, "0")} '${String(d.getFullYear()).slice(2)}`;
  ctx.save();
  ctx.font = `bold ${Math.round(36 * u)}px "Courier New", monospace`;
  ctx.textAlign = "right";
  ctx.fillStyle = "#ff9a2e";
  ctx.shadowColor = "rgba(255,90,0,0.9)";
  ctx.shadowBlur = 8 * u;
  ctx.fillText(stamp, w - 30 * u, h - 30 * u);
  ctx.restore();
}

function drawY2K(ctx, w, h) {
  const u = h / 720;
  // [x, y, size] kept near the edges so faces stay clear
  const stars = [[0.08, 0.14, 34], [0.91, 0.2, 24], [0.86, 0.72, 38], [0.12, 0.8, 22], [0.78, 0.08, 16]];
  ctx.save();
  ctx.fillStyle = "#fff";
  ctx.shadowColor = "rgba(255,150,230,0.95)";
  ctx.shadowBlur = 18 * u;
  stars.forEach(([px, py, size]) => {
    const x = px * w, y = py * h, r = size * u;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.fill();
  });
  ctx.restore();
}

function drawPeach(ctx, w, h) {
  fillArea(ctx, w, h, "rgba(255,160,130,0.35)", "soft-light");
  fillArea(ctx, w, h, radial(ctx, w / 2, h * 0.35, 0, w * 0.65,
    "rgba(255,210,190,0.22)", "rgba(255,210,190,0)"), "screen");
}

// Called by captureFrame() so the effect is saved into the photo.
function drawFilterEffect(ctx, w, h) {
  const fx = getFilterById(state.filterId).fx;
  if (fx) fx(ctx, w, h);
}

/* ---------- live effect on top of the camera ---------- */
// Note: "screen"/"soft-light" blend with the camera through CSS here.
const LIVE_BLEND = { glare: "screen", fuji: "soft-light", aesthetic: "soft-light", grainy: "overlay", peach: "soft-light" };

["preview-video", "camera-feed"].forEach((videoId) => {
  const video = document.getElementById(videoId);
  if (!video) return;

  const layer = document.createElement("canvas");
  layer.style.cssText = "position:absolute;pointer-events:none;z-index:21;";
  video.parentElement.appendChild(layer);
  const ctx = layer.getContext("2d");

  setInterval(() => {
    const w = video.clientWidth;
    const h = video.clientHeight;
    if (!w || !h) return; // screen is hidden

    layer.width = 960; // drawing size; also clears the last frame
    layer.height = Math.round((960 * h) / w);
    layer.style.left = video.offsetLeft + "px";
    layer.style.top = video.offsetTop + "px";
    layer.style.width = w + "px";
    layer.style.height = h + "px";
    layer.style.mixBlendMode = LIVE_BLEND[state.filterId] || "normal";
    drawFilterEffect(ctx, layer.width, layer.height);
  }, 120);
});