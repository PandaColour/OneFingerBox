const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const { root, runtimeFiles } = require('./check-package')

function bundle() {
  const modules = runtimeFiles().filter(f => f.endsWith('.js') && f !== 'game.js').map(file => {
    const source = fs.readFileSync(path.join(root, file), 'utf8')
    return JSON.stringify(file) + ': function(require, module, exports) {\n' + source + '\n}'
  }).join(',\n')
  return `(function(){const modules={${modules}},cache={};function load(id){if(cache[id])return cache[id].exports;const module=cache[id]={exports:{}};modules[id](name=>{const parts=id.split('/');parts.pop();for(const p of name.split('/')){if(p==='..')parts.pop();else if(p!=='.')parts.push(p)}return load(parts.join('/')+'.js')},module,module.exports);return module.exports}window.ofb=load('js/runtime.js').startGame();})();`
}

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' }
const server = http.createServer((req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname === '/bundle.js') {
      res.writeHead(200, { 'Content-Type': types['.js'], 'Cache-Control': 'no-store' }); res.end(bundle()); return
    }
    const name = decodeURIComponent(url.pathname === '/' ? '/preview/index.html' : url.pathname)
    const file = path.resolve(root, '.' + name)
    if (!file.startsWith(root + path.sep) || !['/preview/', '/assets/'].some(prefix => name.startsWith(prefix))) { res.writeHead(404); res.end(); return }
    const data = fs.readFileSync(file)
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(data)
  } catch (_) { res.writeHead(404); res.end('Not found') }
})
module.exports={bundle,types}
if(require.main===module) server.listen(Number(process.env.OFB_PREVIEW_PORT || 8765), '127.0.0.1', () => {
  console.log('冒险仓库 本地预览：http://127.0.0.1:' + server.address().port)
})
