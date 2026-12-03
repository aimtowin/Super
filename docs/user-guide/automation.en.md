# Automation and MCP

**English** | [简体中文](automation.md) · [User guide](README.en.md) · [Feature map](features.en.md)

> Applies to 2.5.4 · Images are 2.5.4 packaged-build captures

Super offers two automation paths: restricted scripts that batch-organize a library, and an MCP service that lets an external AI tool connect to Super on this machine. Normal browsing, importing and viewing never need either one.

> This page covers configuration and entry points only; no real MCP client or third-party service was connected during review. Scripts run in an isolated sandbox and the MCP service listens only on the loopback address.

## Automation scripts

Entry: open a library, then click **More tools** (⋯) at the right end of the workspace toolbar → **Automation scripts**. If the panel opens without a bound library, only `library.create` can run first; create and open a library before other library-level operations.

![Workspace toolbar More tools menu: Background jobs and Automation scripts](../assets/ui/live-2.5.4/2.5.4-tools.png)

The panel is titled **Automation scripts** and carries a **Restricted automation** badge:

1. Type or paste a short JS / TypeScript program, or use **Open script** to load a file (only `.superApi.js` or `.superApi.ts`; up to 64 KB of source).
2. Read the script, confirm the source is trustworthy, then click **Run** (Ctrl/⌘ + Enter). **Stop** ends the run; closing the panel terminates it immediately.
3. While running, the panel shows the capabilities granted to this run, `console` output and the returned result. Afterwards use **View run log**. **Reset example** restores the sample.
4. **Recent scripts** and **Recent automation runs** stay at the bottom; some runs offer **Undo automation actions**.

![Automation scripts panel: editor, granted capabilities and run-log entry](../assets/ui/live-2.5.4/2.5.4-automation-script.png)

### Available capabilities and boundaries

Scripts can only operate on a library through Super's restricted asset API. They have no Node.js, network, arbitrary file or MCP access. The API projection is grouped into namespaces: `library`, `files`, `folders`, `linkedFolders`, `assets`, `trash`, `tags`, `collections`, `smartCollections`, `palettes` and `ui`. Full signatures are in the [script API reference](../manual/scripts/api-reference.md).

- Every run starts a fresh QuickJS/WASM runtime in an isolated UtilityProcess. Stopping or closing the panel ends that process.
- Real file operations (import, write, move, trash, rename and similar) require on-device plan approval before execution. Scripts receive result summaries, never library paths.
- Limits: 1 second of CPU, 60 seconds of wall time, 32 MB of memory, 1 MB of output, plus caps on concurrent asset calls and pending promises. Exceeding a limit stops the run instead of hanging the app.
- Common error codes: `SOURCE_NOT_ALLOWED` (unsupported syntax or imports), `CPU_TIMEOUT` / `WALL_TIMEOUT`, `MEMORY_LIMIT`, `OUTPUT_LIMIT`, `HOST_CALL_LIMIT`, `PROMISE_LIMIT`, `RUNTIME_ERROR` and `CANCELLED`. Errors carry a stable `code` and a safe message; scripts should use `try/catch`.
- Scripts can still perform impactful operations such as deletion and moves. Run only trusted scripts, back up important libraries, and test with a small selection first.

## MCP (local loopback service)

MCP lets an external AI tool read and organize the current Super instance through a Streamable HTTP service on the loopback address. The service is off by default and never listens on LAN addresses.

Entry: brand menu → Settings → **MCP**.

### Start the service

1. Turn on **Enable MCP service**. The default address is `http://127.0.0.1:47342/mcp`; while running, the status, endpoint and connection count are shown.
2. Turn on **Auto-start MCP** if it should start with Super; the switch is available only when the service is enabled.
3. Use **Start / Stop** to control it manually. Stop the service before changing the port.
4. Expand **Advanced settings** to change the port (1024–65535 only) and the client config format: generic JSON, Claude, Cursor, Codex, or endpoint only.

### Add a client connection

1. On the **Client connections** card, click **Add client** to mint a credential in the selected config format.
2. Click **Copy for Agent** on that client and paste the **entire clipboard text** into the Agent. Do not split the address or authorization by hand.
3. Rename a client by clicking its name. Click **Delete** to revoke the credential when it is no longer needed.

Each client connection has its own credential and access mode:

- **Auto**: ordinary and recoverable operations run without human prompts.
- **Full access**: trusted clients may perform every ordinary and recoverable operation.
- In both modes, **dangerous operations always require the Agent's explicit second confirmation**; full access cannot bypass this.
- **Enable all ordinary permissions** covers imports, moves, tags, collections and similar writes, but never key dangerous operations.

The MCP log and recent activity record what the service and clients did. Enable the connection only for a local AI tool you trust, and revoke credentials you no longer use.

## Relationship to plugins

A plugin may declare some commands for MCP exposure. That switch lives in the plugin's own settings (**Expose plugin commands to MCP**), is off by default, and is stored only on this machine; nothing appears there unless an active plugin declares it. See [Plugins](plugins.en.md).

Automation scripts cannot call MCP or load plugin commands. The three capabilities are independent boundaries.

## Troubleshooting

| Symptom | Action |
| --- | --- |
| Script reports `SOURCE_NOT_ALLOWED` | Remove `import`, dynamic loading or unsupported syntax; keep standalone JS/TS code |
| Timeout, memory or output limit | Split batches, process less data, or reduce `console` output |
| Script ends immediately | Check **View run log** and the error code; confirm a library is bound |
| MCP status shows Error | Check whether the port is taken; stop the service and try another port |
| Agent cannot connect | Revoke the old credential, add a client again, and copy the entire connection text |
| Dangerous operation is refused | Expected protection: the Agent must issue a precise second confirmation; loosening permissions does not help |

Script run records, the MCP log and background jobs all surface more detail in brand menu → View diagnostics log.