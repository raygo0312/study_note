import "./rectangle-area.css";

const host = document.querySelector<HTMLElement>("#rectangle-area-explorer");
if (host) {
  const halfPerimeter = 12;
  const middle = halfPerimeter / 2;
  const heightFor = (x: number) => halfPerimeter - x;
  const areaFor = (x: number) => x * heightFor(x);
  const presets = [4, 5, 6, 7, 8];
  host.innerHTML = `
    <label for="rect-width">横の長さ</label>
    <input id="rect-width" type="range" min="0" max="${halfPerimeter}" value="4" step="0.5">
    <div class="rect-presets" role="group" aria-label="横の長さを選ぶ">
      ${presets.map(x => `<button type="button" data-width="${x}">${x} cm</button>`).join("")}
    </div>
    <p class="rect-values" role="status"></p>
    <div class="rect-views">
      <figure>
        <figcaption>ひもで囲む形</figcaption>
        <svg viewBox="0 0 280 230" role="img" aria-label="24 cmのひもで囲む形。横と縦は同じ縮尺"></svg>
      </figure>
      <figure>
        <figcaption>横の長さと面積</figcaption>
        <svg viewBox="0 0 320 230" role="img" aria-label="横の長さを横軸、面積を縦軸にとったグラフ。両端の白丸は長方形に含めない"></svg>
      </figure>
    </div>`;

  const slider = host.querySelector<HTMLInputElement>("#rect-width")!;
  const status = host.querySelector<HTMLElement>(".rect-values")!;
  const [shape, graph] = host.querySelectorAll("svg");
  const label = (x: number, y: number, value: string, anchor = "middle") =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}">${value}</text>`;
  const line = (kind: string, ax: number, ay: number, bx: number, by: number) =>
    `<line class="${kind}" x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}"/>`;
  const dot = (kind: string, x: number, y: number, r: number) =>
    `<circle class="${kind}" cx="${x}" cy="${y}" r="${r}"/>`;

  const unit = 13;
  const cx = 128, cy = 100;
  const left = 44, right = 296, top = 28, bottom = 177;
  const peak = areaFor(middle);
  const gx = (x: number) => left + (right - left) * x / halfPerimeter;
  const gy = (a: number) => bottom - (bottom - top) * a / peak;
  const endpoint = (x: number) => dot("rect-open", gx(x), gy(areaFor(x)), 4);
  const grid = [
    ...[12, 24, 36].map(a => line("rect-grid", left, gy(a), right, gy(a)) + label(left - 8, gy(a) + 5, String(a), "end")),
    line("rect-axis", left, bottom, right, bottom) + line("rect-axis", left, bottom, left, top),
    line("rect-symmetry", gx(middle), top, gx(middle), bottom),
    ...[0, 3, 6, 9, 12].map(x => label(gx(x), bottom + 22, String(x))),
    label(left, 19, "A (cm²)", "start") + label((left + right) / 2, 221, "x (cm)"),
    // Bézier control height is twice the vertex height, giving the exact quadratic.
    `<path class="rect-curve" d="M${gx(0)} ${gy(areaFor(0))} Q${gx(middle)} ${gy(2 * peak)} ${gx(halfPerimeter)} ${gy(areaFor(halfPerimeter))}"/>`,
    endpoint(0), endpoint(halfPerimeter),
  ].join("");

  function draw() {
    const x = Number(slider.value);
    const y = heightFor(x);
    const area = areaFor(x);
    const collapsed = x === 0 || y === 0;
    const x0 = cx - x * unit / 2, x1 = cx + x * unit / 2;
    const y0 = cy - y * unit / 2, y1 = cy + y * unit / 2;
    slider.setAttribute("aria-valuetext", `${x}センチ${collapsed ? "、長方形ではない" : ""}`);
    status.textContent = `横 ${x} cm　縦 ${y} cm　${collapsed ? "長方形ではない" : `面積 ${area} cm²`}`;
    shape.innerHTML = collapsed
      ? line("rect-collapsed", x0, y0, x1, y1)
      : `<rect class="rect-rope" x="${x0}" y="${y0}" width="${x * unit}" height="${y * unit}"/>`
        + label(cx, y1 + 23, `${x} cm`) + label(x1 + 10, cy + 5, `${y} cm`, "start");
    const px = gx(x), py = gy(area);
    graph.innerHTML = grid + (collapsed
      ? dot("rect-open rect-end-selected", px, py, 5)
      : line("rect-guide", px, py, px, bottom) + line("rect-guide", left, py, px, py)
        + dot("rect-point", px, py, 5));
  }

  slider.addEventListener("input", draw);
  for (const button of host.querySelectorAll<HTMLButtonElement>("button[data-width]")) {
    button.addEventListener("click", () => {
      slider.value = button.dataset.width!;
      draw();
    });
  }
  draw();
}
