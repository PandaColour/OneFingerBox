const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const { createHash } = require('node:crypto')
const { root, runtimeFiles, checkPackage } = require('./check-package')
const { GAME_NAME } = require('../js/branding')

const action = process.argv[2] || 'doctor'
const cli = process.env.WECHAT_DEVTOOLS_CLI || (process.platform === 'darwin' ? '/Applications/wechatwebdevtools.app/Contents/MacOS/cli' : '')
const version = require('../package.json').version
const release = path.join(root, 'release')

function run(args) {
  if (!cli || !fs.existsSync(cli)) throw Error('未找到微信开发者工具。安装后设置 WECHAT_DEVTOOLS_CLI 为 cli/cli.bat 的绝对路径。')
  const result = spawnSync(cli, args, { stdio: 'inherit', shell: process.platform === 'win32' })
  if (result.error) throw result.error
  process.exitCode = result.status || 0
}

try {
  const report = checkPackage()
  if (action === 'doctor') {
    console.log(JSON.stringify({ ...report, cli, installed: fs.existsSync(cli || '/nonexistent') }, null, 2))
    if (fs.existsSync(cli || '/nonexistent')) run(['islogin'])
  } else if (action === 'export') {
    fs.mkdirSync(release, { recursive: true })
    const stage = fs.mkdtempSync(path.join(release, GAME_NAME + '-'))
    const manifest = []
    for (const file of runtimeFiles()) {
      const target = path.join(stage, file)
      fs.mkdirSync(path.dirname(target), { recursive: true })
      fs.copyFileSync(path.join(root, file), target)
      const data = fs.readFileSync(target)
      manifest.push({ file, bytes: data.length, sha256: createHash('sha256').update(data).digest('hex') })
    }
    fs.copyFileSync(path.join(root, 'README.md'), path.join(stage, 'README.md'))
    const archive = stage + '-v' + version + '.zip'
    const zipped = spawnSync('zip', ['-q', '-r', archive, '.'], { cwd: stage, stdio: 'inherit' })
    if (zipped.status !== 0) throw Error('zip 打包失败')
    fs.writeFileSync(archive + '.manifest.json', JSON.stringify({ version, ...report, archive, files: manifest }, null, 2))
    console.log(JSON.stringify({ archive, projectDirectory: stage, ...report }, null, 2))
  } else if (action === 'open') {
    run(['open', '--project', root])
  } else if (action === 'login') {
    fs.mkdirSync(release, { recursive: true })
    run(['login', '--qr-format', 'image', '--qr-output', path.join(release, 'login-qr.png')])
  } else if (action === 'preview') {
    fs.mkdirSync(release, { recursive: true })
    run(['preview', '--project', root, '--qr-format', 'image', '--qr-output', path.join(release, 'preview-qr.png'), '--info-output', path.join(release, 'preview-info.json')])
  } else if (action === 'upload') {
    const requestedVersion = process.argv[3] || version
    if (!/^\d+\.\d+\.\d+$/.test(requestedVersion)) throw Error('版本号须为 x.y.z')
    fs.mkdirSync(release, { recursive: true })
    run(['upload', '--project', root, '--version', requestedVersion, '--desc', GAME_NAME + '：推箱击退怪物、四主题闯关与无尽挑战', '--info-output', path.join(release, 'upload-info.json')])
  } else throw Error('用法：npm run wechat -- doctor|open|login|preview|upload [版本号]|export')
} catch (error) { console.error(error.message); process.exitCode = 1 }
