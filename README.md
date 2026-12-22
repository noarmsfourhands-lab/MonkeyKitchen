# 🐵 Monkey Kitchen

A Claude Code plugin that turns your session into a kitchen brigade of monkey chefs. The main session is the Head Chef; eleven cooks on cheaper models take the tickets worth handing out: four on Haiku, five on Sonnet, two on Opus. A local page shows the kitchen live while you prompt as usual, with a running tab of what the work cost.

No API key and no npm dependencies. It needs Node 18 or newer on your PATH as node (Claude Code's native installer does not include Node; check with node --version).

## What it does

- **Routes work to the cheapest cook that fits.** At session start the plugin gives the Head Chef a short set of rules: do small work itself, which cook gets which kind of ticket, how to keep tickets small and few, and when to escalate.
- **Shows the kitchen.** Hooks forward session events to a small local server, and a page on http://localhost:4747 animates whoever is working. Open that address in your browser; no key or link is needed (see [The key](#the-key) for what that means).
- **Keeps a tab.** Token counts per model tier are read from the session transcripts and priced at API list prices, next to an estimate of the same tokens at the Head Chef's price.

## The brigade

| Station | Agent | Model | Effort | Job |
|---|---|---|---|---|
| Head Chef | your main session | whatever you run (Fable recommended) | yours | Does the small work itself, hands out the rest, checks the plate |
| Sous Chef | `sous-chef` | Opus | high | Design decisions, plans, root cause of bugs (can run commands to reproduce, never edits) |
| Senior Cook | `chef-de-partie` | Opus | high | Hard build work in any layer: subtle logic, concurrency, wide refactors, cross-layer features |
| Health Inspector | `inspector` | Sonnet | high | Independent review of a finished change for bugs, security, and fit to the goal (never edits) |
| Pastry Chef | `frontend-cook` | Sonnet | medium | Front-end work |
| Grill Cook | `backend-cook` | Sonnet | medium | Back-end work |
| Line Cook | `line-cook` | Sonnet | medium | Other build work: scripts, config, tooling |
| Taster | `taster` | Sonnet | medium | Runs tests and checks, writes tests when asked |
| Prep Cook | `prep-cook` | Haiku | medium | Finds and reads code, with quoted evidence (never edits) |
| Runner | `runner` | Haiku | medium | Web and docs lookups |
| Menu Scribe | `scribe` | Haiku | medium | Docs for existing code |
| Dishwasher | `dishwasher` | Haiku | low | Mechanical cleanup |
| Stagiaire | any other agent | varies | varies | Where agents from outside the brigade show up |

Cooks cannot spawn other cooks, so the Head Chef is the only one handing out tickets. It runs at most three cooks at once, and usually one. The Agent tool's `effort` and `model` parameters can change a cook for a single ticket, but the rules tell the Head Chef to do that only when you ask. The kitchen shows the tier a cook actually ran on.

The brigade is tuned to be right first and light on usage second: mechanical work, lookups, reading and docs go to Haiku, well-specified building, checks and review to Sonnet, and only the two escalation cooks (Senior Cook, Sous Chef) run on Opus. The Head Chef does anything small itself, because a cook costs tokens for its whole run. Every cook is told to keep its output and its report short, to run commands in the foreground, and to leave no process running when it reports. To change a cook, edit the `model:` and `effort:` lines in its `agents/*.md` file.

## How the Head Chef works

The rules are in brigade/head-chef.md, injected at session start and again after compaction. In short: it does the work itself unless a ticket saves more than it costs, keeps tickets small and never sharing a file, runs at most three cooks at once, picks the cheapest cook that fits, runs the full checks once per piece of work, has only risky changes reviewed, and stops any cook (and anything it started) that runs on past its ticket.

## What you see

The kitchen is a top-down pixel-art room. Each agent is a monkey that walks to the spot matching its current tool call:

| The agent is… | The monkey… |
|---|---|
| Reading a file | Goes to the recipe shelf |
| Searching (grep, glob) | Rummages in the pantry or fridge |
| Editing or writing | Works its own station: cutting board (Prep Cook), grill (Grill Cook), stove (Line Cook), pastry bench (Pastry Chef), sink (Dishwasher), menu board (Menu Scribe), soup pot (Taster), planning desk (Sous Chef), mixing bowl (Senior Cook), potatoes (guest agents) |
| Running a command | Cooks at its station (the Pastry Chef uses the oven, the Head Chef takes a stove) |
| Fetching from the web | Leaves by the back door and returns with a crate |
| Delegating (Head Chef) | Turns from the pass and calls the order |
| Finished | Carries a plate to the pass, then goes back on break |
| Waiting for your permission | The Head Chef waves at your table |

A cook that has gone quiet for a long time dozes at its station and is shown as "quiet", not finished. A cook that stays silent for five times that long is shown as "lost" ("Never reported back"), and its monkey goes back on break. The side panel "On the line" has a card per cook with its model, effort, elapsed time, ticket, steps and final report; hovering a monkey shows the same at a glance.

The Health Inspector patrols with a clipboard, a failed tool call smashes a plate, extra cooks of the same kind come in through the back door, and when the order is done the Head Chef rings the bell and your table gets its plate.

## Requirements and cost

- Node 18+ on PATH as `node`. Without it every hook fails: no kitchen view, and the Head Chef gets no rules.
- Access to Haiku, Sonnet and Opus for the cooks; Fable recommended for your main session.
- Cooks still cost tokens: each one reads its own way into the project. The rules keep that down (small work stays with the Head Chef, at most three cooks at once, cheaper models), but a big job can still use more than a single session would. The rules add about 1,900 tokens to each session.
- Privacy: hooks send only the fields the kitchen uses, never file contents or command output, and only to 127.0.0.1. The server makes no outbound calls and writes one file, the key. While it starts the server, a hook also keeps a short-lived lock file in the system temp folder.

## Install

From a clone on disk:

```
/plugin marketplace add /path/to/MonkeyKitchen
/plugin install monkey-kitchen@monkey-kitchen
```

From GitHub, once published:

```
/plugin marketplace add <owner>/<repo>
/plugin install monkey-kitchen@monkey-kitchen
```

For a single session while developing: `claude --plugin-dir /path/to/MonkeyKitchen`.

Start a new session, then open http://localhost:4747 in your browser. That is all: there is no key in the address and nothing to unlock. The Head Chef knows the address too, if you ask it (or run `/monkey-kitchen:kitchen`), and gives the same plain address. On a machine without IPv6 loopback it gives `http://127.0.0.1:4747` instead; use whichever it gives. Old links that carried a key (`/#k=...` or `/?k=...`) still open the page and drop the key from the address. The server starts when a session starts, and shuts itself down after twelve hours with no events and no page open.

## Try it without spending tokens

```
npm run demo
```

This plays a scripted service through the real hook relay, with a fake transcript so the tab has numbers.

## Settings

| Environment variable | Effect |
|---|---|
| `MONKEY_KITCHEN_PORT` | Port for the server and page. Default `4747`. |
| `MONKEY_KITCHEN_ROUTING=off` | Keep the visualization but don't give the Head Chef the routing rules. |
| `MONKEY_KITCHEN_IDLE_EXIT_MS` | How long the server stays up with no session events before it closes itself. Default 600000 (10 minutes); with the page open in a browser it waits at least an hour. The next session event starts it again. |
| `MONKEY_KITCHEN_STALE_MS` | How long a cook can be silent before it is shown as quiet. Five times that, it is shown as lost. Default 900000 (15 minutes). |
| `MONKEY_KITCHEN_TOKEN` | The hooks' key, as 32 hex characters, used by the hooks and the server instead of the key file. When unset or not 32 hex characters, the key file is used (see [The key](#the-key)). |

Edit `brigade/head-chef.md` to change the routing rules, `agents/*.md` to change a cook, and `server/pricing.json` to change prices.

A plugin installed from a local folder marketplace is read in place, so edits take effect at the next session start or after `/reload-plugins`, with no version bump. A plugin installed from GitHub is copied into `~/.claude/plugins/cache/` per version, and an update is only detected when `version` in `.claude-plugin/plugin.json` changes, so bump it on every release. To update, run `/plugin marketplace update monkey-kitchen`, then update the plugin from `/plugin` (or in a shell: `claude plugin marketplace update monkey-kitchen`, then `claude plugin update monkey-kitchen@monkey-kitchen`), then restart the session. A running kitchen server from an older version is replaced automatically the next time a session starts.

## The key

The page needs no key: open http://localhost:4747 (or the address the Head Chef gives, which is the same, never with a key in it). The key is only between the hooks and the server. It is kept in `~/.claude/monkey-kitchen/token`, created on first use and readable only by you on macOS and Linux. When `MONKEY_KITCHEN_TOKEN` holds 32 hex characters, that is used instead.

- The server takes events, and the request to shut down, only with the key. Other programs cannot add events to your kitchen or stop the server.
- Hooks send the key with every event, and only to a server that first proves it holds the same key. Another program sitting on the port gets neither the key nor your session's events.
- The key never appears in a link, in the page, in the session context or in any answer the server gives.
- With `MONKEY_KITCHEN_ROUTING=off` the session still gets the address; only the routing rules are left out.

The trade-off: anything running on this machine that can reach the loopback address can read the kitchen view (your prompts, tool activity and the cooks' reports). Web pages cannot: the server answers only to its own address (127.0.0.1, localhost or [::1] with its port), sends no cross-origin headers, refuses posts from browsers, and listens on the loopback address only, so nothing on your network reaches it.

- On Windows the key folder's permissions are tightened to your account when the folder is created, and applied again each time the server starts. On macOS and Linux the file is created readable only by you.
- To change the key, delete `~/.claude/monkey-kitchen/token`. The next event creates a new one and the running server picks it up. Open pages are not affected.

## Turn it off for one project

- Turn the whole plugin off there: run `claude plugin disable monkey-kitchen@monkey-kitchen --scope local` in that project, or set `"enabledPlugins": { "monkey-kitchen@monkey-kitchen": false }` in the project's `.claude/settings.local.json`.
- Keep the view, drop the routing: add `"env": { "MONKEY_KITCHEN_ROUTING": "off" }` to the project's `.claude/settings.local.json`.

Project settings apply once you have trusted the folder.

## How it works

```
Claude Code ──hooks──▶ scripts/hook.mjs ──POST /hook──▶ server/server.mjs ──SSE /events──▶ web/
```

- `hooks/hooks.json` registers ten hooks. All but `SessionStart` run in the background, and `PostToolUse` fires only for the Agent tool.
- `scripts/hook.mjs` sends only the fields the kitchen uses, never file contents or command output, with the key. It stamps each event with an id and the time, starts the server when it is not running, replaces an older server after a plugin update, and always exits cleanly.
- `server/server.mjs` keeps the state in memory and listens on the loopback address only (`127.0.0.1`, and `[::1]` when the machine has it). It pairs each ticket to its cook using the Agent tool's result, ignores late and duplicate events, and streams the watched session to the page. When the server restarts mid-session (a crash, a plugin update, the idle shutdown), the next event from that session makes it rebuild the current order and its cooks (ticket, steps, report) from the session's transcript files.
- `server/usage.mjs` reads the session transcript and the subagent transcripts beside it, and prices each message by its model.

`.claude-plugin/icon.png` is generated from the page's own pixel art by `node tools/make-icon.mjs`.

## Limits of the tab

- Prices are API list prices. On a subscription plan nothing is billed per token, so read the figures as relative weight.
- Input and output prices are list prices per model. Cache-write prices and some cache-read prices in `server/pricing.json` are assumptions; its `note` field says which.
- The "Head Chef alone" figure prices the same token counts at the main model's rate. A real solo run would use a different number of tokens, so treat it as a rough comparison.
- A model missing from `pricing.json` is priced at its tier's current rate. A model whose id names none of the known families (Fable, Mythos, Opus, Sonnet, Haiku) is counted in tokens but priced at zero.

## Tests

`npm test` runs `node test/run.mjs`, which runs the suite in `test/` with Node's built-in runner. It works on Node 18 and newer and on Windows. It starts its own servers on random ports and needs no setup.

`.github/workflows/test.yml` runs the suite on Windows, macOS and Linux with Node 18, 20, 22 and 24 on every push and pull request. Locally it has only been run on Windows with Node 24 so far.

## License

MIT
