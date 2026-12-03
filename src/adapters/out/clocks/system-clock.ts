import type { Clock, CurrentTime } from "../../../core/ports/out/clock.js";

export class SystemClock implements Clock {
  constructor(private readonly timeZone = "America/La_Paz") {}

  now(): CurrentTime {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: this.timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date());

    const get = (type: string): string => parts.find((part) => part.type === type)?.value ?? "";

    const date = `${get("year")}-${get("month")}-${get("day")}`;

    const minuteOfDay = Number(get("hour")) * 60 + Number(get("minute"));

    return { date, minuteOfDay };
  }
}
