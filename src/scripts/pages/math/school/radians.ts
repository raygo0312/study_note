import "./trigonometric-graphs.css";

const host = document.getElementById("radian-explorer");
if (host) {
  host.classList.add("school-math-explorer");
  host.innerHTML = `
    <label class="trig-angle">角度 <output for="radian-angle">90°</output>
      <input type="range" id="radian-angle" min="0" max="360" step="1" value="90">
    </label>
    <div class="trig-graph-pair radians-pair"></div>`;
  const input = host.querySelector("input")!;
  const group = host.querySelector(".radians-pair")!;
  const output = host.querySelector("output")!;
  const draw = () => {
    const angle = Number(input.value);
    const theta = angle * Math.PI / 180;
    const rounded = (n: number) => Number(n.toFixed(3));
    output.textContent = `${angle}°`;
    input.setAttribute("aria-valuetext", `${angle}度、約${rounded(theta)}ラジアン`);
    const center = 90, scale = 33;
    group.innerHTML = [1, 2].map(radius => {
      const r = radius * scale;
      const steps = Math.max(1, Math.ceil(angle / 4));
      const points = Array.from({length: steps + 1}, (_, i) => {
        const t = theta * i / steps;
        return `${i ? "L" : "M"}${center + r * Math.cos(t)} ${center - r * Math.sin(t)}`;
      });
      return `<figure><figcaption>半径 ${radius}</figcaption>
        <svg viewBox="0 0 180 180" role="img" aria-label="中心角 ${angle} 度に対応する円弧">
          <circle class="tg-circle" cx="${center}" cy="${center}" r="${r}"/>
          <path class="tg-radius" d="M${center+r} ${center} H${center} L${center+r*Math.cos(theta)} ${center-r*Math.sin(theta)}"/>
          <path class="tg-coordinate" d="${points.join(" ")}"/>
        </svg>
        <p class="trig-graph-value">円弧 ≈ ${rounded(radius * theta)}<br>円弧 ÷ 半径 ≈ ${rounded(theta)}</p>
      </figure>`;
    }).join("");
  };
  input.addEventListener("input", draw);
  draw();
}
