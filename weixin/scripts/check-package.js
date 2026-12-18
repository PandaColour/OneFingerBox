const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const root = path.resolve(__dirname, '..')

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(dir, entry.name)
    return entry.isDirectory() ? walk(file) : [file]
  })
}

function runtimeFiles() {
  return ['game.js', 'game.json', 'project.config.json', ...walk(path.join(root, 'js')).map(p => path.relative(root, p)), ...walk(path.join(root, 'assets')).map(p => path.relative(root, p))]
}

function checkPackage() {
  const project = JSON.parse(fs.readFileSync(path.join(root, 'project.config.json')))
  if (project.compileType !== 'game' || !/^wx[0-9a-f]{16}$/.test(project.appid)) throw Error('小游戏 AppID 或 compileType 无效')
  JSON.parse(fs.readFileSync(path.join(root, 'game.json')))
  for (const folder of ['tests', 'scripts', 'preview', 'release', 'node_modules', '.vscode']) {
    if (!project.packOptions.ignore.some(x => x.type === 'folder' && x.value === folder)) throw Error('上传包未排除 ' + folder)
  }
  let bytes = 0
  const files = runtimeFiles()
  for (const file of files) {
    const data = fs.readFileSync(path.join(root, file)); bytes += data.length
    if (file.endsWith('.js')) {
      const source = data.toString()
      new vm.Script('(function(require,module,exports){\n' + source + '\n})', { filename: file })
      for (const match of source.matchAll(/require\(['"]([^'"]+)['"]\)/g)) {
        if (!match[1].startsWith('.')) throw Error('微信运行时包含 Node/外部依赖: ' + match[1])
        const target = path.resolve(root, path.dirname(file), match[1] + '.js')
        if (!fs.existsSync(target)) throw Error('缺少模块 ' + target)
      }
    }
  }
  const { IMAGE_FILES, AUDIO_FILES } = require('../js/config')
  for (const file of [...Object.values(IMAGE_FILES),...Object.values(AUDIO_FILES)]) {
    if (!files.includes(file)) throw Error('缺少资源 ' + file)
  }
  // Deliberately conservative budget; the DevTools uploaded size is authoritative.
  if (bytes > 4 * 1024 * 1024) throw Error('主包超过本项目 4 MiB 预算')
  const report = { appid: project.appid, files: files.length, bytes, mib: +(bytes / 1024 / 1024).toFixed(3) }
  return report
}

if (require.main === module) console.log(JSON.stringify(checkPackage(), null, 2))
module.exports = { root, runtimeFiles, checkPackage }
