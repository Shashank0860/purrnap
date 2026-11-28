import type { Clock } from '../../domain/clock'

export class FakeClock implements Clock {
  private currentTime: number

  constructor(startingTimestamp: number) {
    this.currentTime = startingTimestamp
  }

  now(): number {
    return this.currentTime
  }

  set(ms: number): void {
    this.currentTime = ms
  }

  advance(ms: number): void {
    this.currentTime += ms
  }
}
