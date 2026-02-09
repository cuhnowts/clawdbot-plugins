# Quick Start Guide

Get the Heartbeat plugin running in 5 minutes.

## Prerequisites

- OpenClaw installed and running
- Google Calendar CLI (`gog`) installed and authenticated
- Telegram bot configured (or other message channel)
- Markdown calendar files in standard location

## Installation

```bash
cd ~/clawd/clawdbot-plugins/plugins/clawdbot-heartbeat

# Install dependencies
npm install

# Build TypeScript
npm run build
```

## Enable Plugin

```bash
# Enable in OpenClaw
openclaw plugin enable clawdbot-heartbeat

# Or add to config file
# ~/.openclaw/config.json:
{
  "plugins": {
    "enabled": ["clawdbot-heartbeat"]
  }
}
```

## Verify It's Working

```bash
# Check monitor status
/heartbeat-status

# Should show:
# {
#   "lastCheck": "2026-02-08T19:15:00Z",
#   "checksPerformed": 3,
#   "config": { ... }
# }
```

## Trigger Manual Check

```bash
/heartbeat-check

# Should return:
# {
#   "success": true,
#   "alertSent": false,
#   "message": "Check complete"
# }
```

## Test Alert Delivery

1. Mark a task as blocked in your calendar:
   ```markdown
   🔴 Test task - Need repo access
   ```

2. Wait for next check (or run `/heartbeat-check`)

3. You should receive Telegram alert:
   ```
   🔴 Test task blocked - Need repo access
   📊 Tokens: 3,100/100,000 (3%)
   ```

## Configuration

Default config is in `openclaw.plugin.json`. To customize:

```bash
# Edit config
nano ~/.openclaw/config.json

# Add plugin-specific settings:
{
  "plugins": {
    "clawdbot-heartbeat": {
      "checkInterval": 15,        # Check every 15 min
      "tokenBudgetDaily": 50000,  # Stricter budget
      "alertThreshold": 70        # Alert at 70%
    }
  }
}
```

## Troubleshooting

### "gog not found"

```bash
npm install -g google-cli
gog auth login
```

### "Calendar file not found"

Check markdown path in config matches your structure:

```bash
ls ~/clawd/projects/clawdbot/calendar/2026/02/2026-02-08.md
```

### "No alerts received"

1. Check quiet hours (default: no alerts 9pm-7:30am)
2. Verify Telegram bot token: `openclaw config get telegram.token`
3. Check plugin logs: `tail -f ~/.openclaw/logs/heartbeat.log`

## Test Checklist

- [ ] `/heartbeat-status` shows monitor is running
- [ ] `/heartbeat-check` completes successfully
- [ ] Blocked task triggers alert
- [ ] Token usage is tracked correctly
- [ ] Quiet hours are respected (no alerts 9pm-7:30am)
- [ ] Calendar adherence check works

## Next Steps

1. **Customize thresholds** - Tune `checkInterval` and `alertThreshold`
2. **Add PROJECT.md files** - Plugin will check for blockers
3. **Monitor for 24h** - Verify alerts are useful, not spammy
4. **Adjust quiet hours** - Set your preferred sleep schedule

## Getting Help

- Read full docs: [README.md](./README.md)
- Check examples: [EXAMPLE_CONFIG.md](./EXAMPLE_CONFIG.md)
- View changes: [CHANGELOG.md](./CHANGELOG.md)
- Build details: [BUILD_SUMMARY.md](./BUILD_SUMMARY.md)

---

**You're all set!** The plugin will now monitor your calendar adherence, token budget, and blockers every 30 minutes, alerting you only when something needs attention.
