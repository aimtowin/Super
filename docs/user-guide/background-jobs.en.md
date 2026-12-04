# Background jobs and diagnostics

**English** | [简体中文](background-jobs.md)

Behind importing, browsing and AI analysis there is a set of queued jobs: generating thumbnails, building video and audio proxies, scanning linked folders, calling AI, running plugin jobs. The background jobs window lays those queues out for you and lets you pause, resume, cancel or retry each group; the diagnostics window answers "why did it fail".

## Opening background jobs

**Entry**: two equivalent paths — "Background jobs" in the brand menu, or the top ribbon's "Window & Modules" tab → "System monitoring" group → "Background jobs". The "Diagnostics" button in the same group opens the diagnostics window.

**Action**: a wide dialog opens with the title "Background media jobs". A row of counters sits at the top and the details are grouped by task type below.

**Boundary**: this is not a progress page that owns the work — closing the window leaves the jobs running. The window only reports state and never modifies any asset file.

![Background jobs window: counters and task details grouped by queue](../assets/ui/live-2.5.6/2.5.6-background-jobs.png)

## What the window contains

**Entry**: the background jobs window.

**Action**: from top to bottom you see these groups:

| Group | What it does | Typical trigger |
| --- | --- | --- |
| Library-level jobs | Generate thumbnails and media derivatives (metadata and palette extraction, video contact sheets, video proxies, audio proxies) | Importing assets, opening a large image set, first browsing a folder |
| Linked-library index jobs | Scan a linked folder and build the index, showing indexed items, scanned folders and pending folders | Linking an external folder, or linked content changing |
| Linked-library removal jobs | Remove a linked library's index in the background, showing processed / total | After removing a linked folder |
| AI analysis jobs | Run AI analysis from the queue | Manual analysis, auto-analyse new assets, batch re-analysis |
| Plugin jobs | Background work submitted by plugins | Jobs a plugin submits after installation or while running |

**Boundary**: groups are independent — pausing one does not hold up the others. When a group is empty it shows an empty state instead of pretending the work is done.

## Pause, resume, cancel and retry

**Entry**: the buttons inside each task group.

**Action**: library-level jobs offer "Pause all", "Resume paused", "Cancel incomplete" and "Retry failed". Linked-library index and removal jobs each have a "Pause / Resume" pair. AI analysis offers "Pause AI", "Resume AI", "Cancel AI" and "Retry failed AI items".

**Boundary**: "Cancel incomplete" drops items that have not started or are running; completed items are not undone. "Retry failed" reruns only the failures and leaves successes alone. Neither cancels nor retries delete imported assets — only derived files and index state are involved.

## Reading the state

**Entry**: the status text on each row.

**Action**: the usual states are queued, running, paused, succeeded, failed and cancelled. Plugin jobs add "interrupted (will not resume automatically)", which means the app closed or the job was interrupted and it needs a manual rerun after a restart.

**Boundary**: history outside the current session is not shown. After a restart the window keeps only the succeeded, failed and cancelled records produced in this session; queued, running and paused jobs are retained and shown so they can be resumed.

## A progress bar is not completion

**Entry**: the progress display on any row.

**Action**: read the status text and the counters rather than just whether the bar is full. The bar is only the share of that item already processed; the job may still be finishing (writing a cache, verifying) or may already have failed.

**Boundary**: do not close the app or unplug an external drive just because a bar is nearly full. Conversely, when progress sits on the same item for a long time, the "running" counter does not move and "failed" grows, the job is genuinely stuck or broken — go to the diagnostics log for the actual cause.

## Slow requests and timeouts

**Entry**: "Reveal application log" and "View diagnostics log" at the bottom of the background jobs window.

**Action**: first identify the stuck group. Thumbnails and video proxies tend to stall on damaged source files, unsupported codecs or missing media components. An AI queue stall points at the network or the provider first, then at the key or quota. A linked index that stops moving usually means the folder lives on an external or network drive, or has moved away. Then open the diagnostics log for the concrete error code and timestamp.

**Boundary**: error messages are leads, not verdicts. "Media processing failed" only says the source may be damaged or its codec unsupported; "no usable media component" says the current installation is incomplete. Both need to be confirmed against the installer and the source file instead of retrying the same item repeatedly.

## Workspace notices and disk-sync state

**Entry**: nothing to open — notices appear in the lower-right corner of the workspace.

**Action**: imports, deletions and syncs raise a workspace notice when they finish. Since 2.5.5 the notice colours follow the current theme, so dark Vesper or Solarized no longer show a fixed blue information surface.

**Boundary**: when the window becomes visible again after being hidden for a while, the app now runs an actual disk reconciliation and reports "Synced N items" or "Disk content is already up to date"; failures show an error. The old "syncing disk changes…" line no longer lingers and then disappears silently. The foreground status line keeps its 90-second safety cap; transfer syncs are unaffected.

## Diagnostics log

**Entry**: brand menu → "View diagnostics log"; "View diagnostics log" at the bottom of the background jobs window; or the diagnostics card in the settings center's "General" category. To locate the log file directly, use "Reveal application log" in the background jobs window.

**Action**: the window is titled "Diagnostics log" and lists recent failures from the app, background jobs and AI analysis. You can filter by automation run id or log id, refresh the list, expand "Technical details", and use "Reveal log file" to open the current session log in the file manager.

**Boundary**: the diagnostics view only shows a recent-failure summary; full details live in the current session log. Sensitive information is masked automatically, but still skim a log before sending it to anyone.

![Diagnostics log window: recent failures, filtering and technical details](../assets/ui/live-2.5.6/2.5.6-diagnostics.png)

## Where the log files live

**Entry**: background jobs window → "Reveal application log", or diagnostics log window → "Reveal log file".

**Action**: the default log directory is `%APPDATA%\Super\logs`. Each launch creates its own session file named `super-<local timestamp>.log` instead of appending to one large file, and at most the 100 most recent files are kept — older ones are pruned automatically.

**Boundary**: if the user-data directory was overridden at launch, the log directory moves with it and `%APPDATA%\Super\logs` no longer applies — trust the location that "Reveal log file" actually opens. Logs are split per session, so match the timestamp to the launch that showed the problem before digging in.
