import type {
  Clock,
  CurrentTime,
} from "../../../core/ports/out/clock.js";

export class FixedClock implements Clock {
  private currentTime: CurrentTime;

  constructor(initialTime: CurrentTime) {
    this.currentTime = { ...initialTime };
  }

  now(): CurrentTime {
    return { ...this.currentTime };
  }

  setTime(newTime: CurrentTime): void {
    this.currentTime = { ...newTime };
  }
}