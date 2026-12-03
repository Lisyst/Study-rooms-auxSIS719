import type { DatabaseSync } from "node:sqlite";

import { createRoom } from "../core/domain/entities/room.js";
import { RegisterRoomService } from "../core/services/register-room.service.js";
import { CreateReservationService } from "../core/services/create-reservation.service.js";
import { CancelReservationService } from "../core/services/cancel-reservation.service.js";
import { GetRoomScheduleService } from "../core/services/get-room-schedule.service.js";

import type { RoomRepository } from "../core/ports/out/room.repository.js";
import type { ReservationRepository } from "../core/ports/out/reservation.repository.js";
import type { Notifier } from "../core/ports/out/notifier.js";
import type { Clock } from "../core/ports/out/clock.js";

import { InMemoryRoomRepository } from "../adapters/out/repositories/memory/in-memory-room.repository.js";
import { InMemoryReservationRepository } from "../adapters/out/repositories/memory/in-memory-reservation.repository.js";
import { SQLiteRoomRepository } from "../adapters/out/repositories/sqlite/sqlite-room.repository.js";
import { SQLiteReservationRepository } from "../adapters/out/repositories/sqlite/sqlite-reservation.repository.js";

import { ConsoleNotifier } from "../adapters/out/notifiers/console-notifier.js";
import { FileNotifier } from "../adapters/out/notifiers/file-notifier.js";
import { FixedClock } from "../adapters/out/clocks/fixed-clock.js";
import { SystemClock } from "../adapters/out/clocks/system-clock.js";
import { UuidGenerator } from "../adapters/out/id-generators/uuid-generator.js";

import { StudyRoomsCLI } from "../adapters/in/cli/study-rooms-cli.js";
import { TerminalIO, type CliIO } from "../adapters/in/cli/terminal-io.js";

import { openSQLiteDatabase } from "./sqlite-database.js";
import type { AppConfig } from "./app-config.js";

export interface Application {
  cli: StudyRoomsCLI;
  rooms: RoomRepository;
  close(): void;
}

const SAMPLE_ROOMS = [
  { id: "sample-room-1", name: "Sala de Sistemas", capacity: 12 },
  { id: "sample-room-2", name: "Sala de Investigación", capacity: 8 },
  { id: "sample-room-3", name: "Sala de Lectura", capacity: 20 },
] as const;

async function seedRooms(rooms: RoomRepository): Promise<void> {
  for (const sample of SAMPLE_ROOMS) {
    const existing = await rooms.findByName(sample.name);

    if (existing) {
      continue;
    }

    const roomWithId = await rooms.findById(sample.id);

    if (roomWithId) {
      throw new Error(`El identificador ${sample.id} ya pertenece a otra sala.`);
    }

    await rooms.save(createRoom(sample.id, sample.name, sample.capacity));
  }
}

export async function createApplication(config: AppConfig, io?: CliIO): Promise<Application> {
  let database: DatabaseSync | undefined;

  try {
    let rooms: RoomRepository;
    let reservations: ReservationRepository;

    // Selección del almacenamiento
    if (config.repositoryType === "sqlite") {
      database = openSQLiteDatabase(config.databasePath);

      rooms = new SQLiteRoomRepository(database);
      reservations = new SQLiteReservationRepository(database);
    } else {
      rooms = new InMemoryRoomRepository();
      reservations = new InMemoryReservationRepository();
    }

    // Selección del notificador
    const notifier: Notifier =
      config.notifierType === "file"
        ? new FileNotifier(config.notificationFile)
        : new ConsoleNotifier();

    // Selección del reloj
    let clock: Clock;

    if (config.clockType === "fixed") {
      const [hours, minutes] = config.fixedTime.split(":").map(Number);

      clock = new FixedClock({
        date: config.fixedDate,
        minuteOfDay: hours * 60 + minutes,
      });
    } else {
      clock = new SystemClock(config.timeZone);
    }

    // Generador de identificadores
    const ids = new UuidGenerator();

    // Servicios de aplicación
    const registerRoom = new RegisterRoomService(rooms, ids);

    const createReservation = new CreateReservationService(
      rooms,
      reservations,
      notifier,
      clock,
      ids,
    );

    const cancelReservation = new CancelReservationService(reservations, notifier);

    const getRoomSchedule = new GetRoomScheduleService(rooms, reservations);

    // Datos iniciales
    await seedRooms(rooms);

    // Adaptador de entrada
    const cli = new StudyRoomsCLI(
      {
        registerRoom,
        createReservation,
        cancelReservation,
        getRoomSchedule,
      },
      io ?? new TerminalIO(),
    );

    return {
      cli,
      rooms,
      close() {
        database?.close();
      },
    };
  } catch (error) {
    database?.close();
    throw error;
  }
}
