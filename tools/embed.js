// Re-embeds the generators' output (generators/out/*.json) into index.html.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const put = (name, file) => { const json = fs.readFileSync(path.join(root, 'generators', 'out', file), 'utf8').trim(), re = new RegExp('^const ' + name + ' = .*;$', 'm');
  if (!re.test(html)) throw new Error('constant ' + name + ' not found in index.html'); html = html.replace(re, () => 'const ' + name + ' = ' + json + ';'); console.log('embedded', name, json.length, 'bytes'); };
put('LIB', 'lib.json'); put('TPL_BARROCO', 'barroco.json'); put('TPL_ARCANO', 'arcano.json'); put('TPL_LACERIA', 'laceria.json');
fs.writeFileSync(path.join(root, 'index.html'), html);
