'use strict';

/**
 * Builds the admin dashboard into one embedded module.
 *
 * The dashboard is plain HTML/CSS/JS with no bundler: this script inlines the
 * three source files into src/admin/page.js so the API can serve the whole page
 * from one require(). That keeps the Vercel function self-contained — there is
 * no static asset for the platform to lose.
 *
 *   npm run build:admin
 */

const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'admin-src');
const OUT = path.join(__dirname, '..', 'src', 'admin', 'page.js');

function read(name) {
  return fs.readFileSync(path.join(SRC, name), 'utf8');
}

function main() {
  const shell = read('index.html');
  const styles = read('styles.css');
  const scripts = ['core.js', 'pages1.js', 'pages2.js', 'actions.js']
    .map((file) => `/* ---- ${file} ---- */\n${read(file)}`)
    .join('\n');

  // A literal </script> inside an inline script would end the tag early.
  const safeScripts = scripts.replace(/<\/script/gi, '<\\/script');

  const html = shell
    .replace('/*__STYLES__*/', () => styles)
    .replace('/*__CORE__*/', () => safeScripts)
    .replace('/*__PAGES__*/', () => '');

  const module = `'use strict';\n\n/**\n * Generated file — do not edit by hand.\n * Source: admin-src/{index.html,styles.css,core.js,pages1.js,pages2.js,actions.js}\n * Rebuild with: npm run build:admin\n */\n\nconst HTML = ${JSON.stringify(html)};\n\nmodule.exports = { html: () => HTML, length: HTML.length };\n`;

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, module);
  console.log(`admin page built: ${html.length} bytes -> ${path.relative(process.cwd(), OUT)}`);
}

main();
