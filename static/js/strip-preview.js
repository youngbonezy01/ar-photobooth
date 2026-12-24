// Live strip preview on the review screen.
// Load AFTER strip-designs.js and BEFORE app.js.
(() => {
  const preview = document.createElement("canvas");
  preview.style.cssText =
    "display:block;margin:0 auto 34px;max-width:100%;max-height:520px;" +
    "border:4px solid #111;box-shadow:10px 10px 0 #8b5cf6";
  document.querySelector(".template-card").before(preview);

  // Draws the real strip, then copies it, so the preview matches the download.
  async function update() {
    await renderStrip(state.template);
    const strip = document.getElementById("strip-canvas");
    preview.width = strip.width;
    preview.height = strip.height;
    preview.getContext("2d").drawImage(strip, 0, 0);
  }

  // redraw when the review screen is filled (including after a retake)
  const showThumbnails = renderShotThumbnails;
  renderShotThumbnails = () => {
    showThumbnails();
    update();
  };

  // redraw when a style is picked
  document.getElementById("template-grid").addEventListener("click", (e) => {
    if (e.target.closest(".template-swatch")) update();
  });
})();