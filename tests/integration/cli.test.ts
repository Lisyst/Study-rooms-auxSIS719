import { describe, expect, it, vi } from "vitest";

import { StudyRoomsCLI, type CliUseCases } from "../../src/adapters/in/cli/study-rooms-cli.js";
import type { CliIO } from "../../src/adapters/in/cli/terminal-io.js";

import { createRoom } from "../../src/core/domain/entities/room.js";
import { createReservation } from "../../src/core/domain/entities/reservation.js";
import { DomainError } from "../../src/core/domain/errors/domain-error.js";

const room = createRoom("room-1", "Sala de Sistemas", 12);

const reservation = createReservation({
  id: "reservation-1",
  roomId: room.id,
  requesterName: "Ana Pérez",
  requesterEmail: "ana@example.com",
  date: "2027-01-15",
  startMinute: 9 * 60,
  durationMinutes: 60,
});

function setup(answers: string[]) {
  const outputs: string[] = [];
  const responses = [...answers];

  const io: CliIO = {
    question: vi.fn(async () => responses.shift() ?? "0"),
    write: vi.fn((message: string) => outputs.push(message)),
    close: vi.fn(),
  };

  const useCases: CliUseCases = {
    registerRoom: {
      execute: vi.fn(async () => room),
    },
    createReservation: {
      execute: vi.fn(async () => reservation),
    },
    cancelReservation: {
      execute: vi.fn(async () => ({
        ...reservation,
        status: "cancelled" as const,
      })),
    },
    getRoomSchedule: {
      execute: vi.fn(async () => [reservation]),
    },
  };

  return {
    io,
    useCases,
    outputs,
    cli: new StudyRoomsCLI(useCases, io),
  };
}

describe("CLI adapter", () => {
  it("shows the author and personalized business hours", async () => {
    const app = setup(["0"]);

    await app.cli.start();

    const output = app.outputs.join("\n");

    expect(output).toContain("Sergio Moises Apaza Caballero");
    expect(output).toContain("08:00 - 18:00");
    expect(output).toContain("Duración máxima: 3 horas");
    expect(app.io.close).toHaveBeenCalledOnce();
  });

  it("registers a room through the input port", async () => {
    const app = setup(["1", "Sala de Sistemas", "12", "0"]);

    await app.cli.start();

    expect(app.useCases.registerRoom.execute).toHaveBeenCalledWith({
      name: "Sala de Sistemas",
      capacity: 12,
    });

    expect(app.outputs.join("\n")).toContain("Sala registrada correctamente.");
  });

  it("converts a time string into minutes", async () => {
    const app = setup([
      "2",
      "room-1",
      "Ana Pérez",
      "ana@example.com",
      "2027-01-15",
      "09:30",
      "60",
      "0",
    ]);

    await app.cli.start();

    expect(app.useCases.createReservation.execute).toHaveBeenCalledWith({
      roomId: "room-1",
      requesterName: "Ana Pérez",
      requesterEmail: "ana@example.com",
      date: "2027-01-15",
      startMinute: 570,
      durationMinutes: 60,
    });
  });

  it("cancels a reservation through the input port", async () => {
    const app = setup(["3", "reservation-1", "0"]);

    await app.cli.start();

    expect(app.useCases.cancelReservation.execute).toHaveBeenCalledWith({
      reservationId: "reservation-1",
    });

    expect(app.outputs.join("\n")).toContain("Reserva cancelada correctamente.");
  });

  it("shows the schedule returned by the input port", async () => {
    const app = setup(["4", "room-1", "2027-01-15", "0"]);

    await app.cli.start();

    expect(app.useCases.getRoomSchedule.execute).toHaveBeenCalledWith({
      roomId: "room-1",
      date: "2027-01-15",
    });

    expect(app.outputs.join("\n")).toContain("Horario: 09:00 - 10:00");
  });

  it("shows clear business errors without crashing", async () => {
    const app = setup(["1", "Sala Norte", "10", "0"]);

    vi.mocked(app.useCases.registerRoom.execute).mockRejectedValueOnce(
      new DomainError("Ya existe una sala con ese nombre."),
    );

    await app.cli.start();

    expect(app.outputs.join("\n")).toContain("Error: Ya existe una sala con ese nombre.");
    expect(app.io.close).toHaveBeenCalledOnce();
  });
});
