import { Browser } from '@capacitor/browser'
import { Capacitor } from '@capacitor/core'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import type { Cooldown } from '../../domain/types'
import { googleCalendarUrl, makeIcs } from './calendarExport'

export async function exportCooldownCalendarFile(
  cooldown: Cooldown,
  accountName: string,
  groupName: string,
): Promise<void> {
  const title = `${accountName} woke up — ${groupName}`
  const description = `${groupName} is ready on ${accountName}. Purrnap reminder.`
  const filename = `purrnap-${cooldown.id}.ics`
  const content = makeIcs(cooldown, title, description)

  if (!Capacitor.isNativePlatform()) {
    const url = URL.createObjectURL(
      new Blob([content], { type: 'text/calendar;charset=utf-8' }),
    )
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    anchor.click()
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
    title,
    files: [file.uri],
    dialogTitle: 'Add this reset reminder',
  })
}

export async function openGoogleCalendar(
  cooldown: Cooldown,
  accountName: string,
  groupName: string,
): Promise<void> {
  const title = `${accountName} woke up — ${groupName}`
  const description = `${groupName} is ready on ${accountName}. Purrnap reminder.`
  const url = googleCalendarUrl(cooldown, title, description)
  if (Capacitor.isNativePlatform()) {
    await Browser.open({ url })
  } else {
    window.open(url, '_blank', 'noopener,noreferrer')
  }
}
