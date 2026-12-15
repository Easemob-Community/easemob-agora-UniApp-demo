import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const checkMode = process.argv.includes('--check')
const nativeUtssdk = path.join(root, 'packages/agora-rtc-native/utssdk')

// 原生层由 packages/agora-rtc-native 同步到两个插件包。
const pluginPackages = ['em-agora-rtc-uts', 'em-agora-rtc-uts-x']

// 插件包内不属于原生层、需要保留的平台专属文件。
const preservedNativeExtras = {
  'em-agora-rtc-uts': ['app-android/index.vue', 'app-ios/index.vue'],
  'em-agora-rtc-uts-x': []
}

// 每个 demo 只引入自己需要的插件。
const examplePackages = [
  { example: 'uni-app-demo', packages: ['em-agora-rtc-uts', 'em-callkit-app'] },
  { example: 'uni-app-x-demo', packages: ['em-agora-rtc-uts-x', 'em-callkit-app-x'] }
]

const problems = []

function normalize(relativePath) {
  return relativePath.split(path.sep).join('/')
}

function toUtsModulePackage(packageId) {
  const camelId = packageId.replace(/-([a-z0-9])/g, (_, ch) => ch.toUpperCase())
  return `uts.sdk.modules.${camelId}`
}

async function readExpectedNativeFile(packageId, relativePath) {
  const raw = await readFile(path.join(nativeUtssdk, relativePath))
  if (relativePath !== 'app-android/AndroidManifest.xml') return raw
  const text = raw.toString('utf8').replace(
    /package="uts\.sdk\.modules\.[^"]+"/,
    `package="${toUtsModulePackage(packageId)}"`
  )
  return Buffer.from(text, 'utf8')
}

async function walk(directory, base = directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    if (entry.name === '.DS_Store') continue
    const absolutePath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...await walk(absolutePath, base))
    } else {
      files.push(normalize(path.relative(base, absolutePath)))
    }
  }
  return files
}

async function compareFile(source, target, label) {
  const expected = await readFile(source)
  const actual = await readFile(target).catch(() => null)
  if (!actual) {
    problems.push(`${label}：文件缺失`)
  } else if (!expected.equals(actual)) {
    problems.push(`${label}：内容与来源不一致`)
  }
}

async function compareTree(source, target, label) {
  const sourceFiles = await walk(source)
  const targetFiles = await walk(target).catch(() => null)
  if (!targetFiles) {
    problems.push(`${label}：目录不存在`)
    return
  }
  const targetSet = new Set(targetFiles)
  for (const relativePath of sourceFiles) {
    await compareFile(path.join(source, relativePath), path.join(target, relativePath), `${label}/${relativePath}`)
    targetSet.delete(relativePath)
  }
  for (const relativePath of targetSet) {
    problems.push(`${label}/${relativePath}：存在多余文件`)
  }
}

async function checkUtssdk(packageId) {
  const target = path.join(root, 'packages', packageId, 'utssdk')
  const nativeFiles = await walk(nativeUtssdk)
  for (const relativePath of nativeFiles) {
    const expected = await readExpectedNativeFile(packageId, relativePath)
    const actual = await readFile(path.join(target, relativePath)).catch(() => null)
    const label = `packages/${packageId}/utssdk/${relativePath}`
    if (!actual) {
      problems.push(`${label}：文件缺失`)
    } else if (!expected.equals(actual)) {
      problems.push(`${label}：内容与来源不一致`)
    }
  }
  const preserved = new Set(preservedNativeExtras[packageId] ?? [])
  const targetFiles = await walk(target).catch(() => [])
  for (const relativePath of targetFiles) {
    if (!nativeFiles.includes(relativePath) && !preserved.has(relativePath)) {
      problems.push(`packages/${packageId}/utssdk/${relativePath}：存在未托管的文件`)
    }
  }
}

async function syncUtssdk(packageId) {
  const target = path.join(root, 'packages', packageId, 'utssdk')
  await mkdir(target, { recursive: true })
  const nativeFiles = await walk(nativeUtssdk)
  for (const relativePath of nativeFiles) {
    const destination = path.join(target, relativePath)
    await mkdir(path.dirname(destination), { recursive: true })
    const expected = await readExpectedNativeFile(packageId, relativePath)
    await writeFile(destination, expected)
  }
  const preserved = new Set(preservedNativeExtras[packageId] ?? [])
  const targetFiles = await walk(target).catch(() => [])
  for (const relativePath of targetFiles) {
    if (!nativeFiles.includes(relativePath) && !preserved.has(relativePath)) {
      await rm(path.join(target, relativePath), { force: true })
    }
  }
}

async function checkExamplePackage(example, packageId) {
  await compareTree(
    path.join(root, 'packages', packageId),
    path.join(root, 'examples', example, 'uni_modules', packageId),
    `examples/${example}/uni_modules/${packageId}`
  )
}

async function syncExamplePackage(example, packageId) {
  const source = path.join(root, 'packages', packageId)
  const target = path.join(root, 'examples', example, 'uni_modules', packageId)
  await rm(target, { recursive: true, force: true })
  await mkdir(path.dirname(target), { recursive: true })
  await cp(source, target, {
    recursive: true,
    filter(sourcePath) {
      return path.basename(sourcePath) !== '.DS_Store'
    }
  })
}

for (const packageId of pluginPackages) {
  if (checkMode) {
    await checkUtssdk(packageId)
  } else {
    await syncUtssdk(packageId)
  }
}

for (const { example, packages } of examplePackages) {
  for (const packageId of packages) {
    if (checkMode) {
      await checkExamplePackage(example, packageId)
    } else {
      await syncExamplePackage(example, packageId)
    }
  }
}

if (checkMode) {
  if (problems.length > 0) {
    console.error('同步校验失败：')
    for (const problem of problems) console.error(`- ${problem}`)
    process.exit(1)
  }
  console.log('同步校验通过')
} else {
  console.log('插件同步完成')
  for (const { example, packages } of examplePackages) {
    console.log(`- examples/${example}/uni_modules：${packages.join(', ')}`)
  }
}
