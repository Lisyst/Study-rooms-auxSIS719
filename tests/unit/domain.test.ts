import { describe, expect, it } from "vitest";
import { createRoom } from "../../src/core/domain/entities/room.js";
import {
  createReservation,
  cancelReservation,
} from "../../src/core/domain/entities/reservation.js";
import {
  validateDuration,
  validateBusinessHours,
  validateNoOverlap,
} from "../../src/core/domain/rules/reservation-rules.js";

const baseReservation = {
  id: "res-1",
  roomId: "room-1",
  requesterName: "Juan Pérez",
  requesterEmail: "juan@example.com",
  date: "2027-01-15",
  startMinute: 9 * 60,
  durationMinutes: 60,
};

describe("Room domain", () => {
  it("registers a valid room", () => {
    const room = createRoom("room-1", "Sala Norte", 10);
    expect(room.capacity).toBe(10);
  });

  it("rejects a room with zero capacity", () => {
    expect(() => createRoom("room-1", "Sala Norte", 0)).toThrow(
      "La capacidad de la sala debe ser un entero mayor que cero.",
    );
  });
});

describe("Reservation domain", () => {
  it("creates an active reservation", () => {
    const reservation = createReservation(baseReservation);
    expect(reservation.status).toBe("active");
  });

  it("cancels an active reservation", () => {
    const reservation = createReservation(baseReservation);
    const cancelled = cancelReservation(reservation);

    expect(cancelled.status).toBe("cancelled");
  });

  it("rejects a duration greater than 3 hours", () => {
    expect(() => validateDuration(240)).toThrow(
      "La duración máxima permitida es 3 horas.",
    );
  });

  it("rejects a duration not divisible by 30", () => {
    expect(() => validateDuration(45)).toThrow(
      "La duración debe ser múltiplo de 30 minutos.",
    );
  });

  it("rejects reservations after closing time", () => {
    expect(() => validateBusinessHours(17 * 60, 120)).toThrow(
      "La reserva debe estar dentro del horario 8:00–18:00.",
    );
  });

  it("allows consecutive reservations without overlap", () => {
    const first = createReservation(baseReservation);

    const second = createReservation({
      ...baseReservation,
      id: "res-2",
      startMinute: 10 * 60,
    });

    expect(() => validateNoOverlap(second, [first])).not.toThrow();
  });

  it("rejects overlapping reservations", () => {
    const first = createReservation(baseReservation);

    const second = createReservation({
      ...baseReservation,
      id: "res-2",
      startMinute: 9 * 60 + 30,
    });

    expect(() => validateNoOverlap(second, [first])).toThrow(
      "La sala ya tiene una reserva activa en ese horario.",
    );
  });
});