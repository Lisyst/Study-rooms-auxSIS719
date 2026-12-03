```mermaid
flowchart LR
    USER["Usuario"] --> CLI["CLI - Consola"]

    subgraph CORE["NÚCLEO"]
        direction TB
        INPUT["Puertos de entrada<br/>4 casos de uso"]
        SERVICES["Servicios de aplicación"]
        DOMAIN["Dominio<br/>Room / Reservation / Reglas"]
        OUTPUT["Puertos de salida<br/>RoomRepository<br/>ReservationRepository<br/>Notifier / Clock"]

        INPUT --> SERVICES
        SERVICES --> DOMAIN
        SERVICES --> OUTPUT
    end

    CLI --> INPUT

    MEM["Repositorio en memoria"] -. implementa .-> OUTPUT
    DB["Repositorio SQLite"] -. implementa .-> OUTPUT
    NC["Notificador consola"] -. implementa .-> OUTPUT
    NF["Notificador archivo"] -. implementa .-> OUTPUT
    RC["Reloj real"] -. implementa .-> OUTPUT
    RF["Reloj fijo"] -. implementa .-> OUTPUT

    CONFIG["Composition Root"] -. ensambla .-> CLI
    CONFIG -. selecciona .-> MEM
    CONFIG -. selecciona .-> DB
    CONFIG -. selecciona .-> NC
    CONFIG -. selecciona .-> NF
    CONFIG -. selecciona .-> RC
    CONFIG -. selecciona .-> RF
```