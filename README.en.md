# MCP Manager for DeepSeek Harness · Per-tool permissions

[中文](README.md) · [Changelog](CHANGELOG.md) · [npm](https://www.npmjs.com/package/dsh-mcp-approval-manager)

**You decide which tools AI can use directly and which require your approval.**

Set MCP permissions per tool, even within the same server. For example, let AI read files directly and ask before editing or deleting them. If you approve a deletion once, AI will ask again next time.

**Full access skips these prompts.** Choose the workspace-write preset in your conversation. The initial default is direct use. Rules apply to whole MCP tools and preserve denials from DSH and other policies.

![Read directly and require approval for edits and deletions](docs/screenshots/permission-management.png)

Screenshots use sample data from the development build. In npm 1.3.3, add a server under **Servers** and change its tools under **Tool approval**.

## Install

Use npm for stable releases. Replace `desktop` with `web` or your profile name as needed.

```sh
dsh plugin --profile desktop add dsh-mcp-approval-manager
```

To try repository code, use a local project directory in DSH or install from GitHub. Use one source per profile.

```sh
dsh plugin --profile desktop add github:JIANKE467/dsh-mcp-approval-manager
```

Enable the plugin, restart DSH and open **MCP Manager**. A full restart also resolves a stale host after updating the UI.

## Connect a server

Use **Add server** to enter a Streamable HTTP URL, paste JSON, choose a JSON file or configure a local command or remote URL manually. JSON import accepts `mcpServers`, `servers` or a plain name-to-server map. Review duplicate names before importing. Legacy SSE is unsupported.

The URL wizard detects login requirements. Use browser OAuth, a token or Basic authentication when offered. If a popup is blocked, open the login page or copy its link. Retry cancelled or failed attempts. A paused service can require manual reactivation after login. Connection tests show a separate result and timing. Check credentials, endpoint and local command if a connection fails.

![Example server cards with fictional data](docs/screenshots/server-management.png)

## Choose which tools ask

A tool override takes priority over its server default, then the global default. The initial default is direct use. New and on-demand tools inherit defaults before discovery. The list combines tools available to active agents. Rules follow the public tool name across the profile. If the session is unknown, check the permission mode in DSH.

1. Enable approval for a read-only tool and try it in an asking session. Allowing once applies to one request. Rejection or cancellation blocks that call.
2. Search or filter by approval mode and select tools. Bulk edit offers separate batches for matching and all loaded tools. Check the count on the button before applying.
3. Review the suggested risk hints. They use names and annotations and can be incomplete. Customize object, action and impact with placeholders such as `{{document.name}}`. Restoring inheritance keeps the note. Clearing a policy removes it.
4. Export a backup before resetting or replacing rules. Exports include custom notes and exclude server configurations and credentials. Reset keeps your servers. If settings become unreadable, asking sessions require confirmation for each MCP call until the file is repaired or restored.

Renaming the display label leaves rules intact. When changing a server ID you can migrate defaults, tool rules and notes. Rewritten tool names may prevent migration. Skipping migration keeps the old rules offline. Pause to retain settings. Confirming deletion clears the server’s rules.

## On-demand loading (development build)

Choose **More → On-demand** on a server. DSH connects and lists tool names as usual, then loads complete definitions when needed. This can save context at the cost of an extra step on first use. Switching modes may reconnect enabled servers.

Set rules before first use for recognized tools. A tool is marked loaded if any active agent has loaded it. Bulk changes exclude the DSH loader. Its own approval setting under **More** may cause a separate prompt before the tool runs. Use a server default for names that are rewritten or ambiguous.

If no catalog is available, **Test connection** opens a temporary connection or starts a local process and may refresh OAuth credentials. Fallback names are kept in memory for up to five minutes. Polling never probes automatically. Settings include bulk mode changes and a browser preference for new URL and manual setups, initially off. JSON imports support `toolLoading` values `on-demand` and `eager`.

## History and privacy

Recording is **off by default**. Enable it in **Call history** and use **More** to refresh or export entries. Filter by local date, server or decision, view request counts including blocked calls, and export matches as JSON. Approval and execution outcomes are separate. Duration starts at dispatch. Missing evidence is shown as unknown. Calls without completion events may be absent.

The profile stores settings, recovery copies and optional history under `.mcp-approval-manager/`. History retains up to 2,000 rows for 7, 30 or 90 days. Turning it off stops new entries. Retention and manual clearing still apply. Entries include timestamp, names, decision, result, duration and a bounded argument shape. Argument values, responses, tokens and session IDs are omitted. Review names and notes before sharing. View preferences are stored locally in the browser.

The owner-only API is same-origin. There is no telemetry. Probing may initialize MCP, list tools, follow redirects and discover OAuth metadata. Login can involve browser navigation, registration, callbacks and token exchange. Only use trusted servers. The wizard uses DSH credentials and references. DSH manages OAuth grants and registration caches. Manually entered plaintext may persist in server configuration. Sensitive fields in prompts are masked by name, so always review free text.

## Development

Edit `src/client/` and run `npm run build`. Run `npm run check` to verify the generated client, index and tests. The optional compatibility checks inspect published DSH contracts. See [market and release checks](docs/market-sync.md). [MIT license](LICENSE).
