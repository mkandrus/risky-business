// Does the game code use a name that nobody declared? Such a line only breaks once it runs, so a crash can hide for weeks.
//   node assets-src/names.test.mjs [folder]
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
if (!process.execArgv.includes('--expose-internals')) {
  try {
    execFileSync(
      process.execPath,
      ['--expose-internals', '--no-warnings', fileURLToPath(import.meta.url), ...process.argv.slice(2)],
      {
        stdio: 'inherit',
      },
    );
  } catch (e) {
    process.exit(e.status || 1);
  }
  process.exit(0);
}
const { createRequire } = await import('node:module'),
  { parse } = createRequire(import.meta.url)('internal/deps/acorn/acorn/dist/acorn'),
  root = process.argv[2]
    ? pathToFileURL(process.argv[2].replace(/[\\/]*$/, '/'))
    : new URL('../game/js/', import.meta.url),
  KNOWN = new Set(
    'window document navigator location history screen performance requestAnimationFrame cancelAnimationFrame setTimeout clearTimeout setInterval clearInterval queueMicrotask fetch console localStorage sessionStorage indexedDB crypto caches alert confirm prompt atob btoa structuredClone getComputedStyle matchMedia addEventListener removeEventListener dispatchEvent innerWidth innerHeight devicePixelRatio isSecureContext Image Audio AudioContext webkitAudioContext OfflineAudioContext AudioWorkletNode AudioWorkletProcessor registerProcessor sampleRate currentTime MediaRecorder MediaStream Blob File FileReader FormData URL URLSearchParams Headers Request Response AbortController AbortSignal TextEncoder TextDecoder CompressionStream DecompressionStream ReadableStream WebSocket EventSource BroadcastChannel RTCPeerConnection RTCSessionDescription RTCIceCandidate Worker SharedWorker ImageData ImageBitmap createImageBitmap OffscreenCanvas Path2D DOMParser DOMMatrix DOMPoint XMLSerializer Event CustomEvent KeyboardEvent PointerEvent MouseEvent MessageChannel MutationObserver ResizeObserver IntersectionObserver Node Element HTMLElement HTMLCanvasElement HTMLInputElement CSS FontFace customElements GamepadButton WebGL2RenderingContext WebAssembly EyeDropper DataTransfer process self postMessage onmessage importScripts scrollTo open close undefined NaN Infinity arguments'.split(
      ' ',
    ),
  );
for (const k of Object.getOwnPropertyNames(globalThis))
  if (!['name', 'status', 'event', 'length'].includes(k)) KNOWN.add(k);
const names = (p, add) => {
  if (!p) return;
  if (p.type === 'Identifier') add(p.name);
  else if (p.type === 'ObjectPattern') p.properties.forEach((q) => names(q.value || q.argument, add));
  else if (p.type === 'ArrayPattern') p.elements.forEach((q) => names(q, add));
  else if (p.type === 'AssignmentPattern') names(p.left, add);
  else if (p.type === 'RestElement') names(p.argument, add);
};
const kids = function* (n) {
  for (const k in n) {
    const v = n[k];
    if (Array.isArray(v)) for (const q of v) q?.type && (yield [k, q]);
    else if (v?.type) yield [k, v];
  }
};
const FN = /Function/,
  BLOCK = /^(BlockStatement|For|Switch|Program|CatchClause|StaticBlock)/;
// what a block declares itself, and the vars from anywhere inside a function
function declared(n, set) {
  const add = (x) => set.add(x),
    list =
      n.type === 'SwitchStatement'
        ? n.cases.flatMap((c) => c.consequent)
        : /^For/.test(n.type)
          ? [n.init || n.left]
          : Array.isArray(n.body)
            ? n.body
            : [];
  for (let s of list) {
    if (/^Export/.test(s?.type)) s = s.declaration || s;
    if (s?.type === 'VariableDeclaration') s.declarations.forEach((d) => names(d.id, add));
    else if (/^(Function|Class)Declaration$/.test(s?.type)) s.id && add(s.id.name);
    else if (s?.type === 'ImportDeclaration') s.specifiers.forEach((q) => add(q.local.name));
  }
}
const vars = (n, set, top = true) => {
  if (!top && FN.test(n.type)) return;
  if (n.type === 'VariableDeclaration' && n.kind === 'var')
    n.declarations.forEach((d) => names(d.id, (x) => set.add(x)));
  for (const [, q] of kids(n)) vars(q, set, false);
};
let files = 0,
  bad = 0;
for (const f of readdirSync(root, { recursive: true })) {
  if (!/\.m?js$/.test(f)) continue;
  files++;
  const src = readFileSync(new URL(f.replaceAll('\\', '/'), root), 'utf8'),
    seen = new Set();
  const walk = (n, up, key, parent) => {
    let sc = up;
    if (FN.test(n.type)) {
      sc = [new Set(['arguments']), ...up];
      n.params.forEach((p) => names(p, (x) => sc[0].add(x)));
      if (n.id) sc[0].add(n.id.name);
      vars(n.body, sc[0]);
    } else if (n.type === 'ClassExpression' && n.id) sc = [new Set([n.id.name]), ...up];
    else if (BLOCK.test(n.type)) {
      sc = [new Set(), ...up];
      declared(n, sc[0]);
      if (n.type === 'CatchClause') names(n.param, (x) => sc[0].add(x));
      if (n.type === 'Program') vars(n, sc[0]);
    }
    if (n.type === 'Identifier') {
      const label =
          /^(LabeledStatement|BreakStatement|ContinueStatement|MetaProperty)$/.test(parent.type) ||
          /^(Im|Ex)port\w*Specifier$/.test(parent.type),
        field =
          !parent.computed &&
          ((parent.type === 'MemberExpression' && key === 'property') ||
            (/^(Property|MethodDefinition|PropertyDefinition)$/.test(parent.type) &&
              key === 'key' &&
              !parent.shorthand)),
        asked = parent.type === 'UnaryExpression' && parent.operator === 'typeof';
      if (!label && !field && !asked && !KNOWN.has(n.name) && !up.some((s) => s.has(n.name))) {
        const at = `${f}:${n.loc.start.line}  ${n.name}`;
        if (!seen.has(at)) bad++, seen.add(at), console.log('FAIL', at);
      }
    }
    for (const [k, q] of kids(n)) walk(q, sc, k, n);
  };
  const tree = parse(src, { ecmaVersion: 'latest', sourceType: 'module', locations: true, allowHashBang: true });
  walk(tree, [], '', tree);
}
console.log(bad ? `FAILED ${bad} names nobody declared` : `NAMES OK ${files} files`);
process.exit(bad ? 1 : 0);
