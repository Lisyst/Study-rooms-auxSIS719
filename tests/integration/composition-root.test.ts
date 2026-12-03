import { describe, expect, it, vi } from "vitest";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { loadConfig } from "../../src/config/app-config.js";
import { createApplication } from "../../src/config/composition-root.js";
import type { CliIO } from "../../src/adapters/in/cli/terminal-io.js";

function createMockIO(): CliIO {
    return {
        question: vi.fn(async () => "0"),
        write: vi.fn(),
        close: vi.fn(),
    };
}

describe("Composition root", () => {
    it("assembles the system with memory adapters", async () => {
        const config = loadConfig({
            REPOSITORY_TYPE: "memory",
            NOTIFIER_TYPE: "console",
            CLOCK_TYPE: "fixed",
            FIXED_DATE: "2027-01-15",
            FIXED_TIME: "08:00",
        });

        const app = await createApplication(config, createMockIO());

        try {
            const rooms = await app.rooms.findAll();

            expect(rooms).toHaveLength(3);
            expect(rooms.map((room) => room.id)).toContain(
                "sample-room-1",
            );

            await app.cli.start();
        } finally {
            app.close();
        }
    });

    it("persists data and writes notifications with file adapters", async () => {
        const directory = mkdtempSync(
            join(tmpdir(), "study-rooms-config-"),
        );

        const databasePath = join(directory, "study-rooms.db");
        const notificationFile = join(directory, "notifications.log");

        const config = loadConfig({
            REPOSITORY_TYPE: "sqlite",
            NOTIFIER_TYPE: "file",
            CLOCK_TYPE: "fixed",
            FIXED_DATE: "2027-01-15",
            FIXED_TIME: "08:00",
            DATABASE_PATH: databasePath,
            NOTIFICATION_FILE: notificationFile,
        });

        try {
            const answers = [
                "2",
                "sample-room-1",
                "Ana Pérez",
                "ana@example.com",
                "2027-01-15",
                "09:00",
                "60",
                "0",
            ];

            const output: string[] = [];

            const io: CliIO = {
                question: vi.fn(async () => answers.shift() ?? "0"),
                write: vi.fn((message) => output.push(message)),
                close: vi.fn(),
            };

            const app = await createApplication(config, io);

            try {
                await app.cli.start();

                expect(output.join("\n")).toContain(
                    "Reserva registrada correctamente.",
                );

                const log = readFileSync(notificationFile, "utf8");

                expect(log).toContain("ana@example.com");
                expect(log).toContain("Reserva confirmada");
            } finally {
                app.close();
            }

            const reopened = await createApplication(
                config,
                createMockIO(),
            );

            try {
                const rooms = await reopened.rooms.findAll();
                expect(rooms).toHaveLength(3);
            } finally {
                reopened.close();
            }
        } finally {
            rmSync(directory, {
                recursive: true,
                force: true,
            });
        }
    });

    it("rejects an invalid adapter configuration", () => {
        expect(() =>
            loadConfig({
                REPOSITORY_TYPE: "invalid",
            }),
        ).toThrow("REPOSITORY_TYPE inválido");
    });
});