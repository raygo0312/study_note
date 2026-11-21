const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { parse } = require('../src/parser');
const { parseSource, render } = require('../src/compiler');
const { format } = require('../src/formatter');
const { transformMath } = require('../src/math');
const { stripDirectives } = require('../src/tag-definitions');
const { extractTerms } = require('../src/term-dictionary');
const { createGeneratedPage } = require('../src/astro-integration');
const { loadAsset, renderTypstBlocks } = require('../src/typst-diagrams');

const source = [
  ':::section.example',
  '  :::.typst (写像の図)',
  '    #let x = $a * b$',
  '    @tag not-a-directive',
  '    #canvas({',
  '      draw.content((0, 0), x)',
  '    })',
  '  :::',
  ':::',
].join('\n');

test('Typst blocks retain their source across parsing and formatting', () => {
  assert.equal(transformMath(source), source);
  assert.equal(stripDirectives(source), source);
  assert.deepEqual(extractTerms(source), []);
  const block = parseSource(source).children[0].children[0];
  assert.equal(block.type, 'typst-block');
  assert.equal(block.alt, '写像の図');
  assert.equal(block.value, '#let x = $a * b$\n@tag not-a-directive\n#canvas({\n  draw.content((0, 0), x)\n})');
  assert.equal(format(source), source);
  assert.equal(parse(source).children[0].children[0].type, 'typst-block');
});

test('Typst blocks require a generated image and preserve accessible text', () => {
  const ast = parseSource(source);
  const block = ast.children[0].children[0];
  assert.throws(() => render(ast), /Typst diagrams require/);
  assert.match(render(ast, { typstImages: new Map([[block, 'MDR_TYPST_ASSET_0_END']]) }), /alt="写像の図"/);
});

test('generated Astro page imports the SVG as a Vite asset', () => {
  const page = createGeneratedPage({ sourcePath: '/pages/a.mdr', generatedPath: '/generated/a.astro',
    attributes: {}, html: '<img src="MDR_TYPST_ASSET_0_END">',
    assets: [{ marker: 'MDR_TYPST_ASSET_0_END', file: '/generated/typst-assets/abc.svg' }] });
  assert.match(page, /import typstImage0 from "\.\/typst-assets\/abc\.svg\?url"/);
  assert.match(page, /src=\{typstImage0\}/);
});

test('compiles a CeTZ diagram to a static SVG', async () => {
  const output = fs.mkdtempSync(path.join(os.tmpdir(), 'mdr-typst-'));
  try {
    const root = path.resolve(__dirname, '../../..');
    const ast = parseSource(':::.typst (点P)\n  #canvas({ content((0, 0), $P$) })\n:::');
    const result = await renderTypstBlocks(root, ast, output);
    const svg = fs.readFileSync(result.assets[0].file, 'utf8');
    assert.match(svg, /<svg\b/);
    assert.doesNotMatch(svg, /<script\b|<foreignObject\b/);
    assert.equal(result.images.size, 1);
  } finally {
    fs.rmSync(output, { recursive: true, force: true });
  }
});

test('downloads missing assets, reuses valid cache, and rejects altered downloads', async () => {
  const cache = fs.mkdtempSync(path.join(os.tmpdir(), 'mdr-assets-'));
  try {
    const data = Buffer.from('verified asset');
    const asset = { file: 'asset.bin', url: 'https://example.invalid/asset',
      sha256: crypto.createHash('sha256').update(data).digest('hex') };
    let calls = 0;
    const mockFetch = async () => {
      calls += 1;
      return { ok: true, arrayBuffer: async () => data };
    };
    assert.deepEqual(await loadAsset(cache, asset, mockFetch), data);
    assert.deepEqual(await loadAsset(cache, asset, mockFetch), data);
    assert.equal(calls, 1);
    fs.writeFileSync(path.join(cache, asset.file), 'broken');
    assert.deepEqual(await loadAsset(cache, asset, mockFetch), data);
    assert.equal(calls, 2);
    fs.writeFileSync(path.join(cache, asset.file), 'broken');
    await assert.rejects(loadAsset(cache, asset, async () => ({
      ok: true, arrayBuffer: async () => Buffer.from('different'),
    })), /SHA-256/);
  } finally {
    fs.rmSync(cache, { recursive: true, force: true });
  }
});
