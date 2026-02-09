# Quick Installation Guide

## 1. Enable the Plugin

Add to `~/.openclaw/openclaw.json`:

```json
{
  "plugins": {
    "load": {
      "paths": [
        "~/clawd/clawdbot-plugins/plugins"
      ]
    },
    "entries": {
      "clawdbot-calendar": {
        "enabled": true,
        "config": {
          "googleEmail": "cuhnowts@gmail.com",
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

## 2. Verify gog CLI

```bash
# Check if gog is installed
which gog

# Test authentication
gog calendar list --date $(date +%Y-%m-%d)
```

## 3. Restart OpenClaw

```bash
openclaw gateway restart
```

## 4. Test the Plugin

In chat:
```
/calendar
/task
"What should I be working on right now?"
```

## 5. First Task Log

```
log_task_completion(
  task: "Set up calendar plugin",
  outputs: "Plugin installed and working",
  notes: "Ready to track tasks!"
)
```

Check the markdown file:
```bash
cat ~/clawd/projects/clawdbot/calendar/$(date +%Y-%m-%d).md
```

Done! 🎉
