import { describe, expect, it, vi } from "vitest";
import { InMemoryRoomRepository } from "../../src/adapters/out/repositories/memory/in-memory-room.repository.js";
import { InMemoryReservationRepository } from "../../src/adapters/out/repositories/memory/in-memory-reservation.repository.js";
import { FixedClock } from "../../src/adapters/out/clocks/fixed-clock.js";
import { SequentialIdGenerator } from "../../src/adapters/out/id-generators/sequential-id-generator.js";
import { RegisterRoomService } from "../../src/core/services/register-room.service.js";
import { CreateReservationService } from "../../src/core/services/create-reservation.service.js";
import { CancelReservationService } from "../../src/core/services/cancel-reservation.service.js";
import { GetRoomScheduleService } from "../../src/core/services/get-room-schedule.service.js";
import type { Notifier } from "../../src/core/ports/out/notifier.js";

function setup() {
  const rooms = new InMemoryRoomRepository();
  const reservations = new InMemoryReservationRepository();

  const clock = new FixedClock({
    date: "2027-01-15",
    minuteOfDay: 8 * 60,
  });

  const ids = new SequentialIdGenerator();

  const notifier: Notifier = {
    notify: vi.fn(async () => {}),
  };

  const registerRoom = new RegisterRoomService(rooms, ids);

  const createReservation = new CreateReservationService(
    rooms,
    reservations,
    notifier,
    clock,
    ids,
  );

  const cancelReservation = new CancelReservationService(
    reservations,
    notifier,
  );

  const getSchedule = new GetRoomScheduleService(
    rooms,
    reservations,
  );

  return {
    rooms,
    reservations,
    clock,
    notifier,
    registerRoom,
    createReservation,
    cancelReservation,
    getSchedule,
  };
}

describe("In-memory adapters integration", () => {
  it("registers and retrieves a room", async () => {
    const app = setup();

    const room = await app.registerRoom.execute({
      name: "Sala de Sistemas",
      capacity: 12,
    });

    const stored = await app.rooms.findById(room.id);

    expect(stored).toEqual(room);
  });

  it("rejects duplicated room names", async () => {
    const app = setup();

    await app.registerRoom.execute({
      name: "Sala de Sistemas",
      capacity: 12,
    });

    await expect(
      app.registerRoom.execute({
        name: "SALA DE SISTEMAS",
        capacity: 8,
      }),
    ).rejects.toThrow("Ya existe una sala");
  });

  it("creates a reservation and retrieves its schedule", async () => {
    const app = setup();

    const room = await app.registerRoom.execute({
      name: "Sala Norte",
      capacity: 10,
    });

    const reservation = await app.createReservation.execute({
      roomId: room.id,
      requesterName: "Ana Pérez",
      requesterEmail: "ana@example.com",
      date: "2027-01-15",
      startMinute: 9 * 60,
      durationMinutes: 60,
    });

    const schedule = await app.getSchedule.execute({
      roomId: room.id,
      date: "2027-01-15",
    });

    expect(schedule).toHaveLength(1);
    expect(schedule[0].id).toBe(reservation.id);
    expect(app.notifier.notify).toHaveBeenCalledOnce();
  });

  it("rejects a reservation using a fixed clock", async () => {
    const app = setup();

    const room = await app.registerRoom.execute({
      name: "Sala Sur",
      capacity: 8,
    });

    app.clock.setTime({
      date: "2027-01-15",
      minuteOfDay: 11 * 60,
    });

    await expect(
      app.createReservation.execute({
        roomId: room.id,
        requesterName: "Pedro López",
        requesterEmail: "pedro@example.com",
        date: "2027-01-15",
        startMinute: 9 * 60,
        durationMinutes: 60,
      }),
    ).rejects.toThrow(
      "No se puede reservar una sala en el pasado.",
    );
  });

  it("removes cancelled reservations from the active schedule", async () => {
    const app = setup();

    const room = await app.registerRoom.execute({
      name: "Sala Central",
      capacity: 15,
    });

    const reservation = await app.createReservation.execute({
      roomId: room.id,
      requesterName: "María Flores",
      requesterEmail: "maria@example.com",
      date: "2027-01-15",
      startMinute: 10 * 60,
      durationMinutes: 90,
    });

    await app.cancelReservation.execute({
      reservationId: reservation.id,
    });

    const schedule = await app.getSchedule.execute({
      roomId: room.id,
      date: "2027-01-15",
    });

    expect(schedule).toHaveLength(0);
    expect(app.notifier.notify).toHaveBeenCalledTimes(2);
  });
});