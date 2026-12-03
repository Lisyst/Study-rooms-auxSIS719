import { afterEach, describe, expect, it, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

import { openSQLiteDatabase } from "../../src/config/sqlite-database.js";
import { SQLiteRoomRepository } from "../../src/adapters/out/repositories/sqlite/sqlite-room.repository.js";
import { SQLiteReservationRepository } from "../../src/adapters/out/repositories/sqlite/sqlite-reservation.repository.js";
import { FixedClock } from "../../src/adapters/out/clocks/fixed-clock.js";
import { SequentialIdGenerator } from "../../src/adapters/out/id-generators/sequential-id-generator.js";
import { RegisterRoomService } from "../../src/core/services/register-room.service.js";
import { CreateReservationService } from "../../src/core/services/create-reservation.service.js";
import { validateNoOverlap } from "../../src/core/domain/rules/reservation-rules.js";
import { createReservation } from "../../src/core/domain/entities/reservation.js";
import type { Notifier } from "../../src/core/ports/out/notifier.js";

const directories: string[] = [];
const connections: DatabaseSync[] = [];

function openTestDatabase(path: string): DatabaseSync {
  const db = openSQLiteDatabase(path);
  connections.push(db);
  return db;
}

function createTestPath(): string {
  const directory = mkdtempSync(join(tmpdir(), "study-rooms-"));
  directories.push(directory);
  return join(directory, "reservations.db");
}

afterEach(() => {
  while (connections.length > 0) {
    connections.pop()?.close();
  }

  while (directories.length > 0) {
    rmSync(directories.pop()!, {
      recursive: true,
      force: true,
    });
  }
});

describe("SQLite adapters integration", () => {
  it("persists rooms after reopening the database", async () => {
    const path = createTestPath();

    const db = openTestDatabase(path);
    const rooms = new SQLiteRoomRepository(db);

    const service = new RegisterRoomService(rooms, new SequentialIdGenerator("room"));

    const room = await service.execute({
      name: "Sala de Investigación",
      capacity: 15,
    });

    db.close();
    connections.splice(connections.indexOf(db), 1);

    const reopened = openTestDatabase(path);
    const repository = new SQLiteRoomRepository(reopened);

    expect(await repository.findById(room.id)).toEqual(room);
  });

  it("persists reservations after reopening the database", async () => {
    const path = createTestPath();

    const db = openTestDatabase(path);
    const rooms = new SQLiteRoomRepository(db);
    const reservations = new SQLiteReservationRepository(db);

    const roomService = new RegisterRoomService(rooms, new SequentialIdGenerator("room"));

    const room = await roomService.execute({
      name: "Sala Central",
      capacity: 20,
    });

    const notifier: Notifier = {
      notify: vi.fn(async () => {}),
    };

    const service = new CreateReservationService(
      rooms,
      reservations,
      notifier,
      new FixedClock({
        date: "2027-01-15",
        minuteOfDay: 8 * 60,
      }),
      new SequentialIdGenerator("reservation"),
    );

    const created = await service.execute({
      roomId: room.id,
      requesterName: "Ana Pérez",
      requesterEmail: "ana@example.com",
      date: "2027-01-15",
      startMinute: 9 * 60,
      durationMinutes: 60,
    });

    db.close();
    connections.splice(connections.indexOf(db), 1);

    const reopened = openTestDatabase(path);
    const repository = new SQLiteReservationRepository(reopened);

    const stored = await repository.findById(created.id);

    expect(stored).toEqual(created);
  });

  it("rejects duplicated room names", async () => {
    const db = openTestDatabase(createTestPath());
    const rooms = new SQLiteRoomRepository(db);

    const service = new RegisterRoomService(rooms, new SequentialIdGenerator("room"));

    await service.execute({
      name: "Sala Norte",
      capacity: 10,
    });

    await expect(
      service.execute({
        name: "SALA NORTE",
        capacity: 12,
      }),
    ).rejects.toThrow("Ya existe una sala");
  });

  it("rejects overlapping reservations transactionally", async () => {
    const db = openTestDatabase(createTestPath());
    const rooms = new SQLiteRoomRepository(db);
    const reservations = new SQLiteReservationRepository(db);

    const room = await new RegisterRoomService(rooms, new SequentialIdGenerator("room")).execute({
      name: "Sala Sur",
      capacity: 8,
    });

    const base = {
      roomId: room.id,
      requesterName: "Pedro López",
      requesterEmail: "pedro@example.com",
      date: "2027-01-15",
      startMinute: 9 * 60,
      durationMinutes: 60,
    };

    const first = createReservation({
      ...base,
      id: "reservation-1",
    });

    const second = createReservation({
      ...base,
      id: "reservation-2",
      startMinute: 9 * 60 + 30,
    });

    await reservations.createWithValidation(first, (existing) =>
      validateNoOverlap(first, existing),
    );

    await expect(
      reservations.createWithValidation(second, (existing) => validateNoOverlap(second, existing)),
    ).rejects.toThrow("La sala ya tiene una reserva activa en ese horario.");

    const schedule = await reservations.findActiveByRoomAndDate(room.id, "2027-01-15");

    expect(schedule).toHaveLength(1);
  });
});
