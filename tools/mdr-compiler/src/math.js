const { typst2tex } = require('tex2typst');
const { matchCodeFence, matchTypstFence, splitSourceLines } = require('./source-syntax');
const PROTECTED_MATH_SLASH = '\uE000';
const PROTECTED_MATH_ASTERISK = '\uE001';
const PROTECTED_MATH_OPEN_BRACKET = '\uE002';
const PROTECTED_MATH_CLOSE_BRACKET = '\uE003';
const PROTECTED_MATH_AMPERSAND = '\uE004';

function transformMathLine(line, {
  markdown = false, protectDelimiters = false, protectMdr = false,
} = {}) {
  const parts = [];
  let cursor = 0;
  const codePattern = /`[^`\n]+`/g;
  let match;

  const convert = (text) => text.replace(/(?<!\\)\$(.+?)(?<!\\)\$/g, (_match, inner) => {
    const blockMathMode = /^\s.*\s$/.test(inner);
    let converted = typst2tex(inner.trim(), { blockMathMode });
    if (markdown) converted = converted.replace(/\r?\n/g, ' ');
    if (protectMdr) converted = converted
      .replaceAll('*', PROTECTED_MATH_ASTERISK)
      .replaceAll('[', PROTECTED_MATH_OPEN_BRACKET)
      .replaceAll(']', PROTECTED_MATH_CLOSE_BRACKET)
      .replaceAll('&', PROTECTED_MATH_AMPERSAND);
    if (protectDelimiters) converted = converted.replaceAll('\\', PROTECTED_MATH_SLASH);
    const slash = protectDelimiters ? PROTECTED_MATH_SLASH : '\\';
    const open = blockMathMode ? (markdown ? `\\\\[` : `${slash}[`) : (markdown ? `\\\\(` : `${slash}(`);
    const close = blockMathMode ? (markdown ? `\\\\]` : `${slash}]`) : (markdown ? `\\\\)` : `${slash})`);
    return `${open}${converted}${close}`;
  });

  while ((match = codePattern.exec(line)) !== null) {
    parts.push(convert(line.slice(cursor, match.index)));
    parts.push(match[0]);
    cursor = match.index + match[0].length;
  }
  parts.push(convert(line.slice(cursor)));
  return parts.join('');
}

function transformMath(source, options = {}) {
  let inFence = false;
  let typst = null;
  return splitSourceLines(source).map(({ text: line, newline }) => {
    if (typst) {
      if (matchTypstFence(line, typst.indent)) typst = null;
      return `${line}${newline}`;
    }
    if (!inFence && (typst = matchTypstFence(line))) return `${line}${newline}`;
    const fence = matchCodeFence(line, inFence);
    if (fence) {
      inFence = !inFence;
      return `${line}${newline}`;
    }
    return `${inFence ? line : transformMathLine(line, options)}${newline}`;
  }).join('');
}

module.exports = {
  PROTECTED_MATH_ASTERISK,
  PROTECTED_MATH_AMPERSAND,
  PROTECTED_MATH_CLOSE_BRACKET,
  PROTECTED_MATH_OPEN_BRACKET,
  PROTECTED_MATH_SLASH,
  transformMath,
  transformMathLine,
};
