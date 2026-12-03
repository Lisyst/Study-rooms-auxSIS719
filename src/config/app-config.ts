export type RepositoryType = "memory" | "sqlite";
export type NotifierType = "console" | "file";
export type ClockType = "system" | "fixed";

export interface AppConfig {
  repositoryType: RepositoryType;
  notifierType: NotifierType;
  clockType: ClockType;
  databasePath: string;
  notificationFile: string;
  timeZone: string;
  fixedDate: string;
  fixedTime: string;
}

function readOption<T extends string>(
  value: string | undefined,
  allowed: readonly T[],
  fallback: T,
  name: string,
): T {
  const selected = value ?? fallback;

  if (!allowed.some((option) => option === selected)) {
    throw new Error(
      `${name} inválido: "${selected}". ` + `Valores permitidos: ${allowed.join(", ")}.`,
    );
  }

  return selected as T;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const repositoryType = readOption(
    env.REPOSITORY_TYPE,
    ["memory", "sqlite"] as const,
    "sqlite",
    "REPOSITORY_TYPE",
  );

  const notifierType = readOption(
    env.NOTIFIER_TYPE,
    ["console", "file"] as const,
    "console",
    "NOTIFIER_TYPE",
  );

  const clockType = readOption(
    env.CLOCK_TYPE,
    ["system", "fixed"] as const,
    "system",
    "CLOCK_TYPE",
  );

  const fixedDate = env.FIXED_DATE ?? "2027-01-15";
  const fixedTime = env.FIXED_TIME ?? "08:00";
  const timeZone = env.TIME_ZONE ?? "America/La_Paz";

  if (!/^\d{4}-\d{2}-\d{2}$/.test(fixedDate)) {
    throw new Error("FIXED_DATE debe tener el formato YYYY-MM-DD.");
  }

  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(fixedTime)) {
    throw new Error("FIXED_TIME debe tener el formato HH:MM.");
  }

  try {
    new Intl.DateTimeFormat("en-US", {
      timeZone,
    });
  } catch {
    throw new Error(`TIME_ZONE inválida: ${timeZone}.`);
  }

  return {
    repositoryType,
    notifierType,
    clockType,
    databasePath: env.DATABASE_PATH ?? "data/study-rooms.db",
    notificationFile: env.NOTIFICATION_FILE ?? "data/notifications.log",
    timeZone,
    fixedDate,
    fixedTime,
  };
}
