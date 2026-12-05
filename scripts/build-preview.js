const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist-preview');
const preview = path.join(root, 'preview-site');

function copyDirectory(source, destination) {
  fs.mkdirSync(destination, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(destination, entry.name);
    if (entry.isDirectory()) copyDirectory(from, to);
    else if (entry.isFile()) fs.copyFileSync(from, to);
  }
}

function copyFile(source, destination) {
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
}

const previewHtml = fs.readFileSync(path.join(preview, 'index.html'), 'utf8');
const previewScript = fs.readFileSync(path.join(preview, 'js', 'preview.js'), 'utf8');
const previewCatalog = fs.readFileSync(path.join(preview, 'catalog.json'), 'utf8');
const privateContent = /\/api\/|zayra_(?:token|user)|fillDemoCreds|password|admin/i;

if (privateContent.test(previewHtml) || privateContent.test(previewScript) || privateContent.test(previewCatalog)) {
  throw new Error('Preview source contains content that must not be published.');
}

copyFile(path.join(preview, 'index.html'), path.join(output, 'index.html'));
copyFile(path.join(preview, 'catalog.json'), path.join(output, 'catalog.json'));
copyFile(path.join(preview, 'js', 'preview.js'), path.join(output, 'js', 'preview.js'));
copyFile(path.join(root, 'public', 'css', 'style.css'), path.join(output, 'css', 'style.css'));
copyDirectory(path.join(root, 'public', 'images'), path.join(output, 'images'));

console.log('Built the static ZAYRA preview without backend code, private data, or credentials.');
