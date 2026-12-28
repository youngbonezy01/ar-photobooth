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

// Themed frames, drawn in code. Decorations are clipped so they never cover a shot.
  const PI2 = Math.PI * 2;
  const P = (d) => new Path2D(d);
  const HEART = "M0 9C-15-1-8-13 0-5C8-13 15-1 0 9Z";
  const STAR4 = "M0-10C1-3 3-1 10 0C3 1 1 3 0 10C-1 3-3 1-10 0C-3-1-1-3 0-10Z";
  const STAR5 = "M0-10L3-3 10-3 4 2 6 9 0 5-6 9-4 2-10-3-3-3Z";

  function put(c, x, y, r, angle, draw) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(r / 10, r / 10);
    c.shadowColor = "rgba(0,0,0,0.3)";
    c.shadowBlur = 8;
    c.shadowOffsetY = 3;
    draw(c);
    c.restore();
  }
  function shade(c, light, dark) {
    const g = c.createRadialGradient(-3, -4, 1, 0, 0, 13);
    g.addColorStop(0, light);
    g.addColorStop(1, dark);
    return g;
  }
  // glossy shape with an outline edge
  const gloss = (d, light, dark, edge = "#ffffff") => (c) => {
    c.lineJoin = "round";
    c.lineWidth = 2;
    c.strokeStyle = edge;
    c.stroke(P(d));
    c.shadowColor = "transparent";
    c.fillStyle = shade(c, light, dark);
    c.fill(P(d));
  };
  const bow = (c) => {
    gloss("M0 0C-6-9-12-7-11 0C-12 7-6 8 0 0C6-9 12-7 11 0C12 7 6 8 0 0ZM-1 1L-7 11-4 9-2 12 1 2ZM1 1L7 11 4 9 2 12-1 2Z", "#ffc2e0", "#e0247f")(c);
    gloss("M-2.5-2.5H2.5V2.5H-2.5Z", "#ffd9ec", "#c2186b")(c);
  };
  const cherry = (c) => {
    c.strokeStyle = "#2f8f3a";
    c.lineWidth = 1.3;
    c.stroke(P("M-5 3Q-2-7 6-10M5 4Q3-3 6-10"));
    gloss("M6-10Q0-12-3-7Q3-6 6-10Z", "#8fe07a", "#2f8f3a")(c);
    gloss("M-5 0a5 5 0 1 0 .1 0ZM5 1a5 5 0 1 0 .1 0Z", "#ff8a98", "#b3001f")(c);
  };
  const flower = (light, dark) => (c) => {
    for (let i = 0; i < 5; i++) {
      c.rotate(PI2 / 5);
      gloss("M0 0C-8-3-7-11 0-10C7-11 8-3 0 0Z", light, dark)(c);
    }
    c.fillStyle = shade(c, "#fff27a", "#ff9f1a");
    c.beginPath();
    c.arc(0, 0, 2.8, 0, PI2);
    c.fill();
  };
  const leaf = (c) => {
    gloss("M0 11C-12 6-11-7 0-11C11-7 12 6 0 11Z", "#6fd66a", "#12703a", "#0f5c30")(c);
    c.strokeStyle = "#0f5c30";
    c.lineWidth = 0.8;
    c.stroke(P("M0 11V-9M0 5L-7 0M0 5L7 0M0 0L-7-5M0 0L7-5"));
  };
  const shell = (c) => {
    gloss("M0 9L-10-1C-10-13 10-13 10-1Z", "#fff4ea", "#f0a58a")(c);
    c.strokeStyle = "#c97b63";
    c.lineWidth = 0.6;
    c.stroke(P("M0 9L-7-6M0 9L-3-9M0 9V-10M0 9L3-9M0 9L7-6"));
  };
  const disco = (c) => {
    c.fillStyle = shade(c, "#ffffff", "#7c86a8");
    c.beginPath();
    c.arc(0, 0, 10, 0, PI2);
    c.fill();
    c.shadowColor = "transparent";
    c.clip();
    const tiles = ["#ffffff", "#b9c4e6", "#8d98bd", "#f3c9ee", "#bfeaff"];
    for (let x = -10; x < 10; x += 2.5)
      for (let y = -10; y < 10; y += 2.5) {
        c.globalAlpha = 0.6;
        c.fillStyle = tiles[Math.abs((x * 7 + y * 3) | 0) % 5];
        c.fillRect(x + 0.2, y + 0.2, 2.1, 2.1);
      }
    c.globalAlpha = 1;
  };
  const flags = (c) => {
    [-1, 1].forEach((side) => {
      c.save();
      c.scale(side, 1);
      c.rotate(0.5);
      c.fillStyle = "#c9c9c9";
      c.fillRect(-0.6, -10, 1.2, 21);
      for (let x = 0; x < 4; x++)
        for (let y = 0; y < 3; y++) {
          c.fillStyle = (x + y) % 2 ? "#111111" : "#ffffff";
          c.fillRect(0.6 + x * 2.6, -10 + y * 2.6, 2.6, 2.6);
        }
      c.restore();
    });
  };

  // where the photos are, worked out from the strip layout
  const slots = (L) => {
    const list = [];
    const rows = Math.round((L.gridH + L.gap) / (L.slotH + L.gap));
    const cols = Math.round((L.W - L.margin * 2 + L.gap) / (L.slotW + L.gap));
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++)
        list.push([L.margin + i * (L.slotW + L.gap), L.margin + j * (L.slotH + L.gap)]);
    return list;
  };

  // outline around each photo + big corner clusters + mixed small pieces down the sides
  function frame(c, L, t) {
    const rnd = seeded(t.seed), m = L.margin;
    c.strokeStyle = t.line;
    c.lineWidth = 9;
    slots(L).forEach(([x, y]) => c.strokeRect(x - 5, y - 5, L.slotW + 10, L.slotH + 10));

    const clip = new Path2D();
    clip.rect(0, 0, L.W, L.H);
    slots(L).forEach(([x, y]) => clip.rect(x, y, L.slotW, L.slotH));
    c.clip(clip, "evenodd");

    for (const side of [34, L.W - 34])
      for (let y = 150, i = side > 40 ? 1 : 0; y < L.H - 230; y += 95 + rnd() * 50, i++)
        put(c, side + (rnd() - 0.5) * 22, y, 17 + rnd() * 19, (rnd() - 0.5) * 0.9, t.small[i % t.small.length]);

    // corners: [x, y, size, tilt]
    const spots = [
      [48, 48, 58, -0.3], [L.W - 48, 44, 48, 0.3], [130, 36, 28, 0.2],
      [62, L.H - 105, 70, -0.25], [L.W - 62, L.H - 110, 66, 0.25],
      [135, L.H - 45, 38, 0.3], [L.W - 140, L.H - 42, 40, -0.3],
    ];
    spots.forEach(([x, y, r, a], i) => put(c, x, y, r, a, t.big[i % t.big.length]));
  }

  const theme = (label, o) => ({
    label, margin: 72, swatch: o.swatch, bg: o.bg, frame: o.panel,
    border: "#ffffff", text: o.text, art: o.art,
    deco: (c, L) => frame(c, L, o),
  });
  const fade = (c, W, H, colors) => {
    const g = c.createLinearGradient(0, 0, W, H);
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  };

  const redHeart = gloss(HEART, "#ff9aab", "#d1002f");
  const gold = gloss(STAR5, "#fff6a8", "#ffaa00", "#111111");
  const chrome = gloss(STAR4, "#ffffff", "#8c9ac4");
  const pinkStar = gloss(STAR5, "#ffffff", "#ff8cc6");

  Object.assign(DESIGNS, {
    checkered: theme("Checkered", {
      seed: 3, swatch: ["#111111", "#ffffff"], bg: "#ffffff", panel: "#ffffff", text: "#111111", line: "#e0102f",
      art(c, W, H) {
        c.fillStyle = "#111111";
        for (let y = 0; y < H; y += 24)
          for (let x = (y / 24) % 2 ? 24 : 0; x < W; x += 48) c.fillRect(x, y, 24, 24);
      },
      big: [cherry, gold, redHeart, flags, flags, redHeart, cherry],
      small: [redHeart, gold, cherry],
    }),
    summer: theme("Summer", {
      seed: 8, swatch: ["#19b5d8", "#ffd45c"], bg: "#35c1df", panel: "#fff3d1", text: "#0b5d7a", line: "#ffffff",
      art(c, W, H) {
        fade(c, W, H, ["#1aa9d6", "#63d3e6", "#c9f1ee"]);
        const rnd = seeded(19);
        c.strokeStyle = "rgba(255,255,255,0.35)";
        c.lineWidth = 3;
        for (let i = 0; i < W * H / 2500; i++) {
          const x = rnd() * W, y = rnd() * H, s = 12 + rnd() * 25;
          c.beginPath();
          c.moveTo(x, y);
          c.quadraticCurveTo(x + s / 2, y - s / 3, x + s, y);
          c.stroke();
        }
      },
      big: [flower("#ffffff", "#ffd23f"), gloss(STAR5, "#ffc077", "#f26a1b"), leaf, leaf,
            flower("#ffc4dc", "#ff4f8f"), flower("#ffffff", "#ffd23f"), shell],
      small: [flower("#ffc4dc", "#ff4f8f"), shell, gloss(STAR5, "#ffc077", "#f26a1b"), leaf],
    }),
    dreampink: theme("Dream Pink", {
      seed: 14, swatch: ["#f0148c", "#fff2a8"], bg: "#f0148c", panel: "#ffe3f1", text: "#b0005c", line: "#fff2a8",
      art(c, W, H) {
        fade(c, W, H, ["#ff3fa4", "#e8007f"]);
        scatter(W, H, 46, 31, (x, y, rnd) => dot(c, x, y, 1 + rnd() * 2, "rgba(255,255,255,0.7)"));
      },
      big: [bow, gloss(HEART, "#fffbd0", "#ffd23f"), pinkStar, bow, bow, chrome, gloss(HEART, "#ffd0e8", "#ff5fae")],
      small: [pinkStar, gloss(HEART, "#fffbd0", "#ffd23f"), bow, chrome],
    }),
    glitter: theme("Glitter", {
      seed: 27, swatch: ["#b79cff", "#bfeaff"], bg: "#b9a6f2", panel: "#f6efff", text: "#4a2a91", line: "#e9fbff",
      art(c, W, H) {
        fade(c, W, H, ["#9fd8ff", "#c7a6ff", "#ffaede", "#9fc4ff"]);
        const colors = ["#ffffff", "#fff0a8", "#ffd6f5", "#7f6ad6"];
        scatter(W, H, 11, 41, (x, y, rnd) =>
          dot(c, x, y, 0.5 + rnd() * 2, colors[Math.floor(rnd() * 4)]));
      },
      big: [disco, chrome, chrome, disco, disco, chrome, bow],
      small: [chrome, gloss(HEART, "#ffffff", "#9aa6d6"), chrome, disco],
    }),
  });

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