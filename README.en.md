# MCP Manager for DeepSeek Harness

[中文](README.md) · [Changelog](CHANGELOG.md) · [npm](https://www.npmjs.com/package/dsh-mcp-approval-manager)

Connect MCP servers and decide which tools should ask before each call. For example, allow reading a note directly and require confirmation before editing or deleting it. This guide covers version 1.3.3, including approval defaults, bulk selection and optional local history.

**Full access bypasses approval prompts.** Use an asking session to require confirmation. The plugin preserves denials from DSH and other policies. It applies to MCP tools only.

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

The simple view offers four choices under **Servers**. Enter a Streamable HTTP URL, paste JSON, choose a JSON file, or enter a stdio command or URL manually. Advanced mode opens the detailed form and has a separate JSON importer. It accepts `mcpServers`, `servers` or a plain name-to-server map. Review duplicate names before importing. Legacy SSE is unsupported.

The URL wizard detects login requirements. Use browser OAuth, a token or Basic authentication when offered. If a popup is blocked, open the login page or copy its link. Retry cancelled or failed attempts. A paused service can require manual reactivation after login. Connection tests show a separate result and timing. Check credentials, endpoint and local command if a connection fails.

![Example server cards with fictional data](docs/screenshots/server-management.png)

## Choose which tools ask

A tool override takes priority over its server default, then the global default. The initial default is direct use. New and on-demand tools inherit defaults before discovery. The list combines tools available to active agents. Rules follow the public tool name across the profile. If the session is unknown, check the permission mode in DSH.

1. Enable approval for a read-only tool and try it in an asking session. Allowing once applies to one request. Rejection or cancellation blocks that call.
2. Search or filter by approval mode and select tools. Advanced mode offers separate batches for matching and all loaded tools. Check the count on the button before applying.
3. Review the suggested risk hints. They use names and annotations and can be incomplete. Customize object, action and impact with placeholders such as `{{document.name}}`. Restoring inheritance keeps the note. Clearing a policy removes it.
4. Export a backup before resetting or replacing rules. Exports include custom notes and exclude server configurations and credentials. Reset keeps your servers. If settings become unreadable, asking sessions require confirmation for each MCP call until the file is repaired or restored.

Renaming the display label leaves rules intact. When changing a server ID you can migrate defaults, tool rules and notes. Rewritten tool names may prevent migration. Skipping migration keeps the old rules offline. Pause to retain settings. Confirming deletion clears the server’s rules.

## History and privacy

Recording is **off by default**. Enable it in **Call history** and refresh to see new entries. Filter by local date, server or decision, view request counts including blocked calls, and export matches as JSON. Approval and execution outcomes are separate. Duration starts at dispatch. Missing evidence is shown as unknown. Calls without completion events may be absent.

The profile stores settings, recovery copies and optional history under `.mcp-approval-manager/`. History retains up to 2,000 rows for 7, 30 or 90 days. Turning it off stops new entries. Retention and manual clearing still apply. Entries include timestamp, names, decision, result, duration and a bounded argument shape. Argument values, responses, tokens and session IDs are omitted. Review names and notes before sharing. View preferences are stored locally in the browser.

The owner-only API is same-origin. There is no telemetry. Probing may initialize MCP, list tools, follow redirects and discover OAuth metadata. Login can involve browser navigation, registration, callbacks and token exchange. Only use trusted servers. The wizard uses DSH credentials and references. DSH manages OAuth grants and registration caches. Manually entered plaintext may persist in server configuration. Sensitive fields in prompts are masked by name, so always review free text.

## Development

Edit `src/client/` and run `npm run build`. Run `npm run check` to verify the generated client, index and tests. The optional compatibility checks inspect published DSH contracts. See [market and release checks](docs/market-sync.md). [MIT license](LICENSE).
