import { describe, expect, it } from 'vitest'
import { sortAccounts } from '../../src/domain/sorting'
import { DEFAULT_MODEL_GROUPS } from '../../src/domain/presets'
import type { Account, Cooldown, ModelGroup } from '../../src/domain/types'

const now = new Date(2026, 4, 1, 12, 0).getTime()
const needGroupId = DEFAULT_MODEL_GROUPS[0].id

function makeAccount(nickname: string, id = nickname): Account {
  return {
    id,
    nickname,
    plan: 'free',
    coat: 'tabby',
    archived: false,
    createdAt: now,
  }
}

function makeCooldown(
  accountId: string,
  modelGroupId: string,
  resetAt: number,
  id = `${accountId}-${modelGroupId}`,
): Cooldown {
  return {
    id,
    accountId,
    modelGroupId,
    hitAt: now - 10,
    resetAt,
    precision: 'countdown',
    state: 'active',
  }
}

function blockedAllGroups(accountId: string, offset: number): Cooldown[] {
  return DEFAULT_MODEL_GROUPS.map((group) =>
    makeCooldown(accountId, group.id, now + offset),
  )
}

describe('sortAccounts', () => {
  it('sorts awake, half-awake and napping accounts with wake time and nickname ties', () => {
    const accounts = [
      makeAccount('Zulu'),
      makeAccount('Mango'),
      makeAccount('biscuit'),
      makeAccount('Almond'),
      makeAccount('Napping later'),
      makeAccount('Napping sooner'),
      makeAccount('Archived', 'archived'),
    ]
    const cooldowns = [
      makeCooldown('Mango', DEFAULT_MODEL_GROUPS[0].id, now + 10),
      makeCooldown('Mango', DEFAULT_MODEL_GROUPS[1].id, now + 10),
      makeCooldown('biscuit', DEFAULT_MODEL_GROUPS[0].id, now + 20),
      makeCooldown('Napping later', DEFAULT_MODEL_GROUPS[0].id, now + 50),
      makeCooldown('Napping sooner', DEFAULT_MODEL_GROUPS[0].id, now + 30),
      ...blockedAllGroups('Napping later', 50).slice(1),
      ...blockedAllGroups('Napping sooner', 30).slice(1),
    ]
    accounts[6].archived = true

    const rows = sortAccounts(accounts, DEFAULT_MODEL_GROUPS, cooldowns, now)
    expect(rows.map((row) => row.account.nickname)).toEqual([
      'Almond',
      'Zulu',
      'Mango',
      'biscuit',
      'Napping sooner',
      'Napping later',
    ])
  })

  it('sorts ready-for-need accounts by ready count, then naps by that group reset time', () => {
    const readyFew = makeAccount('Zulu')
    const readyTwoB = makeAccount('Banana')
    const readyTwoA = makeAccount('Apricot')
    const readyMany = makeAccount('All ready')
    const napLater = makeAccount('Nap later')
    const napSooner = makeAccount('Nap sooner')
    const archived = makeAccount('Archived')
    archived.archived = true
    const accounts = [
      readyFew,
      readyTwoB,
      readyTwoA,
      readyMany,
      napLater,
      napSooner,
      archived,
    ]
    const cooldowns = [
      ...DEFAULT_MODEL_GROUPS.slice(1).map((group) =>
        makeCooldown(readyFew.id, group.id, now + 500),
      ),
      makeCooldown(readyTwoA.id, DEFAULT_MODEL_GROUPS[2].id, now + 500),
      makeCooldown(readyTwoB.id, DEFAULT_MODEL_GROUPS[2].id, now + 500),
      makeCooldown(napLater.id, needGroupId, now + 300),
      makeCooldown(napSooner.id, needGroupId, now + 100),
    ]

    const rows = sortAccounts(accounts, DEFAULT_MODEL_GROUPS, cooldowns, now, {
      needGroupId,
    })
    expect(rows.map((row) => row.account.nickname)).toEqual([
      'All ready',
      'Apricot',
      'Banana',
      'Zulu',
      'Nap sooner',
      'Nap later',
    ])
    expect(rows.slice(0, 4).every((row) => row.readyForNeed === true)).toBe(
      true,
    )
    expect(rows.slice(4).map((row) => row.needResetAt)).toEqual([
      now + 100,
      now + 300,
    ])
  })

  it('ignores a hidden or unknown need group and uses normal ordering', () => {
    const hiddenGroups: ModelGroup[] = DEFAULT_MODEL_GROUPS.map(
      (group, index) => ({
        ...group,
        hidden: index === 0,
      }),
    )
    const napping = makeAccount('Napping')
    const awake = makeAccount('Awake')
    const cooldowns = [makeCooldown(napping.id, hiddenGroups[1].id, now + 100)]

    const hiddenNeedRows = sortAccounts(
      [napping, awake],
      hiddenGroups,
      cooldowns,
      now,
      { needGroupId },
    )
    const unknownNeedRows = sortAccounts(
      [napping, awake],
      hiddenGroups,
      cooldowns,
      now,
      { needGroupId: 'unknown' },
    )
    expect(hiddenNeedRows.map((row) => row.account.nickname)).toEqual([
      'Awake',
      'Napping',
    ])
    expect(hiddenNeedRows.every((row) => row.readyForNeed === undefined)).toBe(
      true,
    )
    expect(unknownNeedRows.map((row) => row.account.nickname)).toEqual([
      'Awake',
      'Napping',
    ])
  })
})
