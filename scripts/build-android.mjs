import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const isWindows = process.platform === 'win32'
const wrapper = join('android', isWindows ? 'gradlew.bat' : 'gradlew')
const apk = join('android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk')
const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT
const java = spawnSync('java', ['-version'], { stdio: 'ignore' })

if (!existsSync(wrapper)) {
  console.error(`Gradle wrapper not found: ${wrapper}`)
  process.exit(1)
}
if (!sdk || !existsSync(sdk)) {
  console.error(
    'Android SDK not found. Set ANDROID_HOME or ANDROID_SDK_ROOT to an installed Android SDK.',
  )
  process.exit(1)
}
if (java.error || java.status !== 0) {
  console.error('Java is unavailable. Install a JDK and set JAVA_HOME before building Android.')
  process.exit(1)
}

const result = spawnSync(
  isWindows ? 'cmd.exe' : wrapper,
  isWindows ? ['/d', '/s', '/c', `${wrapper} assembleDebug`] : ['assembleDebug'],
  { stdio: 'inherit', shell: false },
)

if (result.error) {
  console.error(`Could not run Gradle: ${result.error.message}`)
  process.exit(1)
}
if (result.status !== 0) process.exit(result.status ?? 1)
if (!existsSync(apk)) {
  console.error(`Gradle finished without producing ${apk}`)
  process.exit(1)
}

console.log(`Debug APK: ${apk}`)
