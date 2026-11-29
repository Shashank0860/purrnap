import { Capacitor } from '@capacitor/core'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

export async function exportBackupFile(content: string): Promise<void> {
  const filename = 'purrnap-backup.json'
  if (!Capacitor.isNativePlatform()) {
    const url = URL.createObjectURL(
      new Blob([content], { type: 'application/json;charset=utf-8' }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000)
    return
  }

  const file = await Filesystem.writeFile({
    path: filename,
    data: content,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  })
  await Share.share({
    title: 'Purrnap local backup',
    files: [file.uri],
    dialogTitle: 'Save or share this backup',
  })
}
