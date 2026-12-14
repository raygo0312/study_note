import "./trigonometric-ratios.css";

type GraphApi = {
  evalCommand: (command: string) => boolean;
  setPerspective: (name: string) => void;
  remove: () => void;
  setValue: (name: string, value: number) => void;
  setVisible: (name: string, visible: boolean) => void;
  setLabelVisible: (name: string, visible: boolean) => void;
  setColor: (name: string, r: number, g: number, b: number) => void;
  setLineThickness: (name: string, value: number) => void;
  setLineStyle: (name: string, value: number) => void;
  setPointSize: (name: string, value: number) => void;
  setSize: (width: number, height: number) => void;
  setCoordSystem: (xmin: number, xmax: number, ymin: number, ymax: number) => void;
  setAxisLabels: (view: number, x: string, y: string, z: string) => void;
  setAxisSteps: (view: number, x: number, y: number, z: number) => void;
  setAxesVisible: (x: boolean, y: boolean) => void;
  setGridVisible: (visible: boolean) => void;
};
type GeoGebraConstructor = new (options: {
  id: string;
  appName: string;
  width: number;
  height: number;
  language: string;
  perspective: string;
  showToolBar: boolean;
  showMenuBar: boolean;
  showAlgebraInput: boolean;
  enableRightClick: boolean;
  enableShiftDragZoom: boolean;
  enableLabelDrags: boolean;
  appletOnLoad: (api: GraphApi) => void;
}, html5: boolean) => { inject: (id: string) => void };

let ggbLoad: Promise<GeoGebraConstructor> | undefined;
const getGgb = () => ggbLoad ??= new Promise<GeoGebraConstructor>((resolve, reject) => {
  const windowWithGgb = window as Window & { GGBApplet?: GeoGebraConstructor };
  if (windowWithGgb.GGBApplet) {
    resolve(windowWithGgb.GGBApplet);
    return;
  }
  const script = document.createElement("script");
  script.src = "https://www.geogebra.org/apps/deployggb.js";
  script.async = true;
  const fail = () => { script.remove(); reject(new Error("GeoGebra loader unavailable")); };
  const timeout = window.setTimeout(fail, 12000);
  script.addEventListener("load", () => {
    window.clearTimeout(timeout);
    const Constructor = windowWithGgb.GGBApplet;
    if (Constructor) resolve(Constructor);
    else fail();
  }, { once: true });
  script.addEventListener("error", () => { window.clearTimeout(timeout); fail(); }, { once: true });
  document.head.append(script);
}).catch(error => { ggbLoad = undefined; throw error; });

const similarity = document.querySelector<HTMLElement>("#similarity-figure");
if (similarity) {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const media = `${base}/media/math/school`;
  similarity.innerHTML = `
    <button class="trig-play" type="button" aria-label="相似の作図を再生">
      <video muted playsinline preload="none" width="960" height="480"
        poster="${media}/trig-similarity.webp" src="${media}/trig-similarity.mp4" aria-hidden="true"></video>
      <span class="trig-play-icon" aria-hidden="true">▶</span>
    </button>
    <p class="trig-play-status" role="status"></p>`;
  const button = similarity.querySelector("button")!;
  const video = similarity.querySelector("video")!;
  const icon = button.querySelector("span")!;
  const status = similarity.querySelector<HTMLElement>(".trig-play-status")!;
  const sync = () => {
    const playing = !video.paused && !video.ended;
    icon.textContent = playing ? "Ⅱ" : "▶";
    button.setAttribute("aria-label", playing ? "作図を一時停止" : video.ended ? "作図をもう一度再生" : "相似の作図を再生");
  };
  button.addEventListener("click", () => {
    if (!video.paused && !video.ended) video.pause();
    else {
      if (video.ended) video.currentTime = 0;
      status.textContent = "";
      void video.play().catch(() => {
        status.textContent = "動画を再生できませんでした。作図の手順は下の本文で読めます。";
        sync();
      });
    }
  });
  for (const event of ["play", "pause", "ended"]) video.addEventListener(event, sync);
}

const format = (value: number) => String(Math.round(value * 10000) / 10000).replace("-", "−");

function trigTool(host: HTMLElement, isCircle: boolean) {
  const mode = isCircle ? "circle" : "triangle";
  const mountId = `trig-ggb-${mode}`;
  const min = isCircle ? -360 : 0;
  const max = isCircle ? 720 : 90;
  const presets = isCircle ? [0, 45, 90, 120, 180, 270, 360] : [0, 30, 45, 60, 90];
  host.classList.add("trig-ggb");
  host.innerHTML = `
    <label for="trig-angle-${mode}">角度 θ <output id="trig-degree-${mode}">45°</output></label>
    <input id="trig-angle-${mode}" type="range" min="${min}" max="${max}" step="1" value="45">
    <div class="trig-angle-presets" role="group" aria-label="角度を選ぶ">
      ${presets.map(deg => `<button type="button" data-angle="${deg}">${deg}°</button>`).join("")}
    </div>
    <div class="trig-angle-values">
      <span>sin θ <output data-value="sin"></output></span>
      <span>cos θ <output data-value="cos"></output></span>
      <span>tan θ <output data-value="tan"></output></span>
    </div>
    <div class="trig-ggb-stage ${isCircle ? "is-circle" : ""}" role="group" aria-label="${isCircle ? "単位円と横・縦軸への投影" : "斜辺を1にそろえた直角三角形"}">
      <div id="${mountId}" class="trig-ggb-mount" aria-hidden="true" inert></div>
      <div class="trig-ggb-placeholder">
        <p class="trig-ggb-state" role="status"></p>
        <button type="button" class="trig-ggb-load">操作図を読み込む</button>
      </div>
      <div class="trig-ggb-labels" aria-hidden="true" hidden>
        <span class="trig-cos-text">cos θ</span><span class="trig-sin-text">sin θ</span>
        ${isCircle ? "" : '<span class="trig-radius-text">1</span>'}
      </div>
    </div>
    <p class="trig-ggb-credit"><a href="https://www.geogebra.org/">GeoGebra</a> © GeoGebra GmbH</p>`;

  const stage = host.querySelector<HTMLElement>(".trig-ggb-stage")!;
  const mount = host.querySelector<HTMLElement>(".trig-ggb-mount")!;
  const labels = host.querySelector<HTMLElement>(".trig-ggb-labels")!;
  const placeholder = host.querySelector<HTMLElement>(".trig-ggb-placeholder")!;
  const status = host.querySelector<HTMLElement>(".trig-ggb-state")!;
  const load = host.querySelector<HTMLButtonElement>(".trig-ggb-load")!;
  const slider = host.querySelector<HTMLInputElement>("input")!;
  const degree = host.querySelector<HTMLOutputElement>(`#trig-degree-${mode}`)!;
  const buttons = host.querySelectorAll<HTMLButtonElement>("[data-angle]");
  const results = ["sin", "cos", "tan"].map(name => host.querySelector<HTMLOutputElement>(`[data-value="${name}"]`)!);
  let api: GraphApi | undefined;
  let loading = false;
  let failed = false;
  let bounds = { left: -1.5, bottom: -1.5, width: 3, height: 3 };

  const fit = () => {
    if (!api) return;
    const width = stage.clientWidth, height = stage.clientHeight;
    if (width < 2 || height < 2) return;
    const span = isCircle ? 2.85 : 1.85;
    const rise = span * height / width;
    bounds = {
      left: (isCircle ? 0 : 0.49) - span / 2,
      bottom: (isCircle ? 0 : 0.43) - rise / 2,
      width: span, height: rise,
    };
    api.setSize(width, height);
    api.setCoordSystem(bounds.left, bounds.left + span, bounds.bottom, bounds.bottom + rise);
  };
  const label = (selector: string, x: number, y: number, dx: number, dy: number) => {
    const tag = labels.querySelector<HTMLElement>(selector)!;
    tag.style.left = `calc(${100 * (x - bounds.left) / bounds.width}% + ${dx}px)`;
    tag.style.top = `calc(${100 * (1 - (y - bounds.bottom) / bounds.height)}% + ${dy}px)`;
  };
  const draw = () => {
    const d = Number(slider.value);
    const angle = d * Math.PI / 180;
    const sin = Math.sin(angle), cos = Math.cos(angle);
    degree.value = `${d}°`;
    slider.setAttribute("aria-valuetext", `${d} 度`);
    results[0].value = format(sin);
    results[1].value = format(cos);
    results[2].value = (d - 90) % 180 === 0 ? "定義されない" : format(Math.tan(angle));
    for (const button of buttons) button.setAttribute("aria-pressed", String(Number(button.dataset.angle) === d));
    api?.setValue("k", d);
    labels.hidden = !api || (!isCircle && (d === 0 || d === 90));
    if (!labels.hidden) {
      if (isCircle) {
        const cosDx = Math.abs(cos) < 0.17 ? 33 : Math.abs(cos) > 0.83 ? -31 * Math.sign(cos) : 0;
        const sinDy = Math.abs(sin) < 0.17 ? -15 : Math.abs(sin) > 0.85 ? 30 * Math.sign(sin) : 0;
        label(".trig-cos-text", cos, 0, cosDx, sin < 0 ? -19 : 19);
        label(".trig-sin-text", 0, sin, cos < 0 ? 34 : -34, sinDy);
      } else {
        label(".trig-cos-text", cos / 2, 0, 0, 17);
        label(".trig-sin-text", cos, sin / 2, 34, 0);
        label(".trig-radius-text", cos / 2, sin / 2, -17 * sin, -17 * cos);
      }
    }
  };

  function configure(a: GraphApi) {
    a.setPerspective("G");
    const commands = [
      "k = 45", "O = (0, 0)",
      "u = If(Mod(k - 90, 180) == 0, 0, cos(k°))",
      "v = If(Mod(k, 180) == 0, 0, sin(k°))",
      "P = (u, v)", "X = (u, 0)", "Y = (0, v)",
      "radius = Segment(O, P)", "base = Segment(O, X)", "rise = Segment(X, P)",
      ...(isCircle ? ["unitcircle = Circle(O, 1)", "project = Segment(P, Y)"] : ["corner = Angle(P, X, O)", "thetaMark = Angle(X, O, P)"]),
    ];
    for (const command of commands) if (!a.evalCommand(command)) throw new Error(`Invalid construction: ${command}`);
    a.setAxesVisible(isCircle, isCircle);
    if (isCircle) {
      a.setAxisLabels(1, "x", "y", "");
      a.setAxisSteps(1, 1, 1, 1);
    }
    a.setGridVisible(false);
    for (const name of ["O", "P", "X", "Y", "radius", "base", "rise", "project", "unitcircle", "corner", "thetaMark"]) a.setLabelVisible(name, false);
    for (const name of ["O", "P", "X", "Y"]) a.setPointSize(name, 4);
    for (const name of ["k", "u", "v", ...(!isCircle ? ["Y"] : [])]) a.setVisible(name, false);
    a.setColor("radius", 64, 61, 122);
    a.setColor("base", 15, 98, 83);
    a.setColor("X", 15, 98, 83);
    a.setColor("rise", 136, 56, 84);
    a.setColor("Y", 136, 56, 84);
    a.setColor("P", 35, 60, 73);
    for (const n of ["radius", "base", "rise"]) a.setLineThickness(n, 5);
    if (isCircle) {
      a.setColor("unitcircle", 103, 122, 129);
      a.setColor("project", 136, 56, 84);
      for (const n of ["rise", "project"]) a.setLineStyle(n, 1);
    } else {
      a.setColor("thetaMark", 152, 80, 16);
    }
    api = a;
    fit();
    draw();
  }

  async function activate() {
    if (api || loading) return;
    loading = true;
    failed = false;
    load.disabled = true;
    status.textContent = "操作図を読み込み中…";
    try {
      const Applet = await getGgb();
      await new Promise<void>((resolve, reject) => {
        let expired = false;
        const timeout = window.setTimeout(() => {
          expired = true;
          reject(new Error("GeoGebra applet timed out"));
        }, 35000);
        new Applet({
          id: `ggb-${mode}`, appName: "classic", language: "ja", perspective: "G",
          width: stage.clientWidth, height: stage.clientHeight,
          showToolBar: false, showMenuBar: false, showAlgebraInput: false,
          enableRightClick: false, enableShiftDragZoom: false, enableLabelDrags: false,
          appletOnLoad: a => {
            window.clearTimeout(timeout);
            if (expired) { a.remove(); return; }
            try { configure(a); resolve(); }
            catch (error) { reject(error); }
          },
        }, true).inject(mountId);
      });
      placeholder.hidden = true;
    } catch {
      mount.replaceChildren();
      failed = true;
      status.textContent = "図を読み込めませんでした。角度と値の比較はそのまま使えます。";
    } finally {
      loading = false;
      load.disabled = false;
    }
  }
  load.addEventListener("click", () => { if (failed) mount.replaceChildren(); void activate(); });
  slider.addEventListener("input", draw);
  for (const button of buttons) button.addEventListener("click", () => {
    slider.value = button.dataset.angle!;
    draw();
  });
  new ResizeObserver(() => { fit(); draw(); }).observe(stage);
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      observer.disconnect();
      void activate();
    }
  }, { rootMargin: "160px" });
  observer.observe(stage);
  draw();
}

const tri = document.querySelector<HTMLElement>("#right-triangle-tool");
if (tri) trigTool(tri, false);
const circle = document.querySelector<HTMLElement>("#unit-circle-tool");
if (circle) trigTool(circle, true);
