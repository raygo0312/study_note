import "./trigonometric-graphs.css";

const host = document.getElementById("trig-graph-explorer");
if (host) {
  host.innerHTML = `
    <div class="trig-graph-controls">
      <fieldset><legend>記録する座標</legend>
        <label><input type="radio" name="trig-function" value="sin" checked> 正弦（縦）</label>
        <label><input type="radio" name="trig-function" value="cos"> 余弦（横）</label>
      </fieldset>
      <label class="trig-angle">角度 <output for="trig-graph-angle">0°</output>
        <input id="trig-graph-angle" type="range" min="0" max="720" step="1" value="0">
      </label>
      <div class="trig-angle-presets" aria-label="角度を設定">
        <button type="button" data-angle="0">0°</button><button type="button" data-angle="15">15°</button>
        <button type="button" data-angle="90">90°</button><button type="button" data-angle="105">105°</button>
        <button type="button" data-angle="360">360°</button><button type="button" data-angle="720">720°</button>
      </div>
    </div>
    <div class="trig-graph-pair">
      <figure><figcaption>単位円</figcaption><svg viewBox="0 0 260 230" role="img" aria-label="単位円上の点と座標の射影"></svg></figure>
      <figure><figcaption>角度に対する値</figcaption><svg viewBox="0 0 360 230" role="img" aria-label="角度を横軸に取ったグラフ"></svg></figure>
    </div>
    <p class="trig-graph-value"></p>`;

  const range = host.querySelector<HTMLInputElement>("#trig-graph-angle")!;
  const angleOutput = host.querySelector("output")!;
  const status = host.querySelector(".trig-graph-value")!;
  const [circleCanvas, plotCanvas] = host.querySelectorAll("svg");
  const cx = 130, cy = 117, r = 77;
  const left = 34, right = 323, mid = 117, height = 72, max = Number(range.max);
  const gx = (angle: number) => left + (right - left) * angle / max;
  const gy = (value: number) => mid - height * value;
  const radians = (degrees: number) => Math.PI * degrees / 180;
  const clean = (v: number) => Math.abs(v) < 1e-10 ? 0 : v;
  const label = (x: number, y: number, value: string, anchor = "middle") =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}">${value}</text>`;
  const line = (x1: number, y1: number, x2: number, y2: number, cls: string) =>
    `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const dot = (x: number, y: number) => `<circle class="tg-dot" cx="${x}" cy="${y}" r="5"/>`;
  const decimals = (value: number) => String(Number(value.toFixed(3)));

  const draw = () => {
    const angle = Number(range.value);
    const isSin = host.querySelector<HTMLInputElement>('[name="trig-function"]:checked')!.value === "sin";
    const fn = isSin ? Math.sin : Math.cos;
    const sx = clean(Math.cos(radians(angle))), sy = clean(Math.sin(radians(angle)));
    const v = isSin ? sy : sx;
    const px = cx + r * sx, py = cy - r * sy;
    angleOutput.textContent = `${angle}°`;
    range.setAttribute("aria-valuetext", `${angle}度、${isSin ? "正弦" : "余弦"} ${decimals(v)}`);
    status.textContent = `円の点（横 ${decimals(sx)}，縦 ${decimals(sy)}） ／ グラフの点（${angle}°，${decimals(v)}）`;

    circleCanvas.innerHTML =
      line(cx-r-20,cy,cx+r+20,cy,"tg-axis") + line(cx,cy+r+15,cx,cy-r-15,"tg-axis") +
      `<circle class="tg-circle" cx="${cx}" cy="${cy}" r="${r}"/>` +
      line(cx,cy,px,py,"tg-radius") +
      (isSin ? line(px,py,cx,py,"tg-guide") + line(cx,cy,cx,py,"tg-coordinate") + dot(cx,py)
             : line(px,py,px,cy,"tg-guide") + line(cx,cy,px,cy,"tg-coordinate") + dot(px,cy)) +
      dot(px,py) + label(cx+r+25,cy+5,"x") + label(cx+11,cy-r-11,"y") + label(cx-10,cy+18,"0");
    const ticks = [0, 180, 360, 540, 720].map(deg =>
      line(gx(deg),gy(-1),gx(deg),gy(1),"tg-grid") +
      label(gx(deg),gy(-1)+23,`${deg}°`)).join("");
    const path = (end: number) => {
      const samples = Array.from({length: Math.floor(end / 3) + 1}, (_, i) => i * 3);
      if (samples.at(-1) !== end) samples.push(end);
      return samples.map((d, i) => `${i ? "L" : "M"}${gx(d).toFixed(2)} ${gy(fn(radians(d))).toFixed(2)}`).join(" ");
    };
    plotCanvas.innerHTML = ticks +
      [-1,0,1].map(y => line(left,gy(y),right,gy(y),y ? "tg-grid" : "tg-axis") + label(left-9,gy(y)+5,String(y),"end")).join("") +
      line(left,gy(-1),left,gy(1),"tg-axis") +
      `<path class="tg-preview" d="${path(max)}"/><path class="tg-coordinate" d="${path(angle)}"/>` +
      line(gx(angle),gy(v),gx(angle),mid,"tg-guide") + dot(gx(angle),gy(v)) +
      label(right,19,isSin ? "sin θ" : "cos θ","end");
  };

  host.addEventListener("input", draw);
  host.addEventListener("click", (event) => {
    if (!(event.target instanceof HTMLButtonElement) || event.target.dataset.angle === undefined) return;
    range.value = event.target.dataset.angle;
    draw();
  });
  draw();
}
