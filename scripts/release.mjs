import { execFileSync } from 'node:child_process'
import { cp, mkdir, readFile, readdir, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const packagesDir = path.join(root, 'packages')
const outputDir = path.join(root, 'release')

// 上架顺序：先发布 em-agora-rtc-uts，再发布依赖它的 em-callkit-app。
const packageIds = ['em-agora-rtc-uts', 'em-agora-rtc-uts-x', 'em-callkit-app']

// 两个 RTC 插件的产物形态必须保持区分，避免再次出现两套 x 包定义。
const expectedLayout = {
  'em-agora-rtc-uts': {
    include: ['index.js', 'session.js', 'utssdk/app-android/index.vue', 'utssdk/app-ios/index.vue'],
    exclude: ['components/agora-video-view/agora-video-view.uvue']
  },
  'em-agora-rtc-uts-x': {
    include: ['components/agora-video-view/agora-video-view.uvue', 'utssdk/app-android/index.uts'],
    exclude: ['index.js', 'session.js', 'utssdk/app-android/index.vue', 'utssdk/app-ios/index.vue']
  }
}

const problems = []

function normalize(relativePath) {
  return relativePath.split(path.sep).join('/')
}

async function walkFiles(directory, base = directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const absolutePath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...await walkFiles(absolutePath, base))
    } else {
      files.push(normalize(path.relative(base, absolutePath)))
    }
  }
  return files
}

async function findEmptyDirectories(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const empty = []
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const absolutePath = path.join(directory, entry.name)
    const childFiles = await walkFiles(absolutePath)
    if (childFiles.length === 0) {
      empty.push(absolutePath)
    } else {
      empty.push(...await findEmptyDirectories(absolutePath))
    }
  }
  return empty
}

async function pruneEmptyDirectories(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  let kept = 0
  for (const entry of entries) {
    const absolutePath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      const childKept = await pruneEmptyDirectories(absolutePath)
      if (childKept === 0) {
        await rm(absolutePath, { recursive: true })
      } else {
        kept += 1
      }
    } else {
      kept += 1
    }
  }
  return kept
}

async function assertLayout(packageId, targetDir) {
  const layout = expectedLayout[packageId]
  if (!layout) return
  const files = await walkFiles(targetDir)
  for (const required of layout.include) {
    if (!files.includes(required)) {
      problems.push(`${packageId}：缺少必需文件 ${required}`)
    }
  }
  for (const forbidden of layout.exclude) {
    if (files.includes(forbidden)) {
      problems.push(`${packageId}：不应包含 ${forbidden}`)
    }
  }
}

async function buildPackage(packageId) {
  const sourceDir = path.join(packagesDir, packageId)
  const targetDir = path.join(outputDir, packageId)

  const pkg = JSON.parse(await readFile(path.join(sourceDir, 'package.json'), 'utf8'))
  const id = pkg.id ?? pkg.name
  if (id !== packageId) {
    problems.push(`${packageId}：package.json 的 id/name 为 ${id}，与目录名不一致`)
  }
  if (!pkg.version) {
    problems.push(`${packageId}：package.json 缺少 version`)
  }

  const changelog = await readFile(path.join(sourceDir, 'changelog.md'), 'utf8').catch(() => null)
  if (changelog && !changelog.includes(`## ${pkg.version}`)) {
    problems.push(`${packageId}：changelog.md 缺少 ## ${pkg.version}`)
  }

  for (const dependency of pkg.uni_modules?.dependencies ?? []) {
    if (!packageIds.includes(dependency)) {
      problems.push(`${packageId}：依赖 ${dependency} 不在发布列表中`)
    }
  }

  await cp(sourceDir, targetDir, {
    recursive: true,
    filter(sourcePath) {
      return path.basename(sourcePath) !== '.DS_Store'
    }
  })
  await pruneEmptyDirectories(targetDir)

  const files = await walkFiles(targetDir)
  if (files.length === 0) {
    problems.push(`${packageId}：产物为空`)
  }
  if (files.some((file) => path.basename(file) === '.DS_Store')) {
    problems.push(`${packageId}：产物包含 .DS_Store`)
  }
  const emptyDirectories = await findEmptyDirectories(targetDir)
  if (emptyDirectories.length > 0) {
    problems.push(`${packageId}：产物包含空目录 ${emptyDirectories.map((dir) => normalize(path.relative(targetDir, dir))).join(', ')}`)
  }

  await assertLayout(packageId, targetDir)

  execFileSync('zip', ['-qry', `${packageId}.zip`, packageId], {
    cwd: outputDir,
    stdio: 'inherit'
  })
}

// 发布前强制同步，确保产物与 packages/agora-rtc-native 一致。
execFileSync(process.execPath, [path.join(root, 'scripts/sync.mjs')], { stdio: 'inherit' })

await rm(outputDir, { recursive: true, force: true })
await mkdir(outputDir, { recursive: true })

for (const packageId of packageIds) {
  await buildPackage(packageId)
}

if (problems.length > 0) {
  console.error('发布校验失败：')
  for (const problem of problems) console.error(`- ${problem}`)
  process.exit(1)
}

console.log(`发布完成：${outputDir}`)
for (const packageId of packageIds) {
  console.log(`- ${packageId}/`)
  console.log(`- ${packageId}.zip`)
}
