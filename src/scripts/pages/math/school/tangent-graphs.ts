import "./trigonometric-graphs.css";
import "./tangent-graphs.css";

const root = document.querySelector<HTMLElement>("#tangent-explorer");
if (root) {
  const stepsPerPi = 24;
  const minStep = -stepsPerPi;
  const maxStep = 3 * stepsPerPi / 2;
  const presets = [
    [-6, "−π/4"], [6, "π/4"], [11, "π/2 の手前"], [12, "π/2"], [13, "π/2 の先"], [30, "5π/4"],
  ] as const;
  root.innerHTML = `
    <div class="trig-graph-controls">
      <div class="trig-angle">
        <label for="tan-angle">角度 θ</label><output for="tan-angle" id="tan-angle-value"></output>
        <input id="tan-angle" type="range" min="${minStep}" max="${maxStep}" step="1" value="6">
      </div>
      <div class="trig-angle-presets" role="group" aria-label="角度を選ぶ">
        ${presets.map(([step, label]) => `<button type="button" data-step="${step}">${label}</button>`).join("")}
      </div>
    </div>
    <p class="trig-graph-value" id="tan-result" role="status"></p>
    <div class="trig-graph-pair tangent-pair">
      <figure><svg viewBox="0 0 280 208" id="tan-ruler" role="img"
        aria-label="単位円上の点を通る直線と、縦線 x = 1 との交点"></svg><figcaption>定規の向き</figcaption></figure>
      <figure><svg viewBox="0 0 340 208" id="tan-graph" role="img"
        aria-label="角度と正接のグラフ。縦の破線の位置にはグラフの点がない"></svg><figcaption>角度と傾き</figcaption></figure>
    </div>
  `;

  const slider = root.querySelector<HTMLInputElement>("#tan-angle")!;
  const angleValue = root.querySelector<HTMLOutputElement>("#tan-angle-value")!;
  const result = root.querySelector<HTMLElement>("#tan-result")!;
  const ruler = root.querySelector<SVGSVGElement>("#tan-ruler")!;
  const graph = root.querySelector<SVGSVGElement>("#tan-graph")!;
  const buttons = [...root.querySelectorAll<HTMLButtonElement>("button[data-step]")];
  const rad = (step: number) => step * Math.PI / stepsPerPi;

  function angleLabel(step: number): string {
    if (step === 0) return "0";
    let n = Math.abs(step);
    let d = stepsPerPi;
    for (let k = d; k > 1; k--) {
      if (n % k === 0 && d % k === 0) {
        n /= k;
        d /= k;
        break;
      }
    }
    return `${step < 0 ? "−" : ""}${n === 1 ? "" : n}π${d === 1 ? "" : `/${d}`}`;
  }
  function decimal(value: number): string {
    const rounded = Math.round(value * 100) / 100;
    return String(rounded).replace("-", "−");
  }

  const R = { x: 139, y: 98, unit: 43, left: 15, right: 265, top: 14, bottom: 183 };
  const rx = (x: number) => R.x + x * R.unit;
  const ry = (y: number) => R.y - y * R.unit;
  const G = { left: 31, right: 316, top: 16, bottom: 170, bound: 3 };
  const gx = (a: number) => G.left + (a - rad(minStep)) * (G.right - G.left) / rad(maxStep - minStep);
  const gy = (y: number) => G.top + (G.bound - y) * (G.bottom - G.top) / (2 * G.bound);
  const line = (cls: string, x1: number, y1: number, x2: number, y2: number) =>
    `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const label = (value: string, x: number, y: number, anchor = "start") =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}">${value}</text>`;
  const dot = (cls: string, x: number, y: number, r: number) =>
    `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
  const breaks = [-12, 12, 36];
  const curves = [-24, 0, 24].map(center => {
    const base = rad(center);
    const cutoff = Math.atan(G.bound);
    const start = Math.max(rad(minStep), base - cutoff);
    const end = Math.min(rad(maxStep), base + cutoff);
    const d = Array.from({ length: 81 }, (_, i) => {
      const a = start + (end - start) * i / 80;
      return `${i ? "L" : "M"}${gx(a).toFixed(2)} ${gy(Math.tan(a - base)).toFixed(2)}`;
    }).join(" ");
    return `<path class="tan-curve" d="${d}"/>`;
  }).join("");

  const rulerBase = [
    line("tg-axis", R.left, R.y, R.right, R.y), line("tg-axis", R.x, R.top, R.x, R.bottom),
    line("tan-reference", rx(1), R.top, rx(1), R.bottom),
    dot("tg-circle", R.x, R.y, R.unit),
    label("x", R.right, R.y - 7, "end"), label("y", R.x + 7, R.top + 5),
    label("x = 1", rx(1), 201, "middle"),
  ].join("");
  const graphBase = [
    ...[-3, -1, 1, 3].map(y => line("tg-grid", G.left, gy(y), G.right, gy(y))),
    line("tg-axis", G.left, gy(0), G.right, gy(0)),
    line("tg-axis", gx(0), G.top, gx(0), G.bottom),
    ...breaks.map(a => line("tan-reference", gx(rad(a)), G.top, gx(rad(a)), G.bottom)),
    ...[-24, -12, 0, 12, 24, 36].map(a => label(angleLabel(a), gx(rad(a)), 193, "middle")),
    ...[-3, -1, 1, 3].map(y => label(decimal(y), G.left - 7, gy(y) + 5, "end")),
    label("θ", 334, gy(0) - 6, "end"),
    curves,
  ].join("");

  function render() {
    const step = Number(slider.value);
    const angle = rad(step);
    const vertical = (step - stepsPerPi / 2) % stepsPerPi === 0;
    const c = vertical ? 0 : Math.cos(angle);
    const s = Math.sin(angle);
    const slope = vertical ? null : s / c;
    const formatted = angleLabel(step);
    angleValue.value = `${formatted} rad`;
    slider.setAttribute("aria-valuetext", `${formatted} ラジアン`);
    const intersectionVisible = slope !== null && ry(slope) >= R.top && ry(slope) <= R.bottom;
    const graphVisible = slope !== null && Math.abs(slope) <= G.bound;
    const sign = slope === null || Math.abs(slope) < 1e-9 ? 0 : Math.sign(slope);
    const exact = step % (stepsPerPi / 4) === 0;
    result.textContent = slope === null ? "傾き：定義されない" : `傾き ${exact ? "=" : "≈"} ${decimal(slope)}`;
    const note = slope === null ? "直線と x = 1 は交わらない"
      : !graphVisible ? "交点とグラフの点は表示範囲の外"
      : intersectionVisible ? "" : "交点は図の外";
    if (note) {
      const detail = document.createElement("span");
      detail.textContent = note;
      result.append(detail);
    }

    // Clip the infinite ruler line in both directions with the same coordinate transform.
    const dx = c * R.unit;
    const dy = -s * R.unit;
    const limit = (x: number, y: number) => Math.min(
      x > 1e-9 ? (R.right - R.x) / x : x < -1e-9 ? (R.left - R.x) / x : Infinity,
      y > 1e-9 ? (R.bottom - R.y) / y : y < -1e-9 ? (R.top - R.y) / y : Infinity,
    );
    const forward = limit(dx, dy);
    const backward = limit(-dx, -dy);
    ruler.innerHTML = rulerBase
      + line("tan-ruler-line", R.x - backward * dx, R.y - backward * dy,
        R.x + forward * dx, R.y + forward * dy)
      + line("tg-coordinate", R.x, R.y, rx(c), ry(s))
      + dot("tg-dot", rx(c), ry(s), 5)
      + (intersectionVisible && slope !== null ? dot("tan-hit", rx(1), ry(slope), 7) : "");

    const px = gx(angle);
    graph.innerHTML = graphBase + (slope === null
      ? line("tan-undefined", px, G.top, px, G.bottom)
      : line("tan-selected", px, G.top, px, G.bottom)
        + (graphVisible ? dot("tan-hit", px, gy(slope), 6)
          : `<path class="tan-overflow" d="M${px - 5} ${gy(sign * G.bound) + sign * 7} L${px} ${gy(sign * G.bound)} L${px + 5} ${gy(sign * G.bound) + sign * 7}"/>`));
  }
  slider.addEventListener("input", render);
  for (const button of buttons) {
    button.addEventListener("click", () => {
      slider.value = button.dataset.step!;
      render();
    });
  }
  render();
}
