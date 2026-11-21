const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { optimize } = require('svgo');

async function loadAsset(cache, asset, fetchAsset = fetch) {
  const file = path.join(cache, asset.file);
  const valid = (data) => crypto.createHash('sha256').update(data).digest('hex') === asset.sha256;
  if (fs.existsSync(file)) {
    const data = fs.readFileSync(file);
    if (valid(data)) return data;
  }
  let response;
  try {
    response = await fetchAsset(asset.url);
  } catch (error) {
    throw new Error(`Could not download Typst asset ${asset.file}: ${error.message}`, { cause: error });
  }
  if (!response.ok) throw new Error(`Could not download Typst asset ${asset.file}: HTTP ${response.status}`);
  const data = Buffer.from(await response.arrayBuffer());
  if (!valid(data)) throw new Error(`Typst asset ${asset.file} failed SHA-256 verification`);
  fs.mkdirSync(cache, { recursive: true });
  fs.writeFileSync(file, data);
  return data;
}

function collectTypstBlocks(nodes, found = []) {
  for (const node of nodes || []) {
    if (node.type === 'typst-block') found.push(node);
    if (node.type === 'tag') collectTypstBlocks(node.children, found);
    for (const item of node.items || []) collectTypstBlocks(item.blocks, found);
  }
  return found;
}

let instance;
async function getTypst(root) {
  if (instance) return instance;
  const { $typst, TypstSnippet } = await import('@myriaddreamin/typst.ts/dist/esm/contrib/snippet.mjs');
  const { MemoryAccessModel } = await import('@myriaddreamin/typst.ts/dist/esm/fs/memory.mjs');
  const memory = new MemoryAccessModel();
  const directory = path.join(root, 'tools/typst-diagrams');
  const manifest = JSON.parse(fs.readFileSync(path.join(directory, 'assets.json'), 'utf8'));
  const cache = path.join(directory, '.cache');
  const [cetz, oxifmt, font] = await Promise.all([
    loadAsset(cache, manifest.cetz), loadAsset(cache, manifest.oxifmt),
    loadAsset(cache, manifest.mathFont),
  ]);
  const archives = { cetz, oxifmt };
  const extracted = new Map();
  const registry = { resolve(spec, context) {
    if (spec.namespace !== 'preview' || !/^[a-z0-9-]+$/.test(spec.name) || !/^\d+\.\d+\.\d+$/.test(spec.version)) return undefined;
    const asset = manifest[spec.name];
    if (!asset || asset.version !== spec.version || !archives[spec.name]) return undefined;
    const target = `/@memory/packages/${spec.name}/${spec.version}`;
    if (!extracted.has(spec.name)) {
      const files = [];
      context.untar(archives[spec.name], (name, data, mtime) => files.push([name, data, mtime]));
      extracted.set(spec.name, files);
    }
    for (const [name, data, mtime] of extracted.get(spec.name)) {
      memory.insertFile(`${target}/${name}`, data, new Date(mtime));
    }
    return target;
  } };
  $typst.setCompilerInitOptions({ getModule: () => fs.readFileSync(require.resolve('@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm')) });
  $typst.setRendererInitOptions({ getModule: () => fs.readFileSync(require.resolve('@myriaddreamin/typst-ts-renderer/pkg/typst_ts_renderer_bg.wasm')) });
  $typst.use(TypstSnippet.withAccessModel(memory), TypstSnippet.withPackageRegistry(registry),
    TypstSnippet.disableDefaultFontAssets(), TypstSnippet.preloadFonts([font]));
  instance = { typst: $typst, prelude: fs.readFileSync(path.join(directory, 'prelude.typ'), 'utf8') };
  return instance;
}

async function renderTypstBlocks(root, ast, assetsRoot) {
  const images = new Map();
  const assets = [];
  const blocks = collectTypstBlocks(ast.children);
  if (!blocks.length) return { images, assets };
  const { typst, prelude } = await getTypst(root);
  fs.mkdirSync(assetsRoot, { recursive: true });
  for (const node of blocks) {
    let svg;
    try {
      svg = await typst.svg({ mainContent: `${prelude}\n${node.value}` });
      // The renderer includes browser interaction scripts and invisible HTML
      // text-selection overlays. Static images need neither; removing them
      // also keeps the result valid standalone SVG and reduces its size.
      svg = svg.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '')
        .replace(/<foreignObject\b[^>]*>[\s\S]*?<\/foreignObject>/g, '');
      svg = optimize(svg).data;
    } catch (error) {
      throw new Error(`Typst diagram compilation failed: ${String(error)}`, { cause: error });
    }
    const name = `${crypto.createHash('sha256').update(svg).digest('hex').slice(0, 20)}.svg`;
    const file = path.join(assetsRoot, name);
    fs.writeFileSync(file, svg);
    const marker = `MDR_TYPST_ASSET_${assets.length}_END`;
    assets.push({ marker, file });
    images.set(node, marker);
  }
  return { images, assets };
}

module.exports = { collectTypstBlocks, loadAsset, renderTypstBlocks };
