# Study Rooms — Hexagonal Architecture

A study room reservation management system developed with TypeScript and Node.js, following **Hexagonal Architecture (Ports and Adapters)**.

The application provides an interactive command-line interface (CLI) for managing study rooms and reservations while keeping business rules independent of infrastructure and external technologies.

## Author

**Lised Ariane Salazar Huanaco**

Academic project — Practice 2: Hexagonal Architecture (Ports and Adapters).

## Features

- Register study rooms with unique names and valid capacities.
- Create reservations with requester information, date, start time, and duration.
- Cancel active reservations.
- View active reservations for a room on a specific date, sorted by start time.
- Notify requesters when reservations are created or cancelled.
- Switch between in-memory and SQLite repositories.
- Switch between console and file notifications.
- Use either a real system clock or a fixed clock for testing.
- Automatically verify architectural dependencies.
- Run automated tests and quality checks with GitHub Actions.

## Business Rules

The application enforces the following rules:

1. Reservations must start at or after 08:00 and finish no later than 18:00.
2. Reservation duration must be greater than zero, a multiple of 30 minutes, and no longer than 180 minutes.
3. Active reservations for the same room and date cannot overlap.
4. Reservations cannot be created in the past according to the configured clock.

Two consecutive reservations are allowed when the first reservation ends exactly when the next one starts.

These rules are implemented in the application core.

## Technologies

| Tool | Version | Purpose |
|---|---|---|
| Node.js | 24.x — replace with exact installed version | JavaScript runtime |
| TypeScript | Replace with exact version | Programming language |
| pnpm | 10.33.0 | Package manager |
| tsx | Replace with exact version | TypeScript execution |
| SQLite (`node:sqlite`) | Built into Node.js | Persistent storage |
| Vitest | Replace with exact version | Automated testing |
| ESLint | Replace with exact version | Static code analysis |
| Prettier | Replace with exact version | Code formatting |
| dependency-cruiser | Replace with exact version | Architecture verification |
| Visual Studio Code | Replace with exact version | Code editor |
| Git | Replace with exact version | Version control |
| GitHub Actions | Managed service | Continuous integration |

No additional web framework is required because the project uses a command-line interface.

## Requirements

Before installing the application, make sure the following tools are available:

- Node.js 24 or a compatible version providing `node:sqlite`.
- pnpm 10.33.0.
- Git.

Verify the installation:

```bash
node --version
pnpm --version
git --version
```

## Installation

Clone the public repository:

```bash
git clone https://github.com/REPLACE_WITH_USERNAME/study-rooms-hexagonal.git
```

Enter the project directory:

```bash
cd study-rooms-hexagonal
```

Install the dependencies:

```bash
pnpm install --frozen-lockfile
```

Create a local configuration file.

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

On Linux or macOS:

```bash
cp .env.example .env
```

Edit `.env` to select the required adapters.

## Configuration

The application uses environment variables to select infrastructure implementations without modifying the application core.

Example `.env` configuration:

```dotenv
REPOSITORY_TYPE=sqlite
DATABASE_PATH=data/study-rooms.db

NOTIFIER_TYPE=console
NOTIFICATION_FILE=data/notifications.log

CLOCK_TYPE=system
TIME_ZONE=America/La_Paz

FIXED_DATE=2027-01-15
FIXED_TIME=08:00
```

### Repository configuration

| Value | Description |
|---|---|
| `sqlite` | Stores rooms and reservations in a persistent SQLite database |
| `memory` | Stores rooms and reservations in memory until the application stops |

Select SQLite:

```dotenv
REPOSITORY_TYPE=sqlite
```

Select in-memory storage:

```dotenv
REPOSITORY_TYPE=memory
```

### Notification configuration

| Value | Description |
|---|---|
| `console` | Prints reservation notifications in the terminal |
| `file` | Writes notifications to a log file |

Select console notifications:

```dotenv
NOTIFIER_TYPE=console
```

Select file notifications:

```dotenv
NOTIFIER_TYPE=file
NOTIFICATION_FILE=data/notifications.log
```

### Clock configuration

| Value | Description |
|---|---|
| `system` | Uses the current system time |
| `fixed` | Uses a configured date and time for testing |

Select the system clock:

```dotenv
CLOCK_TYPE=system
TIME_ZONE=America/La_Paz
```

Select a fixed clock:

```dotenv
CLOCK_TYPE=fixed
FIXED_DATE=2027-01-15
FIXED_TIME=08:00
```

The fixed clock is intended for testing and demonstrations.

Restart the application after modifying `.env`.

## Running the Application

Run the application in development mode:

```bash
pnpm run dev
```

The application displays the author's name, available study rooms, business rules, and an interactive menu.

Available operations:

```text
1. Registrar sala
2. Reservar sala
3. Cancelar reserva
4. Consultar agenda
0. Salir
```

The application uses Spanish messages in its command-line interface.

### Running the compiled application

Build the project:

```bash
pnpm run build
```

Run the compiled application:

```bash
pnpm start
```

### Example Rooms

The application initializes three sample rooms:

| Room ID | Name | Capacity |
|---|---|---:|
| sample-room-1 | Sala de Sistemas | 12 |
| sample-room-2 | Sala de Investigación | 8 |
| sample-room-3 | Sala de Lectura | 20 |

The sample rooms are initialized when the application starts.

## Architecture

The project follows Hexagonal Architecture.

The core contains domain entities, business rules, input and output ports, and application services.

The adapters provide external implementations such as the CLI, repositories, notification systems, and clocks.

The composition root connects the components based on environment configuration.

### Dependency Direction

```text
CLI Adapter
    |
    v
Input Ports
    |
    v
Application Services
    |
    +----> Domain Rules
    |
    +----> Output Ports
                ^
                |
        Output Adapters
```

Dependencies point toward the core contracts. The core does not import adapters or infrastructure.

### Input Ports

- `RegisterRoomUseCase`
- `CreateReservationUseCase`
- `CancelReservationUseCase`
- `GetRoomScheduleUseCase`

### Output Ports

- `RoomRepository`
- `ReservationRepository`
- `Notifier`
- `Clock`
- `IdGenerator`

### Adapter Implementations

| Port | Implementations |
|---|---|
| RoomRepository | InMemoryRoomRepository, SQLiteRoomRepository |
| ReservationRepository | InMemoryReservationRepository, SQLiteReservationRepository |
| Notifier | ConsoleNotifier, FileNotifier |
| Clock | SystemClock, FixedClock |
| IdGenerator | UuidGenerator, SequentialIdGenerator |

For the complete architecture diagram, see [Hexagonal Architecture](docs/hexagonal-architecture.md).

## Project Structure

```text
study-rooms-hexagonal/
├── src/
│   ├── core/
│   │   ├── domain/
│   │   │   ├── entities/
│   │   │   ├── errors/
│   │   │   └── rules/
│   │   ├── ports/
│   │   │   ├── in/
│   │   │   └── out/
│   │   └── services/
│   ├── adapters/
│   │   ├── in/
│   │   │   └── cli/
│   │   └── out/
│   │       ├── repositories/
│   │       │   ├── memory/
│   │       │   └── sqlite/
│   │       ├── notifiers/
│   │       ├── clocks/
│   │       └── id-generators/
│   ├── config/
│   └── main.ts
├── tests/
│   ├── unit/
│   └── integration/
├── docs/
│   └── hexagonal-architecture.md
├── .github/
│   └── workflows/
│       └── ci.yml
├── .dependency-cruiser.cjs
├── .env.example
├── .gitignore
├── .prettierrc.json
├── eslint.config.js
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
└── README.md
```

## Automated Tests

Run all automated tests:

```bash
pnpm run test
```

Run tests in watch mode:

```bash
pnpm run test:watch
```

The automated tests cover domain rules, application services, repositories, the CLI, and the composition root.

Integration tests also verify persistent data storage using SQLite.

## Code Quality

Check code formatting:

```bash
pnpm run format:check
```

Apply code formatting:

```bash
pnpm run format
```

Run ESLint:

```bash
pnpm run lint
```

Check TypeScript types:

```bash
pnpm run check:types
```

Compile the application:

```bash
pnpm run build
```

## Architecture Verification

The project uses dependency-cruiser to validate dependency boundaries.

Run:

```bash
pnpm run check:deps
```

The architectural rules prevent:

- The core from importing infrastructure and adapters.
- The core from importing Node.js modules and external libraries.
- Input adapters from directly importing output adapters.
- Independent output adapters from importing one another.
- Unresolved module imports.

The composition root is responsible for selecting and connecting the adapter implementations.

## Continuous Integration

The project uses GitHub Actions for automated verification.

The workflow is defined in:

```text
.github/workflows/ci.yml
```

It runs on pushes and pull requests targeting the `main` branch and can also be executed manually.

The pipeline performs:

1. Dependency installation.
2. Formatting verification.
3. ESLint analysis.
4. TypeScript type checking.
5. Architecture dependency verification.
6. Automated tests.
7. Application build.

## Version Control

The project follows Conventional Commit-style prefixes with short English commit messages.

Examples:

```text
feat: implement room and reservation domain rules
feat: define input and output ports
feat: add persistent repositories and output adapters
test: add reservation validation tests
docs: update project documentation
ci: add automated quality and architecture checks
```

The repository does not include installed dependencies, generated build files, local databases, environment secrets, or personal editor configuration.

## License

MIT — only if a matching LICENSE file is included in the repository.
