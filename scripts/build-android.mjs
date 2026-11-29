import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

const isWindows = process.platform === 'win32'
const androidDirectory = resolve('android')
const wrapperName = isWindows ? 'gradlew.bat' : './gradlew'
const wrapperPath = join(androidDirectory, isWindows ? 'gradlew.bat' : 'gradlew')
const variant = process.argv[2] ?? 'debug'

if (!['debug', 'release'].includes(variant)) {
  console.error('Build variant must be "debug" or "release".')
  process.exit(1)
}

const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT
const java = spawnSync('java', ['-version'], { stdio: 'ignore' })

if (!existsSync(wrapperPath)) {
  console.error(`Gradle wrapper not found: ${wrapperPath}`)
  process.exit(1)
}
if (!sdk || !existsSync(sdk)) {
  console.error(
    'Android SDK not found. Set ANDROID_HOME or ANDROID_SDK_ROOT to an installed Android SDK.',
  )
  process.exit(1)
}
if (java.error || java.status !== 0) {
  console.error(
    'Java is unavailable. Install JDK 21 and set JAVA_HOME before building Android.',
  )
  process.exit(1)
}

if (variant === 'release') {
  const signingKeys = [
    'PURRNAP_KEYSTORE_PATH',
    'PURRNAP_KEYSTORE_PASSWORD',
    'PURRNAP_KEY_ALIAS',
    'PURRNAP_KEY_PASSWORD',
  ]
  const missing = signingKeys.filter((key) => !process.env[key]?.trim())
  if (missing.length) {
    console.error(
      `Release signing is not configured. Set these environment variables: ${missing.join(', ')}.`,
    )
    process.exit(1)
  }
  if (!existsSync(process.env.PURRNAP_KEYSTORE_PATH)) {
    console.error('PURRNAP_KEYSTORE_PATH does not point to a keystore file.')
    process.exit(1)
  }
}

const task = variant === 'release' ? 'assembleRelease' : 'assembleDebug'
const result = spawnSync(
  isWindows ? 'cmd.exe' : wrapperPath,
  isWindows ? ['/d', '/s', '/c', `${wrapperName} ${task}`] : [task],
  { cwd: androidDirectory, stdio: 'inherit', shell: false },
)

if (result.error) {
  console.error(`Could not run Gradle: ${result.error.message}`)
  process.exit(1)
}
if (result.status !== 0) process.exit(result.status ?? 1)

const apkPath = join(
  androidDirectory,
  'app',
  'build',
  'outputs',
  'apk',
  variant,
  `app-${variant}.apk`,
)
if (!existsSync(apkPath)) {
  console.error(`Gradle finished without producing ${apkPath}`)
  process.exit(1)
}

console.log(`${variant === 'release' ? 'Release' : 'Debug'} APK: ${apkPath}`)
