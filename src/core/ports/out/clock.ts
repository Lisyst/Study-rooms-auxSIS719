export interface CurrentTime {
  date: string;
  minuteOfDay: number;
}

export interface Clock {
  now(): CurrentTime;
}
