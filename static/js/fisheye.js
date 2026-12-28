// Fisheye lens FRAME: a round lens around the shot. The picture itself is not bent.
// Load AFTER camera.js.
const Fisheye = (() => {
  const out = document.createElement("canvas");
  const api = { on: false };

  api.render = (src) => {
    const w = (out.width = src.width), h = (out.height = src.height);
    const c = out.getContext("2d");
    const R = Math.min(h, w * 0.75) / 2;       // size of the round lens
    const ring = (from, to, stops) => {
      const g = c.createRadialGradient(w / 2, h / 2, R * from, w / 2, h / 2, R * to);
      stops.forEach(([at, color]) => g.addColorStop(at, color));
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    };
    c.drawImage(src, 0, 0);
    ring(0.78, 1.08, [[0, "rgba(0,0,0,0)"], [0.4, "rgba(0,0,0,0.55)"], [0.5, "#2a2f3d"],
                      [0.62, "#7d88a8"], [0.74, "#20232e"], [1, "#000000"]]);
    return out;
  };

  /* ---- live view: a lens canvas laid over the video and AR overlay ---- */
  const views = [["preview-video", "ar-overlay-preview"], ["camera-feed", "ar-overlay-capture"]]
    .map(([videoId, arId]) => {
      const video = document.getElementById(videoId);
      const ar = document.getElementById(arId);
      const lens = document.createElement("canvas");
      lens.style.cssText =
        "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;z-index:20;display:none;";
      ar.after(lens);
      return { video, ar, lens, flat: document.createElement("canvas") };
    });

  function draw() {
    views.forEach(({ video, ar, lens, flat }) => {
      const w = video.videoWidth, h = video.videoHeight;
      const show = api.on && w > 0 && video.clientWidth > 0;
      lens.style.display = show ? "block" : "none";
      if (!show) return;
      if (flat.width !== w || flat.height !== h) {
        flat.width = lens.width = w;
        flat.height = lens.height = h;
      }
      const ctx = flat.getContext("2d");
      const css = getFilterById(state.filterId).css;
      ctx.save();
      if (cameraFacing !== "environment") { ctx.translate(w, 0); ctx.scale(-1, 1); }
      if ("filter" in ctx) ctx.filter = css;
      else lens.style.filter = css;
      ctx.drawImage(video, 0, 0, w, h);
      ctx.filter = "none";
      ctx.drawImage(ar, 0, 0, w, h);
      ctx.restore();
      lens.getContext("2d").drawImage(api.render(flat), 0, 0);
    });
    requestAnimationFrame(draw);
  }
  draw();

  document.querySelectorAll(".lens-btn").forEach((b) => b.addEventListener("click", () => {
    api.on = !api.on;
    document.querySelectorAll(".lens-btn").forEach((x) => {
      x.textContent = api.on ? "Fisheye lens: on" : "Fisheye lens: off";
    });
  }));
  return api;
})();