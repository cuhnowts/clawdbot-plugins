# Clawdbot Heartbeat Plugin

**Proactive status monitoring and alerting for staying on task, within budget, and unblocked.**

## Overview

The Heartbeat plugin runs background checks every 30 minutes (configurable) to monitor:

- **Calendar adherence** - Am I working on the scheduled task?
- **Task outputs** - Do completed tasks have deliverables?
- **Progress tracking** - How far along am I on the current task?
- **Blockers** - Are any tasks blocked or stalled?
- **Token budget** - Am I staying within daily limits?

When issues are detected, concise alerts are sent via Telegram (or configured channel).

## Features

### 🤖 AI-Callable Tools

The plugin provides 5 tools that the AI can call at any time:

1. **`check_calendar_adherence`** - Compare current work to Google Calendar schedule
2. **`verify_task_outputs`** - Check if completed tasks have documented deliverables
3. **`calculate_progress`** - Calculate percentage complete based on time estimates
4. **`get_blockers`** - Find all blocked (🔴) or stalled tasks
5. **`check_token_budget`** - Check current token usage vs daily budget

### 🔄 Background Monitoring

Runs in-process (not as a cron job) every N minutes to:

1. Check Google Calendar for current scheduled task
2. Verify markdown calendar shows active progress
3. Check token usage against budget
4. Look for blocked or stalled tasks
5. Send brief alert if something needs attention

**Alert only when important** - respects quiet hours and avoids spam.

### 📊 Alert Format

Alerts are kept concise (2-3 lines max):

```
⏰ Currently: Domain analysis for Merchant OS
📊 Tokens: 8,200/100,000 (8%)
✅ Task complete - outputs ready for review
```

Or when there's an issue:

```
🔴 Code review blocked - need repo access
📊 Tokens: 3,100/100,000 (3%)
```

## Configuration

Edit `openclaw.plugin.json` config section or use OpenClaw's plugin config UI:

| Setting | Default | Description |
|---------|---------|-------------|
| `checkInterval` | `30` | Minutes between background checks |
| `calendarEmail` | `cuhnowts@gmail.com` | Google Calendar account to check |
| `markdownPath` | `projects/clawdbot/calendar` | Path to markdown calendar files |
| `alertChannel` | `telegram` | Where to send alerts |
| `quietHoursStart` | `21:00` | Don't alert after this time |
| `quietHoursEnd` | `07:30` | Don't alert before this time |
| `tokenBudgetDaily` | `100000` | Daily token limit |
| `alertThreshold` | `80` | Alert when exceeding this % of budget |

## Usage

### Automatic Monitoring

Once enabled, the plugin automatically:

- Starts monitoring when the session begins
- Runs checks every N minutes
- Sends alerts when needed
- Respects quiet hours (no alerts 9pm-7:30am by default)

### Manual Commands

Check monitor status:
```
/heartbeat-status
```

Trigger immediate check:
```
/heartbeat-check
```

### AI Tools

The AI can call these tools in conversation:

```typescript
// Check if working on scheduled task
const result = await check_calendar_adherence();
// { onTask: true, currentTask: "...", message: "..." }

// Find all blockers
const blockers = await get_blockers();
// { blockers: [...], count: 2, message: "..." }

// Check token budget
const budget = await check_token_budget();
// { usage: 8200, budget: 100000, percentage: 8, ... }
```

## How It Works

### Calendar Checking

1. Fetches current Google Calendar event via `gog` CLI
2. Reads today's markdown calendar file
3. Finds current shift section (Workday/Evening/Sleeping)
4. Locates in-progress task (🟡) or started task (⏳)
5. Compares calendar event to markdown task

### Task Output Verification

1. Scans markdown calendar for completed tasks (✅)
2. Checks if task has:
   - File path in backticks: `` `path/to/file.md` ``
   - Markdown link: `[output](path/to/file.md)`
   - "Output:" or "Deliverable:" label
3. Verifies file actually exists if path is specified
4. Reports missing outputs

### Progress Calculation

1. Looks for time estimates in task (e.g., "2h", "90m", "1.5h")
2. Finds task start time ("Started: HH:MM")
3. Calculates elapsed time
4. Returns percentage: `(actual / estimated) * 100`

### Blocker Detection

Searches for:
- 🔴 emoji in markdown calendar (blocked tasks)
- "stalled" keyword with 🟡 emoji
- Blocked tasks in PROJECT.md files
- Extracts reason from same line or next line

### Token Budget Tracking

1. Gets session status from OpenClaw
2. Compares total tokens to configured daily budget
3. Returns usage percentage and over-budget flag
4. Uses emoji indicators: 🟢 (&lt;80%), 🟡 (80-100%), 🔴 (&gt;100%)

## Alert Logic

An alert is sent when:

- **Blocker found** (🔴) - Always alert (critical)
- **Off-task** - Calendar says one thing, doing another
- **Over threshold** - Token usage ≥ alertThreshold%
- **Over budget** - Token usage &gt; 100% of daily budget

**Alert suppression:**
- During quiet hours (21:00 - 07:30 by default)
- Within 2 hours of last alert (unless critical)
- Within 30 minutes of last alert (for critical issues)

## File Structure

```
clawdbot-heartbeat/
├── openclaw.plugin.json    # Plugin manifest & config
├── index.ts                # Main entry point & registration
├── tools/
│   └── heartbeat-tools.ts  # 5 AI-callable tools
├── services/
│   └── monitor.ts          # Background monitoring service
└── README.md               # This file
```

## Dependencies

- **Google Calendar CLI (`gog`)** - For fetching calendar events
- **Markdown calendar files** - Daily task tracking (YYYY-MM-DD.md format)
- **OpenClaw session API** - For token usage stats
- **Message API** - For sending alerts

## Integration with HEARTBEAT.md

This plugin implements the workflow documented in `~/clawd/HEARTBEAT.md`:

1. ✅ Check calendar (Google + markdown)
2. ✅ Monitor token usage
3. ✅ Surface alerts (blockers, progress)
4. ✅ Respect quiet hours
5. ✅ Keep alerts concise (2-3 lines max)

The plugin automates the manual heartbeat checklist, running checks proactively and alerting only when needed.

## Debugging

Enable verbose logging:
```bash
export DEBUG=heartbeat:*
```

View monitor state:
```
/heartbeat-status
```

Check logs:
```bash
tail -f ~/.openclaw/logs/plugins/clawdbot-heartbeat.log
```

## Development

### Testing Individual Tools

```typescript
import { tools } from './tools/heartbeat-tools';

const ctx = {
  config: { ... },
  workspace: '/path/to/workspace',
  sessionStatus: { totalTokens: 8200 }
};

const result = await tools.check_calendar_adherence(ctx);
console.log(result);
```

### Testing Background Monitor

```typescript
import { performCheck, startMonitor } from './services/monitor';

// Run one check
const result = await performCheck(ctx);

// Start monitoring
const stop = startMonitor(ctx);
// ... later ...
stop();
```

## Roadmap

- [ ] **Historical tracking** - Log checks to JSON for analysis
- [ ] **Smart scheduling** - Adjust check frequency based on activity
- [ ] **Predictive alerts** - "You're 120% over estimate, task will likely overrun"
- [ ] **Multi-calendar support** - Check multiple Google accounts
- [ ] **Slack/Discord support** - Additional alert channels
- [ ] **Weekly summaries** - End-of-week report on adherence & budget

## License

MIT - Part of the Clawdbot plugin ecosystem

---

**Questions?** Check `~/clawd/HEARTBEAT.md` for the heartbeat workflow this plugin implements.
