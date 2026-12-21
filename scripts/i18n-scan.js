#!/usr/bin/env node
/**
 * Phase 34.1: finds English text written straight into the app screens instead of the i18n files.
 *
 *   node scripts/i18n-scan.js            list every hard-coded string, by file and line
 *   node scripts/i18n-scan.js --check    fail when a file has more than scripts/i18n-baseline.json allows
 *   node scripts/i18n-scan.js --baseline rewrite the baseline from today's counts
 *
 * It reads the TypeScript syntax tree, so multi-line JSX is caught. What counts as text:
 * JSX text, string literals shown as JSX children (also inside `a ? 'x' : 'y'`), string props
 * people read (title, label, placeholder, ...), and the title and message of Alert.alert.
 * Brand names, symbols and single words in lower case (style names, ids) are skipped.
 */
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');
const SCAN_DIRS = ['apps/customer/src', 'apps/rider/src', 'packages/shared/src'];
const BASELINE = path.join(__dirname, 'i18n-baseline.json');

const TEXT_PROPS = new Set([
  'title', 'subtitle', 'label', 'placeholder', 'hint', 'message', 'description', 'body', 'caption',
  'emptyText', 'empty', 'cta', 'confirmLabel', 'cancelLabel', 'actionLabel', 'heading', 'note',
  'accessibilityLabel', 'accessibilityHint', 'sub', 'detail', 'value', 'error', 'helper',
]);
// Words that read the same in every language the apps offer.
const SAME_EVERYWHERE = new Set(['iPasada', 'iTrike', 'Pitaka', 'Pasada Dash', 'TODA', 'GCash', 'Maya', 'OK', 'PIN', 'SOS', 'OTP', 'QR', 'ID', 'PWD', 'Sponsored', 'STAGING',
  'YYYY-MM-DD', 'weRide', 'iRide', 'iP', 'you@example.com',
  // Example names and places in sign-up placeholders.
  'Tier 2', 'Aa', // a level name and a text-size sample
  'Juan', 'Santos', 'Dela Cruz', 'Maria Dela Cruz', '12 Rizal St.', 'Poblacion', 'Lipa City']);

function isHumanText(s) {
  const t = s.replace(/\s+/g, ' ').trim();
  if (!/[A-Za-z]{2,}/.test(t)) return false; // symbols, numbers, "·", "₱"
  if (SAME_EVERYWHERE.has(t)) return false;
  if (/^[a-z0-9_.:/#-]+$/.test(t)) return false; // ids, routes, style names, keys like 'tab.ride'
  if (/^https?:\/\//.test(t) || t.startsWith('©')) return false; // links, map attribution
  if (/^[A-Z0-9_]+$/.test(t)) return false; // ENUM_VALUES
  return true;
}

function walkFiles(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === 'i18n' || e.name === '__tests__' || e.name === 'node_modules') continue;
      walkFiles(p, out);
    } else if (e.name.endsWith('.tsx')) out.push(p);
  }
  return out;
}

function scanFile(file) {
  const src = fs.readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const hits = [];
  const add = (node, text) => {
    if (!isHumanText(text)) return;
    const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    hits.push({ line: line + 1, text: text.replace(/\s+/g, ' ').trim() });
  };
  const literalText = (n) => (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) ? n.text : ts.isTemplateExpression(n) ? n.head.text + n.templateSpans.map((s) => '…' + s.literal.text).join('') : null);
  // Strings an expression may show: 'x', `x ${y}`, a ? 'x' : 'y', a ?? 'x', a || 'x'.
  const shown = (n, cb) => {
    if (!n) return;
    if (ts.isParenthesizedExpression(n)) return shown(n.expression, cb);
    if (ts.isConditionalExpression(n)) { shown(n.whenTrue, cb); shown(n.whenFalse, cb); return; }
    if (ts.isBinaryExpression(n) && [ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.AmpersandAmpersandToken].includes(n.operatorToken.kind)) { shown(n.right, cb); if (n.operatorToken.kind !== ts.SyntaxKind.AmpersandAmpersandToken) shown(n.left, cb); return; }
    const t = literalText(n);
    if (t !== null) cb(n, t);
  };

  const visit = (node) => {
    if (ts.isJsxText(node)) add(node, node.text);
    else if (ts.isJsxExpression(node) && node.expression && (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent))) shown(node.expression, add);
    else if (ts.isJsxAttribute(node) && node.initializer && TEXT_PROPS.has(node.name.getText(sf))) {
      const init = node.initializer;
      if (ts.isStringLiteral(init)) add(init, init.text);
      else if (ts.isJsxExpression(init) && init.expression) shown(init.expression, add);
    } else if (ts.isCallExpression(node) && /^Alert\.alert$/.test(node.expression.getText(sf))) {
      node.arguments.slice(0, 2).forEach((a) => shown(a, add));
      const buttons = node.arguments[2];
      if (buttons && ts.isArrayLiteralExpression(buttons)) {
        for (const b of buttons.elements) {
          if (!ts.isObjectLiteralExpression(b)) continue;
          for (const p of b.properties) if (ts.isPropertyAssignment(p) && p.name.getText(sf) === 'text') shown(p.initializer, add);
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return hits;
}

function scanAll() {
  const result = {};
  for (const d of SCAN_DIRS) {
    for (const f of walkFiles(path.join(ROOT, d), [])) {
      const hits = scanFile(f);
      if (hits.length) result[path.relative(ROOT, f).split(path.sep).join('/')] = hits;
    }
  }
  return result;
}

/**
 * Phase 34.5: every string an app shows in Filipino must have a Filipino version.
 * Keyed text (t('key')): each key in en.ts must be in fil.ts. Text keyed by the English
 * (tl('...'), tlNow('...'), msg('...')): each must be in text.fil.ts. Shared screens: en.ts vs fil.ts.
 */
function objectKeys(file) {
  const sf = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const keys = new Set();
  const visit = (n) => {
    if (ts.isPropertyAssignment(n) && ts.isObjectLiteralExpression(n.parent) && (ts.isStringLiteral(n.name) || ts.isIdentifier(n.name))) keys.add(n.name.text);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return keys;
}

function textCalls(dir) {
  const found = new Map();
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (!['node_modules', '__tests__', 'i18n'].includes(e.name)) walk(p); continue; }
      if (!/\.tsx?$/.test(e.name)) continue;
      const sf = ts.createSourceFile(p, fs.readFileSync(p, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      const visit = (n) => {
        if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && ['tl', 'tlNow', 'msg'].includes(n.expression.text)) {
          const a = n.arguments[0];
          if (a && (ts.isStringLiteral(a) || ts.isNoSubstitutionTemplateLiteral(a))) {
            const { line } = sf.getLineAndCharacterOfPosition(a.getStart(sf));
            if (!found.has(a.text)) found.set(a.text, `${path.relative(ROOT, p).split(path.sep).join('/')}:${line + 1}`);
          }
        }
        ts.forEachChild(n, visit);
      };
      visit(sf);
    }
  };
  walk(dir);
  return found;
}

function missingTranslations() {
  const problems = [];
  const pairs = [
    ['packages/shared/src/i18n/en.ts', 'packages/shared/src/i18n/fil.ts'],
    ['apps/customer/src/i18n/en.ts', 'apps/customer/src/i18n/fil.ts'],
    ['apps/rider/src/i18n/en.ts', 'apps/rider/src/i18n/fil.ts'],
  ];
  for (const [enFile, filFile] of pairs) {
    const fil = objectKeys(path.join(ROOT, filFile));
    for (const k of objectKeys(path.join(ROOT, enFile))) if (!fil.has(k)) problems.push(`${filFile}: no Filipino for '${k}'`);
  }
  for (const app of ['customer', 'rider']) {
    const fil = objectKeys(path.join(ROOT, `apps/${app}/src/i18n/text.fil.ts`));
    for (const [text, where] of textCalls(path.join(ROOT, `apps/${app}/src`))) if (!fil.has(text)) problems.push(`apps/${app}/src/i18n/text.fil.ts: no Filipino for ${JSON.stringify(text)} (${where})`);
  }
  return problems;
}

const mode = process.argv[2];
if (mode === '--missing-json') {
  // For tooling: the tl()/msg() strings without Filipino, per app.
  const out = {};
  for (const app of ['customer', 'rider']) {
    const fil = objectKeys(path.join(ROOT, `apps/${app}/src/i18n/text.fil.ts`));
    out[app] = [...textCalls(path.join(ROOT, `apps/${app}/src`)).keys()].filter((t) => !fil.has(t));
  }
  console.log(JSON.stringify(out, null, 1));
  process.exit(0);
}
const found = scanAll();
const counts = Object.fromEntries(Object.entries(found).map(([f, h]) => [f, h.length]));
const total = Object.values(counts).reduce((a, b) => a + b, 0);

if (mode === '--baseline') {
  const sorted = Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(BASELINE, JSON.stringify(sorted, null, 2) + '\n');
  console.log(`Baseline written: ${total} strings in ${Object.keys(counts).length} files.`);
} else if (mode === '--check') {
  const allowed = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : {};
  const over = Object.entries(found).filter(([f, h]) => h.length > (allowed[f] ?? 0));
  if (over.length) {
    console.error('New English text written straight into these screens. Use t(...) and add it to the i18n files:');
    for (const [f, h] of over) {
      console.error(`\n  ${f} (${h.length}, allowed ${allowed[f] ?? 0})`);
      h.forEach((x) => console.error(`    L${x.line}: ${x.text}`));
    }
    process.exit(1);
  }
  const missing = missingTranslations();
  if (missing.length) {
    console.error('Strings with no Filipino version:\n  ' + missing.join('\n  '));
    process.exit(1);
  }
  console.log(`i18n check passed: ${total} known hard-coded strings left, none new; every translated string has Filipino.`);
} else {
  for (const [f, h] of Object.entries(found).sort(([a], [b]) => a.localeCompare(b))) {
    console.log(`\n${f} (${h.length})`);
    h.forEach((x) => console.log(`  L${x.line}: ${x.text}`));
  }
  console.log(`\n${total} hard-coded strings in ${Object.keys(found).length} files.`);
}
