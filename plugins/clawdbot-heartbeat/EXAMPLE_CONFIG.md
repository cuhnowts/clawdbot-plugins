# Example Configuration

## Basic Setup

Default configuration works out-of-the-box for most users:

```json
{
  "checkInterval": 30,
  "calendarEmail": "cuhnowts@gmail.com",
  "markdownPath": "projects/clawdbot/calendar",
  "alertChannel": "telegram",
  "quietHoursStart": "21:00",
  "quietHoursEnd": "07:30",
  "tokenBudgetDaily": 100000,
  "alertThreshold": 80
}
```

## Custom Configurations

### Frequent Monitoring (Every 15 Minutes)

```json
{
  "checkInterval": 15,
  "alertThreshold": 70
}
```

### Strict Budgeting

```json
{
  "tokenBudgetDaily": 50000,
  "alertThreshold": 60
}
```

### Different Quiet Hours (Night Owl)

```json
{
  "quietHoursStart": "02:00",
  "quietHoursEnd": "10:00"
}
```

### Multiple Calendar Accounts

Currently supports single account. For multiple accounts, run multiple instances with different configs.

### Discord Alerts

```json
{
  "alertChannel": "discord",
  "discordChannelId": "1234567890"
}
```

## Calendar Path Structure

The plugin expects markdown calendar files in this structure:

```
projects/clawdbot/calendar/
├── 2026/
│   ├── 02/
│   │   ├── 2026-02-08.md
│   │   ├── 2026-02-09.md
│   │   └── ...
│   └── 03/
│       └── ...
└── ...
```

Each file should contain shift sections:

```markdown
## Workday (7:30am - 5pm)

⏳ Domain analysis for Merchant OS - 2h
  Started: 09:15
  
🟡 Code review for Scrooge Books - 1h
  
## Evening (5pm - 9pm)

✅ Project planning - 30m
  Output: `docs/plan.md`
```

## Task Status Emojis

- ⏳ **Not started** - Scheduled but not begun
- 🟡 **In progress** - Currently working on
- ✅ **Complete** - Finished with outputs
- 🔴 **Blocked** - Stuck, needs intervention

## Google Calendar Integration

Requires `gog` CLI tool installed and configured:

```bash
# Install gog
npm install -g google-cli

# Authenticate
gog auth login

# Test
gog calendar events primary --from "2026-02-08T09:00:00Z" --to "2026-02-08T10:00:00Z"
```

## Troubleshooting

### "No calendar events found"

- Check `gog` is installed: `which gog`
- Verify authentication: `gog auth status`
- Check calendar email is correct

### "Markdown calendar not found"

- Verify `markdownPath` is correct
- Check file naming: `YYYY-MM-DD.md`
- Ensure files exist for current date

### "Token budget not updating"

- Check OpenClaw session API is accessible
- Verify plugin has `session:read` permission
- Check logs for API errors

### "Alerts not sending"

- Verify `alertChannel` is configured correctly
- Check quiet hours aren't blocking alerts
- Ensure plugin has `messaging:send` permission
- Check Telegram bot token is valid

## Advanced: Custom Alert Format

To customize alert formatting, edit `services/monitor.ts`:

```typescript
function formatAlert(data: {...}): string {
  // Your custom format here
  return `Custom format: ${data.currentTask}`;
}
```

Then rebuild:

```bash
npm run build
```
