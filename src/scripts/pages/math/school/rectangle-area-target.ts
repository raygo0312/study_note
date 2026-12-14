import "./rectangle-area-target.css";

const host = document.querySelector<HTMLElement>("#rectangle-target-explorer");

if (host) {
  const halfPerimeter = 12;
  const middle = halfPerimeter / 2;
  const peak = middle ** 2;
  const maxTarget = 40;
  const presets = [0, 32, 35, 36, 37];
  host.innerHTML = `
    <div class="target-controls">
      <label for="area-target">目標の面積</label>
      <input id="area-target" type="range" min="0" max="${maxTarget}" value="32" step="1">
      <div class="target-presets" role="group" aria-label="目標の面積を選ぶ">
        ${presets.map(t => `<button type="button" data-target="${t}">${t} cm²</button>`).join("")}
      </div>
      <div class="target-values" role="status" aria-atomic="true">
        <p class="target-current"></p>
        <dl>
          <dt>ちょうど</dt><dd class="target-equal"></dd>
          <dt>少なくとも</dt><dd class="target-at-least"></dd>
        </dl>
      </div>
    </div>
    <figure>
      <svg viewBox="0 0 360 268" role="img" aria-label="横の長さと面積の関係。目標は破線、等しい点は黒丸。下の太い線または点は目標以上になる横の長さ"></svg>
      <figcaption class="target-key">
        <span><i class="target-key-dash" aria-hidden="true"></i>目標の面積</span>
        <span><i class="target-key-dot" aria-hidden="true"></i>ちょうど</span>
        <span><i class="target-key-bar" aria-hidden="true"></i>少なくとも（下段）</span>
      </figcaption>
    </figure>`;

  const slider = host.querySelector<HTMLInputElement>("#area-target")!;
  const current = host.querySelector<HTMLElement>(".target-current")!;
  const equal = host.querySelector<HTMLElement>(".target-equal")!;
  const atLeast = host.querySelector<HTMLElement>(".target-at-least")!;
  const svg = host.querySelector("svg")!;
  const buttons = host.querySelectorAll<HTMLButtonElement>("button[data-target]");
  const left = 43, right = 333, top = 29, bottom = 180, intervalY = 223;
  const gx = (x: number) => left + (right - left) * x / halfPerimeter;
  const gy = (area: number) => bottom - (bottom - top) * area / maxTarget;
  const text = (x: number, y: number, value: string, anchor = "middle") =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}">${value}</text>`;
  const line = (kind: string, x1: number, y1: number, x2: number, y2: number) =>
    `<line class="${kind}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const dot = (kind: string, x: number, y: number, r: number) =>
    `<circle class="${kind}" cx="${x}" cy="${y}" r="${r}"/>`;
  // Restrict the quadratic to symmetric endpoints at the same height.
  // The control height is the endpoint height plus twice the rise to the vertex.
  const curve = (a: number, b: number, height: number) =>
    `M${gx(a)} ${gy(height)} Q${gx(middle)} ${gy(2 * peak - height)} ${gx(b)} ${gy(height)}`;

  const axes = [
    ...[12, 24, 36].map(a => line("target-grid", left, gy(a), right, gy(a)) + text(left - 8, gy(a) + 5, String(a), "end")),
    line("target-axis", left, bottom, right, bottom) + line("target-axis", left, bottom, left, top),
    ...[0, 3, 6, 9, 12].map(x => text(gx(x), bottom + 21, String(x))),
    text(left, 19, "A (cm²)", "start") + text(gx(middle), 254, "x (cm)"),
    line("target-lane", left, intervalY, right, intervalY),
  ].join("");

  function draw() {
    const t = Number(slider.value);
    slider.setAttribute("aria-valuetext", `${t} 平方センチメートル`);
    for (const button of buttons) button.setAttribute("aria-pressed", String(Number(button.dataset.target) === t));
    current.textContent = `目標：${t} cm²`;
    const y = gy(t);
    const target = line("target-level", left, y, right, y);
    let cap = "", markers = "", interval = "";
    if (t === 0) {
      equal.textContent = "当てはまる横の長さなし";
      atLeast.textContent = "0 cm より長く、12 cm 未満";
      cap = `<path class="target-cap" d="${curve(0, halfPerimeter, 0)} Z"/>`;
      interval = line("target-range", left, intervalY, right, intervalY)
        + dot("target-open", left, intervalY, 4) + dot("target-open", right, intervalY, 4);
    } else if (t < peak) {
      const delta = Math.sqrt(peak - t);
      const a = middle - delta, b = middle + delta;
      const aLabel = Number.isInteger(delta) ? String(a) : `${middle}−√${peak - t}`;
      const bLabel = Number.isInteger(delta) ? String(b) : `${middle}+√${peak - t}`;
      equal.textContent = `横 ${aLabel} cm または ${bLabel} cm`;
      atLeast.textContent = `${aLabel} cm 以上、${bLabel} cm 以下`;
      cap = `<path class="target-cap" d="${curve(a, b, t)} Z"/>`;
      markers = [a, b].map(x => line("target-guide", gx(x), y, gx(x), bottom)
        + dot("target-match", gx(x), y, 4)).join("");
      interval = line("target-range", gx(a), intervalY, gx(b), intervalY)
        + dot("target-match", gx(a), intervalY, 4) + dot("target-match", gx(b), intervalY, 4);
    } else if (t === peak) {
      equal.textContent = atLeast.textContent = `横 ${middle} cm のみ`;
      markers = line("target-guide", gx(middle), y, gx(middle), bottom) + dot("target-match", gx(middle), y, 4);
      interval = dot("target-match", gx(middle), intervalY, 4);
    } else {
      equal.textContent = atLeast.textContent = "当てはまる横の長さなし";
    }

    svg.innerHTML = axes + cap + target
      + `<path class="target-curve" d="${curve(0, halfPerimeter, 0)}"/>`
      + dot("target-open", left, bottom, 4) + dot("target-open", right, bottom, 4)
      + markers + interval;
  }

  slider.addEventListener("input", draw);
  for (const button of buttons) {
    button.addEventListener("click", () => {
      slider.value = button.dataset.target!;
      draw();
    });
  }
  draw();
}
