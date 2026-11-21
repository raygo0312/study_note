const CODE_FENCE_OPEN_PATTERN = /^[ \t]*```(.*)$/;
const CODE_FENCE_CLOSE_PATTERN = /^[ \t]*```[ \t]*$/;

function matchTypstFence(line, indent = null) {
  if (indent !== null) return line === `${indent}:::` || line.trimEnd() === `${indent}:::`;
  const match = /^([ \t]*):::\.typst(?:[ \t]+\((.*)\))?[ \t]*$/.exec(line);
  return match ? { indent: match[1], alt: match[2] || '' } : null;
}

function matchCodeFence(line, inFence = false) {
  if (inFence) {
    return CODE_FENCE_CLOSE_PATTERN.test(line)
      ? { closing: true, info: '' }
      : null;
  }
  const match = CODE_FENCE_OPEN_PATTERN.exec(line);
  return match ? { closing: false, info: match[1].trim() } : null;
}

function splitSourceLines(source) {
  const lines = [];
  let offset = 0;
  for (const match of source.matchAll(/([^\r\n]*)(\r\n|\n|\r|$)/g)) {
    const [, text, newline] = match;
    if (text === '' && newline === '' && offset === source.length) break;
    lines.push({ text, newline, offset });
    offset += text.length + newline.length;
    if (newline === '') break;
  }
  if (source === '') lines.push({ text: '', newline: '', offset: 0 });
  return lines;
}

module.exports = { matchCodeFence, matchTypstFence, splitSourceLines };
