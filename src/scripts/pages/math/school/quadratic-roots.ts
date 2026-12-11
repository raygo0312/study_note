import "./quadratic-roots.css";

const label = (x: number, y: number, s: string, anchor = "middle") =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}">${s}</text>`;
const line = (kind: string, x1: number, y1: number, x2: number, y2: number) =>
  `<line class="${kind}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
const circle = (kind: string, x: number, y: number, r = 4.5) =>
  `<circle class="${kind}" cx="${x}" cy="${y}" r="${r}"/>`;
const quadraticPath = (f: (x: number) => number, sx: (x: number) => number,
  sy: (y: number) => number, a: number, b: number) => {
  const m = (a + b) / 2;
  // A quadratic Bézier's value halfway across is one half of its control height
  // plus one quarter of each endpoint height.
  const control = 2 * f(m) - (f(a) + f(b)) / 2;
  return `M${sx(a)} ${sy(f(a))} Q${sx(m)} ${sy(control)} ${sx(b)} ${sy(f(b))}`;
};

const fountain = document.querySelector<HTMLElement>("#quadratic-fountain");
if (fountain) {
  const h = (x: number) => 4 + 3 * x - x * x;
  const sx = (x: number) => 47 + (x + 1.4) * 53;
  const sy = (y: number) => 174 - y * 20;
  const exit = 0, tray = 4, height = 6;
  const roots = [1, 2];
  fountain.innerHTML = `<figure>
    <svg viewBox="0 0 360 237" role="img" aria-label="噴水の模型。出口から受け皿までは実線。高さ6 dmの破線と横位置1、2 dmで交わる。出口より左の点線は水が飛んでいない式の延長">
      ${label(16, 20, "h (dm)", "start")}
      ${label(188, 225, "x (dm)")}
      ${line("quad-axis", sx(0), sy(0), sx(0), sy(7))}
      ${line("quad-axis", sx(-1.25), sy(0), sx(4.25), sy(0))}
      ${line("quad-target", sx(0), sy(height), sx(4.25), sy(height))}
      ${label(sx(0)-8, sy(height)+5, "6", "end")}
      ${[0, ...roots, 4].map(x => label(sx(x), sy(0)+20, String(x))).join("")}
      <path class="quad-extension" d="${quadraticPath(h, sx, sy, -1, exit)}"/>
      <path class="quad-curve" d="${quadraticPath(h, sx, sy, exit, tray)}"/>
      ${circle("quad-reference", sx(exit), sy(h(exit)))}
      ${circle("quad-reference", sx(tray), sy(h(tray)))}
      ${label(sx(exit)-10, sy(h(exit))+4, "出口", "end")}
      ${label(sx(tray), sy(0)+42, "受け皿")}
      ${roots.map(x => line("quad-guide", sx(x), sy(height), sx(x), sy(0)) +
        circle("quad-root", sx(x), sy(height))).join("")}
    </svg>
    <figcaption>実線：水の通り道　点線：式だけの延長</figcaption>
  </figure>`;
}

const host = document.querySelector<HTMLElement>("#quadratic-roots-explorer");
if (host) {
  const presets = [-3, -2, 0, 2, 3];
  const fmt = (v: number) => String(v === 0 ? 0 : v).replace("-", "−");
  host.innerHTML = `
    <div class="quad-controls">
      <label for="quadratic-b">係数 b</label>
      <input id="quadratic-b" type="range" min="-3" max="3" step="0.25" value="0">
      <div class="quad-presets" role="group" aria-label="係数 b を選ぶ">
        ${presets.map(b => `<button type="button" data-b="${b}">${fmt(b)}</button>`).join("")}
      </div>
      <div class="quad-values" role="status" aria-atomic="true">
        <p class="quad-sign"></p>
        <p class="quad-count"></p>
      </div>
    </div>
    <figure>
      <svg viewBox="0 0 360 248" role="img" aria-label="y=x²+bx+1 のグラフ。ひし形は頂点、白丸は固定点 (0,1)、x 軸上の黒丸は実数解"></svg>
      <figcaption class="quad-key">◇ 頂点　○ 固定点　● 実数解</figcaption>
    </figure>`;

  const slider = host.querySelector<HTMLInputElement>("#quadratic-b")!;
  const sign = host.querySelector<HTMLElement>(".quad-sign")!;
  const count = host.querySelector<HTMLElement>(".quad-count")!;
  const svg = host.querySelector("svg")!;
  const buttons = host.querySelectorAll<HTMLButtonElement>("[data-b]");
  const left = 25, right = 335, top = 27, bottom = 213;
  const xMax = 3.15, yMin = -1.55, yMax = 4;
  const sx = (x: number) => left + (x + xMax) / (2 * xMax) * (right - left);
  const sy = (y: number) => bottom - (y - yMin) / (yMax - yMin) * (bottom - top);
  const ground = sy(0);
  const yAxis = sx(0);
  const plot = [
    `<defs><clipPath id="quad-plot-clip"><rect x="${left}" y="${top}" width="${right-left}" height="${bottom-top}"/></clipPath></defs>`,
    ...[-3, -2, -1, 1, 2, 3].map(x => line("quad-grid", sx(x), top, sx(x), bottom)
      + label(sx(x), 235, fmt(x))),
    ...[-1, 1, 2, 3].map(y => line("quad-grid", left, sy(y), right, sy(y))
      + label(left - 7, sy(y) + 5, fmt(y), "end")),
    line("quad-axis", left, ground, right, ground) + line("quad-axis", yAxis, top, yAxis, bottom),
    label(right + 11, ground + 5, "x") + label(yAxis, 18, "y"),
    label(yAxis, 235, "0"),
  ].join("");

  function draw() {
    const b = Number(slider.value);
    const d = b * b - 4;
    const f = (x: number) => x * x + b * x + 1;
    const vx = -b / 2, vy = 1 - b * b / 4;
    const roots = d < 0 ? [] : d === 0 ? [vx] : [vx - Math.sqrt(d) / 2, vx + Math.sqrt(d) / 2];
    const cx = sx(vx), cy = sy(vy);
    sign.textContent = `b = ${fmt(b)} ／ b² − 4 = ${fmt(d)}`;
    count.textContent = `x 軸との交点：${roots.length} 個`;
    for (const btn of buttons) btn.setAttribute("aria-pressed", String(Number(btn.dataset.b) === b));
    slider.setAttribute("aria-valuetext", fmt(b));
    svg.innerHTML = plot
      + `<path class="quad-curve" clip-path="url(#quad-plot-clip)" d="${quadraticPath(f, sx, sy, -xMax, xMax)}"/>`
      // At b=0 the vertex is the fixed point; at b=±2 it is the unique root.
      // Draw the diamond outside the circle in both cases so both remain identifiable.
      + `<path class="quad-vertex" d="M${cx} ${cy-9} L${cx+9} ${cy} L${cx} ${cy+9} L${cx-9} ${cy} Z"/>`
      + circle("quad-reference", yAxis, sy(1))
      + roots.map(root => circle("quad-root", sx(root), ground)).join("");
  }

  slider.addEventListener("input", draw);
  for (const button of buttons) {
    button.addEventListener("click", () => {
      slider.value = button.dataset.b!;
      draw();
    });
  }
  draw();
}
