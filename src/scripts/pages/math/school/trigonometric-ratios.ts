const svgNamespace = "http://www.w3.org/2000/svg";

type Point = { x: number; y: number };

const svg = (name: string, attributes: Record<string, string> = {}) => {
  const element = document.createElementNS(svgNamespace, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
};

const text = (value: string, x: number, y: number, className = "geometry-label") => {
  const element = svg("text", { x: String(x), y: String(y), class: className });
  element.textContent = value;
  return element;
};

const line = (x1: number, y1: number, x2: number, y2: number, className: string) =>
  svg("line", { x1: String(x1), y1: String(y1), x2: String(x2), y2: String(y2), class: className });

const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });
const subtract = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
const multiply = (point: Point, amount: number): Point => ({ x: point.x * amount, y: point.y * amount });
const midpoint = (a: Point, b: Point): Point => multiply(add(a, b), 0.5);
const magnitude = (point: Point) => Math.hypot(point.x, point.y);
const unit = (point: Point): Point => multiply(point, 1 / magnitude(point));
const perpendicular = (point: Point): Point => ({ x: -point.y, y: point.x });
const pointOn = (origin: Point, toward: Point, distance: number) => add(origin, multiply(unit(subtract(toward, origin)), distance));

const segment = (from: Point, to: Point, className: string) => line(from.x, from.y, to.x, to.y, className);

const polygon = (points: Point[], className: string, attributes: Record<string, string> = {}) =>
  svg("polygon", { points: points.map((point) => `${point.x},${point.y}`).join(" "), class: className, ...attributes });

const edgeLabel = (value: string, from: Point, to: Point, offset: number, className: string) => {
  const position = edgeLabelPosition(from, to, offset);
  return text(value, position.x, position.y, className);
};

const edgeLabelPosition = (from: Point, to: Point, offset: number) => {
  const normal = unit(perpendicular(subtract(to, from)));
  return add(midpoint(from, to), multiply(normal, offset));
};

const angleLabelPosition = (vertex: Point, first: Point, second: Point, distance: number) => {
  const bisector = unit(add(unit(subtract(first, vertex)), unit(subtract(second, vertex))));
  return add(vertex, multiply(bisector, distance));
};

const rightAngle = (vertex: Point, first: Point, second: Point, size = 18) => {
  const firstPoint = pointOn(vertex, first, size);
  const secondPoint = pointOn(vertex, second, size);
  const corner = add(firstPoint, subtract(secondPoint, vertex));
  return svg("path", { d: `M ${firstPoint.x} ${firstPoint.y} L ${corner.x} ${corner.y} L ${secondPoint.x} ${secondPoint.y}`, class: "geometry-right-angle" });
};

const angleArc = (vertex: Point, first: Point, second: Point, radius = 32) => {
  const start = pointOn(vertex, first, radius);
  const end = pointOn(vertex, second, radius);
  const cross = subtract(first, vertex).x * subtract(second, vertex).y - subtract(first, vertex).y * subtract(second, vertex).x;
  return svg("path", { d: `M ${start.x} ${start.y} A ${radius} ${radius} 0 0 ${cross > 0 ? 1 : 0} ${end.x} ${end.y}`, class: "geometry-angle" });
};

const dimension = (from: Point, to: Point, offset: number, label: string) => {
  const direction = unit(subtract(to, from));
  const normal = unit(perpendicular(direction));
  const start = add(from, multiply(normal, offset));
  const end = add(to, multiply(normal, offset));
  const tick = multiply(normal, 6);
  const group = svg("g", { class: "geometry-length-marker" });
  group.append(
    segment(start, end, "geometry-dimension-line"),
    segment(subtract(start, tick), add(start, tick), "geometry-dimension-tick"),
    segment(subtract(end, tick), add(end, tick), "geometry-dimension-tick"),
    text(label, add(midpoint(start, end), multiply(normal, 14)).x, add(midpoint(start, end), multiply(normal, 14)).y, "geometry-dimension-label"),
  );
  return group;
};

const createFigure = (label: string) => {
  const element = svg("svg", { viewBox: "0 0 480 260", role: "img", "aria-label": label });
  element.classList.add("geometry-svg");
  return element;
};

const mathLabel = (layer: HTMLElement, position: Point, source: string, className = "") => {
  const label = document.createElement("span");
  label.className = `geometry-math-label ${className}`;
  label.style.setProperty("--x", `${position.x / 480 * 100}%`);
  label.style.setProperty("--y", `${position.y / 260 * 100}%`);
  label.textContent = `\\(${source}\\)`;
  layer.append(label);
};

const typesetMath = (element: HTMLElement, attempts = 0) => {
  const typeset = window.MathJax?.typesetPromise;
  if (typeset) {
    void typeset([element]);
  } else if (attempts < 60) {
    window.setTimeout(() => typesetMath(element, attempts + 1), 50);
  }
};

const similarityTarget = document.getElementById("similarity-figure");
if (similarityTarget) {
  const figure = createFigure("左の小さな見本の形を読み取り、右側で底辺、二本の直線、交点の順に三角形を作図するアニメーション。");
  similarityTarget.classList.add("construction-figure");
  const playIcon = document.createElement("button");
  playIcon.type = "button";
  playIcon.className = "construction-playback-icon";
  playIcon.setAttribute("aria-label", "作図を再生");
  const steps = document.createElement("ol");
  steps.className = "construction-steps";
  const stepItems = [
    "底辺を書く",
    "一方の角から直線を引く",
    "もう一方の角から直線を引く",
    "交点から三角形ができ，二辺の長さが決まる",
  ].map((label) => {
    const item = document.createElement("li");
    item.textContent = label;
    steps.append(item);
    return item;
  });
  const left = { x: 55, y: 205, width: 80, height: 59 };
  const right = { x: 270, y: 205, width: 120, height: 89 };
  const top = { x: right.x + right.width, y: right.y - right.height };
  const firstRayEnd = { x: 448, y: 73 };
  const secondRayEnd = { x: right.x + right.width, y: 47 };
  const base = line(right.x, right.y, right.x, right.y, "geometry-construction");
  const firstRay = line(right.x, right.y, right.x, right.y, "geometry-construction");
  const secondRay = line(right.x + right.width, right.y, right.x + right.width, right.y, "geometry-construction");
  const constructedTriangle = svg("polygon", { points: `${right.x},${right.y} ${right.x + right.width},${right.y} ${top.x},${top.y}`, class: "geometry-construction-triangle", opacity: "0" });
  const vertex = svg("circle", { cx: String(top.x), cy: String(top.y), r: "5", class: "geometry-point", opacity: "0" });
  const lengthMarks = svg("g", { class: "geometry-length-marker", opacity: "0" });
  lengthMarks.append(
    dimension(right, top, -20, "a"),
    dimension({ x: right.x + right.width, y: right.y }, top, 20, "b"),
  );
  const rightLength = text("3", right.x + right.width / 2, right.y + 24, "geometry-label geometry-base-label");
  rightLength.setAttribute("opacity", "0");
  figure.append(
    svg("polygon", { points: `${left.x},${left.y} ${left.x + left.width},${left.y} ${left.x + left.width},${left.y - left.height}`, class: "geometry-triangle" }),
    line(left.x, left.y, left.x + left.width, left.y, "geometry-base"),
    text("3", left.x + left.width / 2, left.y + 24, "geometry-label geometry-base-label"),
    base, rightLength, firstRay, secondRay, constructedTriangle, vertex, lengthMarks,
  );

  const revealLine = (element: SVGLineElement, start: { x: number; y: number }, end: { x: number; y: number }, progress: number) => {
    const clamped = Math.max(0, Math.min(1, progress));
    element.setAttribute("x1", String(start.x));
    element.setAttribute("y1", String(start.y));
    element.setAttribute("x2", String(start.x + (end.x - start.x) * clamped));
    element.setAttribute("y2", String(start.y + (end.y - start.y) * clamped));
  };
  const draw = (progress: number) => {
    revealLine(base, right, { x: right.x + right.width, y: right.y }, progress / 0.2);
    rightLength.setAttribute("opacity", String(Math.max(0, Math.min(1, progress / 0.2))));
    revealLine(firstRay, right, firstRayEnd, (progress - 0.2) / 0.28);
    revealLine(secondRay, { x: right.x + right.width, y: right.y }, secondRayEnd, (progress - 0.48) / 0.24);
    const complete = Math.max(0, Math.min(1, (progress - 0.72) / 0.18));
    constructedTriangle.setAttribute("opacity", String(complete));
    vertex.setAttribute("opacity", String(complete));
    lengthMarks.setAttribute("opacity", String(complete));
    const activeStep = progress < 0.2 ? 0 : progress < 0.48 ? 1 : progress < 0.72 ? 2 : 3;
    stepItems.forEach((item, index) => item.classList.toggle("is-active", index === activeStep));
  };
  let animationFrame: number | undefined;
  const play = () => {
    if (animationFrame !== undefined) cancelAnimationFrame(animationFrame);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      draw(1);
      return;
    }
    const startedAt = performance.now();
    const animate = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / 4200);
      draw(progress);
      if (progress < 1) animationFrame = requestAnimationFrame(animate);
      else animationFrame = undefined;
    };
    draw(0);
    animationFrame = requestAnimationFrame(animate);
  };
  similarityTarget.addEventListener("click", play);
  draw(1);
  similarityTarget.append(playIcon, steps, figure);
}

const ratioTarget = document.getElementById("ratio-figure");
if (ratioTarget) {
  const figure = createFigure("直角三角形で、斜辺、底辺、高さと角シータの関係を示す図。");
  const A = { x: 95, y: 215 }, B = { x: 365, y: 215 }, C = { x: 365, y: 67 };
  figure.append(
    polygon([A, B, C], "geometry-triangle"),
    segment(A, B, "geometry-cos"), segment(B, C, "geometry-sin"), segment(A, C, "geometry-hypotenuse"),
    rightAngle(B, A, C), angleArc(A, B, C, 40),
    edgeLabel("θ", A, C, 22, "geometry-angle-label"),
    edgeLabel("底辺", A, B, 27, "geometry-label geometry-cos-label"),
    edgeLabel("高さ", B, C, -28, "geometry-label geometry-sin-label"),
    edgeLabel("斜辺", A, C, -26, "geometry-label geometry-hypotenuse-label"),
  );
  ratioTarget.append(figure);
}

const setSquareTarget = document.getElementById("set-square-figure");
if (setSquareTarget) {
  const figure = createFigure("二等辺直角三角形と三十度、六十度、九十度の三角定規に現れる辺の比。");
  const wrapper = document.createElement("div");
  wrapper.className = "geometry-with-math";
  const math = document.createElement("div");
  math.className = "geometry-math-layer";
  const A = { x: 48, y: 205 }, B = { x: 160, y: 205 }, C = { x: 160, y: 93 };
  const D = { x: 258, y: 205 }, E = { x: 438, y: 205 }, F = { x: 303, y: 127 };
  figure.append(
    polygon([A, B, C], "geometry-triangle"), rightAngle(B, A, C), angleArc(A, B, C, 28),
    polygon([D, E, F], "geometry-triangle"), rightAngle(F, D, E), angleArc(D, E, F, 28), angleArc(E, D, F, 28),
  );
  mathLabel(math, angleLabelPosition(A, B, C, 58), "45^\\circ");
  mathLabel(math, edgeLabelPosition(A, B, 27), "\\frac{\\sqrt{2}}{2}", "geometry-cos-math");
  mathLabel(math, edgeLabelPosition(B, C, 28), "\\frac{\\sqrt{2}}{2}", "geometry-sin-math");
  mathLabel(math, edgeLabelPosition(A, C, -22), "1", "geometry-hypotenuse-math");
  mathLabel(math, angleLabelPosition(D, E, F, 55), "60^\\circ");
  mathLabel(math, angleLabelPosition(E, D, F, 55), "30^\\circ");
  mathLabel(math, edgeLabelPosition(D, E, 27), "\\sqrt{3}", "geometry-cos-math");
  mathLabel(math, edgeLabelPosition(D, F, 24), "1", "geometry-sin-math");
  mathLabel(math, edgeLabelPosition(E, F, 24), "2", "geometry-hypotenuse-math");
  wrapper.append(figure, math);
  setSquareTarget.append(wrapper);
  typesetMath(math);
}

const format = (value: number) => {
  const rounded = Math.round(value * 10000) / 10000;
  return String(rounded === 0 ? 0 : rounded);
};

const addResult = (container: HTMLElement, name: string) => {
  const row = document.createElement("div");
  row.className = "trig-result";
  const label = document.createElement("span");
  label.textContent = name;
  const value = document.createElement("output");
  row.append(label, value);
  container.append(row);
  return value;
};

const createTool = (target: HTMLElement, options: { min: number; max: number; initial: number; label: string; unitCircle: boolean }) => {
  const controls = document.createElement("div");
  controls.className = "trig-controls";
  const label = document.createElement("label");
  label.textContent = options.label;
  const range = document.createElement("input");
  range.type = "range";
  range.min = String(options.min);
  range.max = String(options.max);
  range.step = "1";
  range.value = String(options.initial);
  const degrees = document.createElement("output");
  label.append(range, degrees);
  controls.append(label);

  const figure = createFigure(options.unitCircle ? "角度に応じて点が単位円上を動く図。" : "角度に応じて形が変わる直角三角形の図。");
  const results = document.createElement("div");
  results.className = "trig-results";
  const sinOutput = addResult(results, "sin θ");
  const cosOutput = addResult(results, "cos θ");
  const tanOutput = addResult(results, "tan θ");
  target.append(figure, results, controls);

  const draw = () => {
    const degree = Number(range.value);
    const radians = degree * Math.PI / 180;
    const sine = Math.sin(radians);
    const cosine = Math.cos(radians);
    const tanUndefined = ((degree - 90) % 180 + 180) % 180 === 0;
    degrees.value = `${degree}°`;
    sinOutput.value = format(sine);
    cosOutput.value = format(cosine);
    tanOutput.value = tanUndefined ? "定義されない" : format(Math.tan(radians));
    figure.replaceChildren();

    if (options.unitCircle) {
      const center = { x: 240, y: 132 }, radius = 90;
      const point = { x: center.x + radius * cosine, y: center.y - radius * sine };
      figure.append(line(50, center.y, 430, center.y, "geometry-axis"), line(center.x, 25, center.x, 240, "geometry-axis"));
      figure.append(svg("circle", { cx: String(center.x), cy: String(center.y), r: String(radius), class: "geometry-circle" }));
      figure.append(line(center.x, center.y, point.x, point.y, "geometry-hypotenuse"));
      figure.append(line(point.x, point.y, point.x, center.y, "geometry-projection"), line(point.x, point.y, center.x, point.y, "geometry-projection"));
      figure.append(svg("circle", { cx: String(point.x), cy: String(center.y), r: "5", class: "geometry-cos-point" }));
      figure.append(svg("circle", { cx: String(center.x), cy: String(point.y), r: "5", class: "geometry-sin-point" }));
      figure.append(svg("circle", { cx: String(point.x), cy: String(point.y), r: "5", class: "geometry-point" }));
      figure.append(text("x", 442, center.y + 5), text("y", center.x + 11, 26));
      const xSide = format(cosine) === "0" || cosine > 0 ? 1 : -1;
      const ySide = format(sine) === "0" || sine > 0 ? 1 : -1;
      const occupied: Array<{ left: number; right: number; top: number; bottom: number }> = [
        { left: 431, right: 453, top: center.y - 11, bottom: center.y + 10 },
        { left: center.x, right: center.x + 22, top: 10, bottom: 30 },
      ];
      const placeLabel = (name: string, value: string, anchor: Point, direction: Point, className: string) => {
        const label = text("", 0, 0, `geometry-label geometry-coordinate-label ${className}`);
        const nameLine = svg("tspan", { x: "0" });
        const valueLine = svg("tspan", { x: "0", dy: "19" });
        nameLine.textContent = name;
        valueLine.textContent = value.replace("-", "−");
        label.append(nameLine, valueLine);
        figure.append(label);
        const box = label.getBBox();
        const overlaps = (a: typeof occupied[number], b: typeof occupied[number]) =>
          a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        let best: { x: number; y: number; score: number; rect: typeof occupied[number] } | undefined;
        // Search around the projected point, on the side away from the radius.
        // The box must stay off both axes, the circumference, and the other label.
        for (let dx = -144; dx <= 144; dx += 6) {
          for (let dy = -100; dy <= 100; dy += 5) {
            const midX = anchor.x + dx, midY = anchor.y + dy;
            const left = midX - box.width / 2, right = midX + box.width / 2;
            const top = midY - box.height / 2, bottom = midY + box.height / 2;
            const rect = { left, right, top, bottom };
            if (left < 8 || right > 472 || top < 8 || bottom > 252) continue;
            if (left < center.x + 8 && right > center.x - 8) continue;
            if (top < center.y + 8 && bottom > center.y - 8) continue;
            if ((direction.x && dx * direction.x <= 0) || (direction.y && dy * direction.y <= 0)) continue;
            if (occupied.some(other => overlaps(rect, {
              left: other.left - 4, right: other.right + 4, top: other.top - 4, bottom: other.bottom + 4,
            }))) continue;
            const near = Math.hypot(Math.max(left-center.x, center.x-right, 0), Math.max(top-center.y, center.y-bottom, 0));
            const far = Math.hypot(Math.max(Math.abs(left-center.x), Math.abs(right-center.x)), Math.max(Math.abs(top-center.y), Math.abs(bottom-center.y)));
            if (near <= radius + 3 && far >= radius - 3) continue;
            const distance = Math.hypot(Math.max(left-anchor.x, anchor.x-right, 0), Math.max(top-anchor.y, anchor.y-bottom, 0));
            const score = distance + 0.18 * Math.hypot(dx, dy);
            if (!best || score < best.score) {
              best = { x: left - box.x, y: top - box.y, score, rect };
            }
          }
        }
        if (!best) { label.remove(); return; }
        label.setAttribute("transform", `translate(${best.x} ${best.y})`);
        const nearest = {
          x: Math.max(best.rect.left, Math.min(anchor.x, best.rect.right)),
          y: Math.max(best.rect.top, Math.min(anchor.y, best.rect.bottom)),
        };
        if (magnitude(subtract(nearest, anchor)) > 16) {
          figure.insertBefore(segment(pointOn(anchor, nearest, 6), pointOn(nearest, anchor, 4),
            `geometry-coordinate-leader ${className}`), label);
        }
        occupied.push(best.rect);
      };
      placeLabel("cos θ", format(cosine), { x: point.x, y: center.y }, { x: 0, y: ySide }, "geometry-cos-label");
      placeLabel("sin θ", format(sine), { x: center.x, y: point.y }, { x: -xSide, y: 0 }, "geometry-sin-label");
      return;
    }

    const origin = { x: 105, y: 215 }, radius = 145;
    const point = { x: origin.x + radius * cosine, y: origin.y - radius * sine };
    if (degree === 0 || degree === 90) {
      figure.append(line(origin.x, origin.y, point.x, point.y, "geometry-hypotenuse"));
      return;
    }
    const foot = { x: point.x, y: origin.y };
    figure.append(
      polygon([origin, foot, point], "geometry-triangle"),
      segment(origin, foot, "geometry-cos"), segment(foot, point, "geometry-sin"), segment(origin, point, "geometry-hypotenuse"),
      rightAngle(foot, origin, point),
      edgeLabel("1", origin, point, -16, "geometry-label"),
      edgeLabel("cos θ", origin, foot, 26, "geometry-label geometry-cos-label"),
      edgeLabel("sin θ", foot, point, 28, "geometry-label geometry-sin-label"),
    );
  };
  range.addEventListener("input", draw);
  draw();
};

const rightTriangleTarget = document.getElementById("right-triangle-tool");
if (rightTriangleTarget) createTool(rightTriangleTarget, { min: 0, max: 90, initial: 45, label: "角度", unitCircle: false });

const unitCircleTarget = document.getElementById("unit-circle-tool");
if (unitCircleTarget) createTool(unitCircleTarget, { min: -360, max: 720, initial: 45, label: "角度", unitCircle: true });
