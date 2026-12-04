// Fails when a hardcoded color or a default Tailwind color class is used instead
// of the design tokens in styles/globals.css. Run with `npm run check:colors`.
//
// Hex, rgb()/hsl() and arbitrary color values are allowed only inside the
// @theme blocks of styles/globals.css, where the tokens are defined.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIRS = ['pages', 'components', 'utils', 'styles'];
const EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.css']);
const TOKEN_FILE = join('styles', 'globals.css');

const PALETTE =
  'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|black|white';
const UTILITIES =
  'bg|text|border|border-[trblxy]|ring|ring-offset|outline|divide|from|via|to|fill|stroke|shadow|accent|caret|decoration|placeholder';

const RULES = [
  { name: 'hex color', pattern: /#[0-9a-fA-F]{3,8}\b/g },
  { name: 'rgb()/hsl() color', pattern: /\b(?:rgba?|hsla?|oklch|oklab)\(/g },
  {
    name: 'default Tailwind color class',
    pattern: new RegExp(`(?<![\\w-])(?:${UTILITIES})-(?:${PALETTE})(?:-\\d{2,3})?(?![\\w-])`, 'g'),
  },
  { name: 'opacity hover (no-op in Tailwind v4)', pattern: /\b(?:bg|text|border)-opacity-\d+/g },
];

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) yield* walk(path);
    else if (EXTENSIONS.has(extname(path))) yield path;
  }
}

/** Blanks out the @theme blocks, keeping line numbers, so their values are allowed. */
function withoutThemeBlocks(source) {
  return source.replace(/@theme[^{]*\{[^}]*\}/g, (block) => block.replace(/[^\n]/g, ' '));
}

const problems = [];
for (const dir of DIRS) {
  for (const path of walk(join(ROOT, dir))) {
    const file = relative(ROOT, path);
    let source = readFileSync(path, 'utf8');
    if (file === TOKEN_FILE) source = withoutThemeBlocks(source);
    source.split('\n').forEach((line, index) => {
      for (const { name, pattern } of RULES) {
        for (const match of line.matchAll(pattern)) {
          problems.push(`${file}:${index + 1}: ${name} "${match[0]}"`);
        }
      }
    });
  }
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  console.error(
    `\n${problems.length} hardcoded color(s). Use the tokens in ${TOKEN_FILE} instead (bg-brand, text-ink, border-line, ...).`,
  );
  process.exit(1);
}
console.log('No hardcoded colors found.');
