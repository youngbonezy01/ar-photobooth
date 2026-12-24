// Fixed strip designs, drawn in code. Load AFTER strip.js and BEFORE app.js.
(() => {
  // same "random" numbers every render, so the pattern doesn't jump around
  const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function dot(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }

  function star(c, x, y, r, fill, line) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const d = i % 2 ? r * 0.45 : r;
      c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.lineWidth = r * 0.12;
    c.strokeStyle = line;
    c.stroke();
  }

  // calls fn once per cell of a jittered grid
  function scatter(W, H, step, seed, fn) {
    const rnd = seeded(seed);
    for (let y = 0; y < H + step; y += step)
      for (let x = 0; x < W + step; x += step)
        fn(x + (rnd() - 0.5) * step * 0.7, y + (rnd() - 0.5) * step * 0.7, rnd);
  }

  const DESIGNS = {
    film: {
      label: "Film", swatch: ["#111111", "#d8d5c8"],
      bg: "#0c0c0c", frame: "#1c1c1c", border: "#444444", text: "#f2efe4",
      art(c, W, H) {
        c.fillStyle = "#c9c7ba";
        for (let y = 10; y < H; y += 34) {
          c.fillRect(6, y, 14, 20);
          c.fillRect(W - 20, y, 14, 20);
        }
      },
    },
    leopard: {
      label: "Leopard", swatch: ["#f7a8c0", "#2b0f2e"],
      bg: "#fbd3cd", frame: "#fff0ee", border: "#2b0f2e", text: "#2b0f2e",
      art(c, W, H) {
        scatter(W, H, 46, 7, (x, y, rnd) => {
          const r = 10 + rnd() * 9;
          dot(c, x, y, r * 0.8, "#e4578c");
          c.strokeStyle = "#2b0f2e";
          c.lineWidth = r * 0.5;
          c.lineCap = "round";
          let a = rnd() * 6;
          for (let i = 0; i < 3; i++, a += 2.1) {
            c.beginPath();
            c.arc(x, y, r, a, a + 1.2);
            c.stroke();
          }
        });
      },
    },
    stars: {
      label: "Stars", swatch: ["#111111", "#ffffff"],
      bg: "#0b0b0b", frame: "#ffffff", border: "#bbbbbb", text: "#111111",
      art(c, W, H) {
        const fills = ["#ffffff", "#000000", "#9a9a9a"];
        scatter(W, H, 56, 11, (x, y, rnd) => {
          const i = Math.floor(rnd() * 3);
          star(c, x, y, 14 + rnd() * 24, fills[i], i === 0 ? "#555555" : "#eeeeee");
        });
      },
    },
    y2k: {
      label: "Y2K", swatch: ["#f59ac2", "#ffffff"],
      bg: "#f59ac2", frame: "#ffe1ee", border: "#ffffff", text: "#8a1550",
      art(c, W, H) {
        scatter(W, H, 52, 23, (x, y, rnd) => {
          const pick = rnd();
          if (pick < 0.3) star(c, x, y, 8 + rnd() * 10, "#ffffff", "#e0609a");
          else if (pick < 0.55) {
            c.font = `${18 + rnd() * 16}px sans-serif`;
            c.textAlign = "center";
            c.fillStyle = "#d81b70";
            c.fillText("♥", x, y);
          } else dot(c, x, y, 2 + rnd() * 4, "#ffffff");
        });
      },
    },
    retro: {
      label: "Retro", swatch: ["#f6ecd4", "#d9694c"],
      bg: "#f6ecd4", frame: "#fffaf0", border: "#27496d", text: "#27496d",
      art(c, W, H) {
        const colors = ["#d9694c", "#27496d", "#f0b35a", "#6fa3a0"];
        c.lineWidth = 16;
        for (let y = -40, i = 0; y < H + 40; y += 44, i++) {
          c.strokeStyle = colors[i % 4];
          c.beginPath();
          for (let x = 0; x <= W; x += 8) c.lineTo(x, y + Math.sin(x / 40) * 12 + x * 0.12);
          c.stroke();
        }
        scatter(W, H, 190, 5, (x, y) => {
          for (let p = 0; p < 8; p++)
            dot(c, x + Math.cos(p * 0.785) * 22, y + Math.sin(p * 0.785) * 22, 12, colors[(x | 0) % 2 ? 0 : 2]);
          dot(c, x, y, 13, "#f6ecd4");
        });
      },
    },
    sunburst: {
      label: "Sunburst", swatch: ["#c8201f", "#23201d"],
      bg: "#d8b894", frame: "#f3e3c8", border: "#23201d", text: "#23201d",
      art(c, W, H) {
        const n = 48, far = W + H;
        for (let i = 0; i < n; i += 2) {
          c.fillStyle = i % 4 ? "#23201d" : "#c8201f";
          c.beginPath();
          c.moveTo(W / 2, H / 2);
          for (const k of [i, i + 1]) {
            const a = (k / n) * Math.PI * 2;
            c.lineTo(W / 2 + Math.cos(a) * far, H / 2 + Math.sin(a) * far);
          }
          c.fill();
        }
      },
    },
  };

  const grid = document.getElementById("template-grid");
  for (const [id, d] of Object.entries(DESIGNS)) {
    STRIP_TEMPLATES[id] = { ...d, accent: d.text };
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "template-swatch";
    btn.dataset.template = id;
    btn.title = d.label;
    btn.setAttribute("aria-label", d.label);
    btn.style.setProperty("--swatch-bg", d.swatch[0]);
    btn.style.setProperty("--swatch-accent", d.swatch[1]);
    grid.appendChild(btn);
  }
})();