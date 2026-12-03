import { describe, expect, it, vi } from "vitest";
import { createRoom } from "../../src/core/domain/entities/room.js";
import { createReservation, type Reservation } from "../../src/core/domain/entities/reservation.js";
import { RegisterRoomService } from "../../src/core/services/register-room.service.js";
import { CreateReservationService } from "../../src/core/services/create-reservation.service.js";
import { CancelReservationService } from "../../src/core/services/cancel-reservation.service.js";
import { GetRoomScheduleService } from "../../src/core/services/get-room-schedule.service.js";
import type { RoomRepository } from "../../src/core/ports/out/room.repository.js";
import type { ReservationRepository } from "../../src/core/ports/out/reservation.repository.js";
import type { Notifier } from "../../src/core/ports/out/notifier.js";
import type { Clock } from "../../src/core/ports/out/clock.js";
import type { IdGenerator } from "../../src/core/ports/out/id-generator.js";

const room = createRoom("room-1", "Sala Norte", 10);

function setup() {
  const storedReservations: Reservation[] = [];

  const rooms: RoomRepository = {
    save: vi.fn(async () => {}),
    findById: vi.fn(async (id) => (id === room.id ? room : null)),
    findByName: vi.fn(async (name) =>
      name.toLowerCase() === room.name.toLowerCase() ? room : null,
    ),
    findAll: vi.fn(async () => [room]),
  };

  const reservations: ReservationRepository = {
    save: vi.fn(async (reservation) => {
      const index = storedReservations.findIndex((stored) => stored.id === reservation.id);

      if (index >= 0) {
        storedReservations[index] = reservation;
      } else {
        storedReservations.push(reservation);
      }
    }),
    findById: vi.fn(async (id) => storedReservations.find((r) => r.id === id) ?? null),
    findActiveByRoomAndDate: vi.fn(async (roomId, date) =>
      storedReservations.filter(
        (r) => r.roomId === roomId && r.date === date && r.status === "active",
      ),
    ),

    createWithValidation: vi.fn(async (reservation, validate) => {
      const existing = storedReservations.filter(
        (r) =>
          r.roomId === reservation.roomId && r.date === reservation.date && r.status === "active",
      );

      validate(existing);

      const index = storedReservations.findIndex((r) => r.id === reservation.id);

      if (index >= 0) {
        storedReservations[index] = reservation;
      } else {
        storedReservations.push(reservation);
      }
    }),
  };

  const notifier: Notifier = {
    notify: vi.fn(async () => {}),
  };

  const clock: Clock = {
    now: () => ({
      date: "2027-01-15",
      minuteOfDay: 8 * 60,
    }),
  };

  let sequence = 0;

  const ids: IdGenerator = {
    generate: () => `id-${++sequence}`,
  };

  return {
    rooms,
    reservations,
    notifier,
    clock,
    ids,
    storedReservations,
  };
}

const validCommand = {
  roomId: "room-1",
  requesterName: "Ana Pérez",
  requesterEmail: "ana@example.com",
  date: "2027-01-15",
  startMinute: 9 * 60,
  durationMinutes: 60,
};

describe("Application services", () => {
  it("rejects duplicated room names", async () => {
    const deps = setup();
    const service = new RegisterRoomService(deps.rooms, deps.ids);

    await expect(service.execute({ name: "sala norte", capacity: 8 })).rejects.toThrow(
      "Ya existe una sala",
    );
  });

  it("rejects reservations in the past", async () => {
    const deps = setup();

    const service = new CreateReservationService(
      deps.rooms,
      deps.reservations,
      deps.notifier,
      deps.clock,
      deps.ids,
    );

    await expect(
      service.execute({
        ...validCommand,
        date: "2027-01-14",
      }),
    ).rejects.toThrow("No se puede reservar una sala en el pasado.");
  });

  it("creates a reservation and notifies the requester", async () => {
    const deps = setup();

    const service = new CreateReservationService(
      deps.rooms,
      deps.reservations,
      deps.notifier,
      deps.clock,
      deps.ids,
    );

    const result = await service.execute(validCommand);

    expect(result.status).toBe("active");
    expect(deps.reservations.createWithValidation).toHaveBeenCalledOnce();
    expect(deps.notifier.notify).toHaveBeenCalledOnce();
  });

  it("cancels a reservation and sends a notification", async () => {
    const deps = setup();

    deps.storedReservations.push(
      createReservation({
        ...validCommand,
        id: "res-1",
      }),
    );

    const service = new CancelReservationService(deps.reservations, deps.notifier);

    const result = await service.execute({
      reservationId: "res-1",
    });

    expect(result.status).toBe("cancelled");
    expect(deps.notifier.notify).toHaveBeenCalledOnce();
  });

  it("returns the schedule ordered by start time", async () => {
    const deps = setup();

    deps.storedReservations.push(
      createReservation({
        ...validCommand,
        id: "res-2",
        startMinute: 11 * 60,
      }),
      createReservation({
        ...validCommand,
        id: "res-1",
        startMinute: 9 * 60,
      }),
    );

    const service = new GetRoomScheduleService(deps.rooms, deps.reservations);

    const schedule = await service.execute({
      roomId: "room-1",
      date: "2027-01-15",
    });

    expect(schedule.map((r) => r.id)).toEqual(["res-1", "res-2"]);
  });
});
