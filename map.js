// Original isometric city view. The freight corridor is a schematic, not a tile dump.
const city = (() => {
  const view = document.querySelector("#city"),
    box = view.parentNode,
    tags = document.querySelector("#labels");
  const base = document.createElement("canvas");
  base.width = 2000;
  base.height = 1500;
  let g = base.getContext("2d"),
    seed = 1279,
    scale = 1,
    zoom = 1,
    cx = 0,
    cy = 0,
    wx = 0,
    wy = 0;
  let cargo = [],
    stopped = false,
    running = false,
    population = 100,
    current = -1;
  const rng = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const P = (u, v) => [500 + (u - v) * 47, 357 + (u + v) * 23.5],
    dx = (x, y, w = 0, h = 0) => [x + w - h, y + (w + h) / 2];
  function poly(color, ...ps) {
    g.fillStyle = color;
    g.beginPath();
    ps.forEach(([x, y]) => g.lineTo(x, y));
    g.closePath();
    g.fill();
  }
  function line(color, w, ...ps) {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.beginPath();
    ps.forEach(([x, y]) => g.lineTo(x, y));
    g.stroke();
  }
  function dot(c, x, y, a, b = a) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
    g.fill();
  }
  function rect(c, x, y, w, h) {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  }
  function tile(x, y, w, d, c) {
    poly(
      c,
      [x - w + d, y - (w + d) / 2],
      [x + w + d, y + (w - d) / 2],
      [x + w - d, y + (w + d) / 2],
      [x - w - d, y + (d - w) / 2],
    );
  }
  function block(x, y, w, d, h, left, right, roof) {
    let a = [x - w - d, y + (d - w) / 2],
      b = [x + w - d, y + (w + d) / 2],
      c = [x + w + d, y + (w - d) / 2];
    let t = (p) => [p[0], p[1] - h];
    poly(left, a, b, t(b), t(a));
    poly(right, b, c, t(c), t(b));
    tile(x, y - h, w, d, roof);
  }
  function cylinder(x, y, r, h, c, shade, top) {
    dot(shade, x, y, r, r / 2);
    rect(shade, x - r, y - h, 2 * r, h);
    rect(c, x - r, y - h, r * 1.25, h);
    dot(top, x, y - h, r, r / 2);
  }
  function tree(x, y, s = 1) {
    dot("#437a514f", x + 4 * s, y + 1, 13 * s, 5 * s);
    rect("#805f48", x - 2 * s, y - 15 * s, 4 * s, 16 * s);
    const pine = rng() < 0.3;
    if (pine) {
      for (let k = 0; k < 3; k++) {
        let w = (12 - k * 2) * s,
          yy = y - (6 + 8 * k) * s;
        poly(
          "#275f49",
          [x - w, yy],
          [x, yy - 22 * s],
          [x + w, yy],
          [x + 1, yy + 4 * s],
        );
        poly(
          k === 2 ? "#65a545" : "#438a48",
          [x - w, yy],
          [x, yy - 22 * s],
          [x + 1, yy + 3 * s],
        );
      }
    } else {
      let colors =
        rng() < 0.35
          ? ["#468242", "#86bb46", "#b2d75c"]
          : ["#337b49", "#60a64a", "#94ca54"];
      dot(colors[0], x, y - 15 * s, 11 * s, 12 * s);
      dot(colors[1], x - 2 * s, y - 19 * s, 10 * s, 11 * s);
      dot(colors[2], x - 5 * s, y - 23 * s, 6 * s, 6 * s);
    }
  }
  function windows(x, y, w, d, h, levels, c = "#436074") {
    for (let j = 0; j < levels; j++) {
      for (let side of [-1, 1]) {
        let a = side === 1 ? d : w,
          n = Math.max(1, Math.floor(a / 6));
        for (let k = 0; k < n; k++) {
          let b = ((k + 0.5) * a * 2) / n,
            xx = x + w - d + side * b,
            yy = y + (w + d) / 2 - b / 2 - h + 8 + j * 13;
          let col = rng() < 0.18 ? "#ffde89" : c;
          line(col, 5, [xx - 3, yy + side * 1.5], [xx + 3, yy - side * 1.5]);
          line(
            "#ffffff99",
            1.2,
            [xx - 4, yy + side * 2 + 3],
            [xx + 4, yy - side * 2 + 3],
          );
        }
      }
    }
  }
  function tower(x, y, w, d, h, color = 0) {
    const palettes = [
      ["#f9e5b7", "#d39d76", "#f7ecd7", "#44687a"],
      ["#e1efde", "#9bb6a6", "#f6f3d9", "#527484"],
      ["#bad5e1", "#7192a4", "#d9edf2", "#446884"],
      ["#fac187", "#c37b5f", "#fdedcc", "#346473"],
    ];
    let [a, b, r, c] = palettes[color];
    tile(x + 7, y + 2, w + 5, d + 5, "#43684949");
    block(x, y, w, d, h, a, b, r);
    windows(x, y, w, d, h, Math.floor((h - 4) / 13), c);
    block(x, y - h, w + 1, d + 1, 4, "#eeeece", "#98a697", r);
    tile(x, y - h - 4, w - 2, d - 2, "#adb8ad");
    block(
      x - 3,
      y - h - 5,
      w * 0.48,
      d * 0.54,
      5,
      "#edf1dc",
      "#a7b6ac",
      "#f6f6e1",
    );
    rect("#587073", x - 2, y - h - 19, 2, 11);
  }
  function house(x, y, s, pal = 0) {
    const colors = [
      ["#e57d4f", "#a84c3d", "#ffad66"],
      ["#508398", "#315c73", "#8eb1b4"],
      ["#cd5750", "#974239", "#f88860"],
      ["#509e90", "#346d68", "#74b8a5"],
      ["#e0a04c", "#ba7142", "#ffd67e"],
    ][pal];
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    tile(4, 2, 19, 14, "#45694555");
    block(0, 0, 16, 12, 20, "#fff2cf", "#d8bb8c", "#f9ecce");
    windows(0, 0, 16, 12, 20, 1);
    line("#935d47", 9, [-5, 9], [-5, 0]);
    poly("#f2d8a6", [4, -6], [16, -25], [28, -18]);
    poly(colors[1], [5, -5], [31, -18], [19, -29]);
    poly(colors[0], [-31, -22], [5, -4], [19, -29], [-17, -47]);
    for (let i = 1; i < 5; i++)
      line(
        "#722e282f",
        1,
        [-31 + i * 2.8, -22 - i * 5],
        [5 + i * 2.8, -4 - i * 5],
      );
    line(colors[2], 3, [-17, -47], [19, -29]);
    block(-6, -34, 3, 3, 12, "#f4d2ad", "#b47054", "#f6e7c3");
    g.restore();
  }
  function field(x, y) {
    tile(x, y, 38, 32, "#987044");
    tile(x, y - 2, 37, 31, "#e4aa42");
    for (let i = -33; i <= 33; i += 6) {
      line("#bf8335", 3, dx(x, y, i, -30), dx(x, y, i, 30));
      line("#ffdc64", 2, dx(x, y - 2, i, -30), dx(x, y - 2, i, 30));
    }
    for (let i = -32; i <= 32; i += 8)
      rect("#fff4c2", x + i - 32, y + (i + 32) / 2 - 8, 2, 8);
    line("#fff6d2", 2, dx(x, y - 5, -34, 32), dx(x, y - 5, 34, 32));
  }
  function barn(x, y) {
    field(...dx(x, y, -43, -41));
    field(...dx(x, y, 42, -41));
    field(...dx(x, y, -43, 34));
    cylinder(x + 72, y - 12, 13, 48, "#f3e7ca", "#b5baa8", "#eff0d8");
    poly(
      "#7896a0",
      [x + 57, y - 60],
      [x + 72, y - 76],
      [x + 87, y - 60],
      [x + 72, y - 54],
    );
    house(x + 2, y + 21, 1.83, 2);
    let X = x + 2,
      Y = y + 21;
    line("#913f32", 16, [X - 6, Y + 18], [X - 6, Y - 1]);
    line("#fff3ca", 2, [X - 14, Y + 14], [X + 2, Y + 3]);
    line("#fff3ca", 2, [X - 14, Y - 5], [X + 2, Y + 22]);
  }
  function mill(x, y) {
    for (let i = 0; i < 2; i++) {
      let X = x + 39 + i * 22,
        Y = y - 16 + i * 11;
      cylinder(X, Y, 10, 84, "#e6e4c9", "#b7b3a2", "#b4a997");
      for (let j = 0; j < 3; j++)
        cylinder(X, Y - 33 - 18 * j, 10, 10, "#e27a58", "#b25644", "#c96044");
      cylinder(X, Y - 84, 11, 4, "#eee7c6", "#bbb7a6", "#505c56");
    }
    for (let i = 0; i < 3; i++)
      cylinder(
        x - 67 + i * 20,
        y - 2 - i * 10,
        14,
        48,
        "#f9edd2",
        "#bbbdad",
        "#fcf6dc",
      );
    block(x, y + 8, 51, 32, 36, "#f4b979", "#b97151", "#fff0c7");
    windows(x, y + 8, 51, 32, 36, 2);
    for (let u = -34; u <= 34; u += 34) {
      let [X, Y] = dx(x, y - 28, u, 0);
      poly(
        "#54959d",
        [X - 49, Y + 7],
        [X + 15, Y - 25],
        [X + 49, Y - 7],
        [X - 15, Y + 25],
      );
      poly("#87c2ce", [X - 49, Y + 7], [X - 15, Y + 25], [X - 15, Y + 10]);
      poly(
        "#326475",
        [X - 15, Y + 25],
        [X + 49, Y - 7],
        [X + 49, Y - 22],
        [X - 15, Y + 10],
      );
      line("#a3cdd0", 3, [X - 15, Y + 10], [X + 49, Y - 22]);
    }
    for (let i = 0; i < 3; i++)
      block(
        x + 61 - i * 13,
        y + 26 + i * 6.5,
        6,
        6,
        10,
        "#d39a4d",
        "#a36539",
        "#ffd78a",
      );
  }
  function shop(x, y) {
    tower(x, y, 35, 29, 33, 3);
    block(x, y - 36, 38, 32, 6, "#da5945", "#b44838", "#ef7650");
    block(x, y - 42, 31, 25, 6, "#efa353", "#c25939", "#ffb96f");
    for (let i = 0; i < 8; i++) {
      let X = x - 61 + i * 9,
        Y = y - 16 + i * 4.5;
      line("#3a6972", 7, [X, Y + 9], [X, Y - 3]);
      block(
        X - 6,
        Y - 4,
        4.5,
        7,
        5,
        i % 2 ? "#eee8c2" : "#c9463c",
        "#be6c52",
        i % 2 ? "#fff9d7" : "#ef6654",
      );
    }
    for (let i = 0; i < 3; i++)
      cylinder(
        x + 38 + i * 13,
        y + 28 - i * 7,
        6,
        11,
        "#77ba61",
        "#458248",
        "#b3d762",
      );
  }
  function depot(x, y) {
    block(x, y, 46, 27, 34, "#ffd380", "#d18b45", "#f9e8b6");
    for (let i = 0; i < 3; i++) {
      let X = x - 55 + i * 30,
        Y = y - 1 + i * 15;
      line("#3f5962", 23, [X, Y - 22], [X, Y + 6]);
      for (let k = 0; k < 4; k++)
        line("#809397", 2, [X - 10, Y - 26 + k * 5], [X + 10, Y - 16 + k * 5]);
    }
    block(x, y - 34, 48, 30, 7, "#367f80", "#1a605f", "#70b1a3");
    for (let i = -38; i <= 38; i += 8)
      line("#518d83", 1, dx(x, y - 42, i, -27), dx(x, y - 42, i, 27));
    block(x + 5, y - 44, 22, 7, 8, "#faf1cf", "#998e77", "#fffbdf");
    for (let i = 0; i < 3; i++)
      block(
        x + 66 - i * 14,
        y + 18 + i * 7,
        7,
        6,
        14,
        "#e48e4d",
        "#b66440",
        "#f9b260",
      );
  }
  function bank(x, y) {
    block(x, y, 37, 28, 8, "#fff8d7", "#cbc7b9", "#fbf8e7");
    block(x, y - 8, 29, 19, 38, "#6a99a0", "#456375", "#93bcca");
    for (let i = 0; i < 5; i++)
      cylinder(
        x - 53 + i * 14,
        y - 9 + 7 * i,
        4,
        37,
        "#fff9d9",
        "#d7ceae",
        "#faf1df",
      );
    block(x, y - 45, 38, 28, 9, "#faf5d2", "#bea882", "#eae1c2");
    poly("#f3deb2", [x - 65, y - 58], [x + 12, y - 20], [x - 26, y - 56]);
    poly(
      "#498f88",
      [x - 26, y - 56],
      [x + 30, y - 84],
      [x + 67, y - 48],
      [x + 12, y - 20],
    );
    dot("#df9d45", x - 26, y - 45, 5);
    line("#fff3ca", 3, [x - 66, y - 58], [x - 26, y - 59], [x + 12, y - 20]);
  }
  function grove(x, y) {
    for (let k = 0; k < 18; k++) {
      let u = rng() * 160 - 80,
        v = rng() * 160 - 80;
      tree(...dx(x, y, u, v), 0.65 + rng() * 0.75);
    }
  }
  function neighborhood(x, y, tall) {
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const [X, Y] = dx(x, y, 58 * i, 58 * j);
        if (rng() < 0.22) {
          tree(X, Y, 1.1);
          tree(X + 21, Y + 5, 0.8);
        } else if (tall && rng() < 0.7)
          tower(
            X,
            Y,
            21,
            19,
            32 + Math.floor(rng() * 5) * 13,
            Math.floor(rng() * 4),
          );
        else house(X, Y, 0.87 + rng() * 0.42, Math.floor(rng() * 5));
      }
  }
  function road(u, v, endU, endV, bridge = false) {
    const a = P(u, v),
      b = P(endU, endV);
    line(bridge ? "#5d7670" : "#809879", bridge ? 45 : 39, a, b);
    line(bridge ? "#eacda1" : "#d9d3b4", 36, a, b);
    line("#7a827f", 27, a, b);
    line("#8b928c", 23, a, b);
    g.setLineDash([10, 10]);
    line("#fff2ba", 2, a, b);
    g.setLineDash([]);
  }
  function terrain() {
    g.translate(500, 350);
    rect("#a0cc76", -520, -360, 2100, 1600);
    for (let i = 0; i < 11000; i++) {
      let x = rng() * 2000 - 500,
        y = rng() * 1500 - 350;
      tile(
        x,
        y,
        1 + rng() * 4,
        1 + rng() * 4,
        rng() < 0.5 ? "#719d463b" : "#e2ef925e",
      );
    }
    for (let u = -17.5; u < 19; u += 5) road(u, -22, u, 22);
    for (let v = -17.5; v < 19; v += 5) road(-22, v, 22, v);
    const r = [P(-24, 2.5), P(24, 2.5)];
    for (let [w, c] of [
      [94, "#729659"],
      [87, "#dfcc9b"],
      [74, "#bb9867"],
      [67, "#b8ecce"],
      [60, "#64c6c7"],
      [48, "#52b5c1"],
    ])
      line(c, w, ...r);
    for (let i = 0; i < 400; i++) {
      const [x, y] = P(rng() * 46 - 23, 2.5 + rng() * 1.3 - 0.65);
      rect("#dbfff592", x, y, 3 + rng() * 11, 1.7);
    }
    for (let u = -17.5; u < 19; u += 5) road(u, 1.13, u, 3.87, true);
    for (let k = -6; k <= 6; k++)
      for (let i = -4; i <= 4; i++) {
        let u = i * 5,
          v = k * 5 - u,
          [x, y] = P(u, v);
        if (x < -700 || x > 1700 || y < -520 || y > 1270) continue;
        let type = u + "," + v;
        if (
          type === "0,0" ||
          type === "0,-5" ||
          type === "0,5" ||
          type === "5,0" ||
          type === "5,5"
        ) {
          tile(x, y, 91, v === 5 ? 69 : 85, "#8ab760");
          tile(x, y, 87, v === 5 ? 65 : 81, "#dfd6b3");
        }
        if (type === "-5,0") barn(x, y);
        else if (type === "0,-5") mill(x, y);
        else if (type === "0,0") depot(x, y);
        else if (type === "0,5") shop(x, y);
        else if (type === "5,0") {
          tower(x - 25, y, 24, 30, 58, 2);
          house(x + 46, y + 19, 1.5, 3);
          house(x - 22, y + 49, 0.93, 4);
        } else if (type === "5,5") bank(x, y);
        else if (
          type === "-5,-5" ||
          type === "-10,0" ||
          type === "0,-10" ||
          type === "-5,5" ||
          type === "5,-5"
        )
          neighborhood(x, y, true);
        else if (rng() < 0.36) grove(x, y);
        else neighborhood(x, y, false);
        for (let j = 0; j < 6; j++) {
          let val = j * 30 - 75;
          if (v !== 0) tree(...dx(x, y, 79, val), 0.66 + 0.38 * rng());
          if (v !== 0 && v !== 5) tree(...dx(x, y, val, 79), 0.6 + rng() * 0.6);
          if (v === 0) tree(...dx(x, y, val, 58), 0.65 + 0.28 * rng());
        }
      }
  }
  terrain();
  g = view.getContext("2d");
  const poi = [
    [-5, 0, "#69ac42", 78],
    [0, 0, "#e39b38", 67],
    [0, -5, "#df6a4d", 102],
    [0, 5, "#e47661", 70],
    [5, 0, "#4894a3", 82],
    [5, 5, "#8173bc", 82],
  ];
  function fit() {
    let w = box.clientWidth,
      h = box.clientHeight;
    let d = Math.min(2, devicePixelRatio);
    if (view.width !== Math.floor(w * d)) view.width = w * d;
    if (view.height !== Math.floor(h * d)) view.height = h * d;
    scale = Math.min(w / 900, (h - 60) / 655) * zoom;
    wx = w / 2 - 500 * scale + cx;
    wy = h / 2 - 372 * scale + cy;
    tags.innerHTML = poi
      .map(([u, v, c, z], i) => {
        let [x, y] = P(u, v);
        return (
          '<button class="tag ' +
          (i === current ? "on" : "") +
          '" style="left:' +
          (wx + x * scale) +
          "px;top:" +
          (wy + (y - z) * scale) +
          'px" data-act="firm" data-i="' +
          i +
          '"><i class="dot" style="background:' +
          c +
          '"></i>' +
          L(companyNames, companyNamesEN)[i] +
          "</button>"
        );
      })
      .join("");
  }
  function vehicle(x, y, c, flip, s) {
    g.save();
    g.translate(x, y);
    g.scale(flip ? -s : s, s);
    tile(2, 3, 16, 6, "#28473466");
    block(0, 0, 16, 6, 6, "#45525a", "#343d47", c);
    for (let n of [-12, 10]) {
      dot("#253d43", n - 4, n / 2 + 4, 3.7);
      dot("#b6c3bd", n - 4, n / 2 + 4, 1.5);
    }
    block(-5, -5, 11, 6, 12, c, "#afb5a7", "#fff8de");
    block(11, 0, 5, 6, 13, "#df733f", "#b75032", "#ffbd5d");
    line("#31576a", 5, [10, -8], [20, -13]);
    g.restore();
  }
  function makeRoomForPin() {
    const point = actor && actor.id === selected && pedestrians[selected];
    for (const tag of tags.children) {
      let offset = 0;
      if (point) {
        const dx = parseFloat(tag.style.left) - (wx + point[0] * scale);
        const dy = parseFloat(tag.style.top) - (wy + point[1] * scale);
        if (
          Math.abs(dx) < tag.offsetWidth / 2 + 14 * scale &&
          dy > -44 * scale - 8 &&
          dy < tag.offsetHeight + 15 * scale
        ) {
          offset = Math.round(-dy - 44 * scale - 10);
        }
      }
      const shift = offset ? "0 " + offset + "px" : "";
      if (tag.style.translate !== shift) tag.style.translate = shift;
    }
  }
  let prev = 0,
    pedestrians = [],
    walk = 0,
    selected = -1,
    actor = null;
  function paint(t) {
    requestAnimationFrame(paint);
    if (t - prev < 50) return;
    if (running) walk += Math.min(80, t - prev) / 7300;
    prev = t;
    let d = view.width / box.clientWidth;
    g.setTransform(d * scale, 0, 0, d * scale, d * wx, d * wy);
    g.fillStyle = "#a0cc76";
    g.fillRect(-4000, -4000, 8000, 8000);
    g.drawImage(base, -500, -350);
    let route = [P(-5, -1.5), P(-5, -2.5), P(0, -2.5), P(0, -3.2)];
    line("#563d275e", 7, ...route);
    g.setLineDash([10, 6]);
    line(stopped ? "#ef6848" : "#ffda50", 4, ...route);
    g.setLineDash([]);
    for (let i = 0; i < 3; i++) {
      const [x, y] = P(
        -5 +
          (5 * (Math.min(57, Math.max(41, cargo[4 + 2 * i] || 41)) - 41)) / 16 +
          i * 0.26 -
          0.24,
        -2.5,
      );
      vehicle(x, y, stopped ? "#a8998e" : "#f8c54e", false, 0.88);
    }
    pedestrians = [];
    for (let i = 0; i < population; i++) {
      let u = ((i * 3.73 + walk) % 21) - 10.5,
        v = [-7.5, -2.5, 7.5][i % 3];
      let [x, y] = P(u, v + (i % 2 ? 0.43 : -0.43));
      pedestrians.push([x, y - 6, i]);
      if (i === selected) {
        if (i === actor?.id) {
          poly("#163d36", [x - 9, y - 32], [x + 9, y - 32], [x, y - 20]);
          dot("#163d36", x, y - 36, 11);
          dot("#faf1b5", x, y - 36, 6);
        }
        dot("#fff7c7", x, y - 7, 12);
        dot("#fad54d", x, y - 7, 10);
      }
      dot("#244b4e60", x, y, 4, 2);
      rect("#354044", x - 2, y - 6, 4, 6);
      rect(
        actor?.id === i
          ? actor.shirt
          : ["#ffe67a", "#ec7b58", "#448798", "#6b5c87"][i % 4],
        x - 3,
        y - 10,
        6,
        6,
      );
      dot(actor?.id === i ? actor.skin : "#ffe0ab", x, y - 12, 3.3);
      rect("#5d4832", x - 3, y - 16, 6, 3);
    }
    makeRoomForPin();
    if (!stopped) {
      let [x, y] = P(0, -5);
      for (let i = 0; i < 5; i++) {
        let f = (t / 3800 + i / 5) % 1;
        dot(
          "rgba(255,255,244," + 0.6 * (1 - f) + ")",
          x + 39 + f * 35,
          y - 110 - f * 45,
          4 + 9 * f,
          4 + 7 * f,
        );
      }
    }
  }
  let drag, press;
  function personNear(e) {
    const bounds = view.getBoundingClientRect(),
      u = (e.clientX - bounds.left - wx) / scale,
      v = (e.clientY - bounds.top - wy) / scale;
    return pedestrians.find(
      ([x, y]) => Math.hypot(x - u, y - v) < Math.max(10, 6 / scale),
    );
  }
  view.onpointerdown = (e) => {
    press = [e.clientX, e.clientY];
    drag = [e.clientX - cx, e.clientY - cy];
    view.setPointerCapture(e.pointerId);
  };
  view.onpointermove = (e) => {
    view.style.cursor = drag ? "grabbing" : personNear(e) ? "pointer" : "grab";
    if (drag) {
      cx = Math.max(-230 * scale, Math.min(230 * scale, e.clientX - drag[0]));
      cy = Math.max(-200 * scale, Math.min(200 * scale, e.clientY - drag[1]));
      fit();
    }
  };
  view.onpointercancel = () => (drag = null);
  view.onpointerup = (e) => {
    drag = null;
    if (press && Math.hypot(press[0] - e.clientX, press[1] - e.clientY) < 5) {
      const p = personNear(e);
      if (p)
        window.dispatchEvent(new CustomEvent("resident", { detail: p[2] }));
    }
  };
  function adjust(a) {
    zoom = a ? Math.min(2.2, Math.max(0.85, zoom + a)) : 1;
    if (!a) cx = cy = 0;
    fit();
  }
  view.onwheel = (e) => {
    e.preventDefault();
    adjust(e.deltaY > 0 ? -0.1 : 0.1);
  };
  new ResizeObserver(fit).observe(box);
  fit();
  requestAnimationFrame(paint);
  return {
    adjust,
    locate(i) {
      const point = pedestrians[i];
      if (!point) return;
      zoom = 1.35;
      fit();
      cx = (500 - point[0]) * scale;
      cy = (372 - point[1]) * scale;
      fit();
    },
    refreshLabels: fit,
    update(row, halt, run, i, person, role, count = 100) {
      population = count;
      actor = role;
      selected = person;
      cargo = row;
      stopped = halt;
      running = run;
      if (i !== current) {
        current = i;
        fit();
      }
    },
  };
})();
