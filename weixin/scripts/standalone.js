// A portable, file://-friendly copy of the actual preview and game. The
// development tools and data URIs stay out of the WeChat runtime package.
const fs = require('node:fs')
const path = require('node:path')
const { root, runtimeFiles, checkPackage } = require('./check-package')
const { bundle, types } = require('./preview-server')

function standalone() {
  const read = (name) => fs.readFileSync(path.join(root, name), 'utf8')
  const media = {}
  for (const file of runtimeFiles().filter((f) => f.startsWith('assets/'))) {
    const type = types[path.extname(file)]
    if (!type) throw Error('Unknown media type for ' + file)
    media[file] = 'data:' + type + ';base64,' + fs.readFileSync(path.join(root, file)).toString('base64')
  }
  const frame = read('preview/game.html').replace(/<link rel="icon"[^>]*>/, '').replace(/<script src="\/([^"]+)"><\/script>/g, (_, name) => {
    const js = name === 'bundle.js' ? bundle() : read(name)
    const preload =
      name === 'preview/wx-browser.js' ? 'window.OFB_PREVIEW_ASSETS = parent.OFB_PREVIEW_ASSETS;\n' : ''
    return '<script>' + preload + js.replace(/<\/script/gi, '<\\/script') + '</script>'
  })
  const srcdoc = JSON.stringify(frame).replace(/</g, '\\u003c')
  return read('preview/index.html')
    .replace('src="/preview/game.html"', '')
    .replace(/(src|href)="\/assets\/avatar.jpg"/g, 'data-avatar="$1"')
    .replace('url("/assets/depot.jpg")', 'var(--cover)')
    .replace('微信小游戏 · 本地预览', '微信小游戏 · 离线试玩')
    .replace(
      '  const options =',
      () =>
        '  window.OFB_PREVIEW_ASSETS = ' +
        JSON.stringify(media) +
        '\n  for (const el of document.querySelectorAll("[data-avatar]")) el[el.dataset.avatar] = OFB_PREVIEW_ASSETS["assets/avatar.jpg"]' +
        '\n  document.documentElement.style.setProperty("--cover", "url(" + OFB_PREVIEW_ASSETS["assets/depot.jpg"] + ")")' +
        '\n  phone.srcdoc = ' +
        srcdoc +
        '\n  const options ='
    )
}

if (require.main === module) {
  checkPackage()
  const target = path.join(root, 'release', '冒险仓库-离线试玩.html')
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, standalone())
  console.log(target)
}
module.exports = { standalone }
