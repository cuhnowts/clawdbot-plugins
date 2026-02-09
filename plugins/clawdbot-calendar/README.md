# Clawdbot Calendar Plugin

Hybrid calendar management system for OpenClaw that integrates **Google Calendar** with **markdown-based task logging**. Designed to help AI agents (and humans) maintain focus, track progress, and verify task adherence.

## Features

✅ **Current Task Detection** - Know what you should be working on right now  
✅ **Task Completion Logging** - Document outputs and learnings in markdown  
✅ **Calendar Event Creation** - Add time blocks with project color coding  
✅ **Progress Verification** - Check if work matches scheduled tasks  
✅ **Calendar Sync** - Keep Google Calendar and markdown logs in sync  
✅ **Slash Commands** - Quick access to schedule and current task  

## Installation

### 1. Install the Plugin

```bash
# Copy to OpenClaw extensions directory
cp -r ~/clawd/clawdbot-plugins/plugins/clawdbot-calendar \
      ~/.openclaw/extensions/
```

### 2. Install gog CLI

The plugin uses [gog](https://github.com/your-gog-cli) for Google Calendar integration:

```bash
npm install -g gog-cli

# Authenticate with Google
gog auth login
```

### 3. Configure the Plugin

Add to `~/.openclaw/openclaw.json`:

```json
{
  "plugins": {
    "entries": {
      "clawdbot-calendar": {
        "enabled": true,
        "config": {
          "googleEmail": "your-email@gmail.com",
          "markdownPath": "projects/clawdbot/calendar",
          "colorScheme": {
            "merchant-os": 9,
            "scrooge-books": 10,
            "clawdbot": 5
          }
        }
      }
    }
  }
}
```

### 4. Restart OpenClaw

```bash
openclaw gateway restart
```

## Usage

### AI-Callable Tools

#### `get_current_task`

Get the scheduled task for right now:

```typescript
// In chat: "What should I be working on?"
{
  success: true,
  current: {
    date: "2026-02-08",
    startTime: "14:00",
    endTime: "15:00",
    summary: "Build calendar plugin"
  },
  message: "Current task: Build calendar plugin (14:00 - 15:00)"
}
```

#### `log_task_completion`

Mark a task complete with outputs:

```typescript
// In chat: "Log completion of calendar plugin build"
{
  task: "Build calendar plugin",
  outputs: "- Created all plugin files\n- Added 5 tools and 2 commands\n- Wrote documentation",
  notes: "Used gog CLI for Google Calendar integration. Works great!"
}
```

This creates/updates `projects/clawdbot/calendar/2026-02-08.md`:

```markdown
## ✅ Build calendar plugin - 14:32:15

**Outputs:**
- Created all plugin files
- Added 5 tools and 2 commands
- Wrote documentation

**Notes:**
Works great! Used gog CLI for Google Calendar integration.

---
```

#### `create_calendar_event`

Add a new time block:

```typescript
// In chat: "Block 3pm-4pm tomorrow for testing"
{
  summary: "Test calendar plugin",
  date: "2026-02-09",
  startTime: "15:00",
  endTime: "16:00",
  project: "clawdbot"  // Uses color from colorScheme
}
```

#### `verify_progress`

Check if you're on track:

```typescript
// In chat: "Am I working on the right thing?"
{
  currentActivity: "Writing documentation"
}

// Response:
{
  success: true,
  onTrack: true,
  scheduledTask: "Build calendar plugin",
  message: "✅ On track with scheduled task"
}
```

#### `sync_calendars`

Sync Google Calendar to markdown:

```typescript
// In chat: "Sync today's calendar"
{
  date: "2026-02-08",
  mode: "google-to-markdown"
}
```

Creates `projects/clawdbot/calendar/2026-02-08.md` with all events.

### Slash Commands

#### `/calendar`

Show today's schedule:

```
/calendar

📅 **Today's Schedule**

🕐 **09:00 - 10:00**: Morning standup
🕐 **10:00 - 12:00**: Merchant OS development
🕐 **14:00 - 15:00**: Build calendar plugin
🕐 **15:00 - 16:00**: Code review
```

#### `/task`

Show current task:

```
/task

⏰ **Current Task** (14:32)

📌 Build calendar plugin
🕐 14:00 - 15:00

_Use `log_task_completion` tool to mark complete_
```

## Configuration

### Plugin Config Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `googleEmail` | string | `cuhnowts@gmail.com` | Gmail account for calendar access |
| `markdownPath` | string | `projects/clawdbot/calendar` | Path to markdown log files |
| `colorScheme` | object | See below | Project name → color ID mapping |

### Color Scheme

Google Calendar color IDs for visual organization:

```json
{
  "merchant-os": 9,      // Blue
  "scrooge-books": 10,   // Green
  "clawdbot": 5,         // Yellow
  "personal": 1,         // Lavender
  "meetings": 11         // Red
}
```

[Full color reference](https://developers.google.com/calendar/api/v3/reference/colors)

## Architecture

```
clawdbot-calendar/
├── index.ts                      # Plugin entry point
├── openclaw.plugin.json          # Manifest
├── package.json                  # Dependencies
├── tools/
│   └── calendar-tools.ts         # AI tool implementations
├── commands/
│   └── calendar-commands.ts      # Slash command handlers
└── README.md                     # This file
```

### Data Flow

```
Google Calendar (source of truth)
    ↓ (via gog CLI)
Plugin Tools (get_current_task, sync_calendars)
    ↓
Markdown Logs (task completions, daily summaries)
    ↓
AI Context (remembers what you did)
```

## Use Cases

### 1. Morning Planning

```
Agent: "What's on my calendar today?"
/calendar

Agent: "What should I start with?"
get_current_task → "Morning standup at 9:00"
```

### 2. Task Completion

```
Agent: "I finished the database migration"
log_task_completion(
  task: "Database migration",
  outputs: "- Migrated 50k records\n- Updated schema\n- Tested rollback",
  notes: "Used zero-downtime migration strategy"
)
```

### 3. Focus Verification

```
Agent: "Am I supposed to be in a meeting right now?"
get_current_task → "No meeting. Current task: Code review (3-4pm)"

Agent: "I'm working on a new feature"
verify_progress(currentActivity: "Building new feature")
→ "⚠️ Off track. Should be doing: Code review"
```

### 4. Time Blocking

```
Agent: "Block tomorrow 2-5pm for deep work on auth system"
create_calendar_event(
  summary: "Deep work: Auth system",
  date: "2026-02-09",
  startTime: "14:00",
  endTime: "17:00",
  project: "merchant-os"
)
```

### 5. Daily Review

```
Agent: "Sync today's calendar to markdown"
sync_calendars(date: "2026-02-08")

# Creates projects/clawdbot/calendar/2026-02-08.md with:
# - Scheduled events (from Google Calendar)
# - Completed tasks (from log_task_completion calls)
# - Combined view of plan vs reality
```

## Integration with Other Plugins

### clawdbot-heartbeat

Heartbeat plugin can check calendar adherence:

```typescript
// In heartbeat check
const task = await getCurrentTask();
if (task.current) {
  // Remind about current scheduled task
  notify(`Current task: ${task.current.summary}`);
}
```

### clawdbot-projects

Link calendar tasks to PROJECT.md files:

```typescript
// When logging completion
log_task_completion({
  task: "Build auth module",
  outputs: "See merchant-os/deliverables/auth-v1/",
  notes: "Updated PROJECT.md with completion status"
});
```

### clawdbot-budget

Track time spent per project:

```typescript
// Calculate time from calendar events
const events = await syncCalendars({ mode: 'google-to-markdown' });
const merchantOsHours = events
  .filter(e => e.summary.includes('Merchant OS'))
  .reduce((total, e) => total + calculateDuration(e), 0);
```

## Development

### Adding New Tools

1. Add tool function to `tools/calendar-tools.ts`
2. Export and register in `index.ts`
3. Update this README with usage examples

### Testing

```bash
# Check gog CLI works
gog calendar list --date $(date +%Y-%m-%d)

# Test plugin load
openclaw gateway restart
openclaw logs | grep calendar

# Test tools in chat
"What's my current task?"
"/calendar"
```

### Debugging

Enable debug logging:

```json
{
  "plugins": {
    "entries": {
      "clawdbot-calendar": {
        "enabled": true,
        "debug": true
      }
    }
  }
}
```

## Roadmap

- [ ] **Markdown → Google Calendar sync** (create events from markdown)
- [ ] **Smart time estimates** (learn typical task durations)
- [ ] **Calendar analytics** (track adherence, completion rates)
- [ ] **Meeting notes integration** (auto-log meeting outputs)
- [ ] **Recurring task templates** (daily/weekly time blocks)
- [ ] **Multi-calendar support** (work vs personal calendars)

## Troubleshooting

### "gog command failed"

- Install gog: `npm install -g gog-cli`
- Authenticate: `gog auth login`
- Test: `gog calendar list`

### "No events returned"

- Check date format: YYYY-MM-DD
- Verify Google Calendar has events for that date
- Check gog authentication: `gog auth status`

### "Markdown file not created"

- Check `markdownPath` in config
- Ensure directory exists or plugin will create it
- Check file permissions

## License

MIT

## Author

Clawdbot Project - Built with ❤️ and ☕
