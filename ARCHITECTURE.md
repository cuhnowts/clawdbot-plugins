# Clawdbot Plugins Architecture

## Overview

The Clawdbot plugin system provides modular, updatable functionality for AI assistant optimization through five core plugins.

## Plugin Architecture

### 1. clawdbot-calendar 🗓️
**Purpose:** Hybrid calendar management (Google Calendar + markdown)

**Responsibilities:**
- Sync Google Calendar events with markdown files
- Track task start/end times
- Verify schedule adherence
- Log task outputs and notes

**Key Tools:**
- `get_current_task` - What should I be working on?
- `log_task_completion` - Mark task done with outputs
- `verify_progress` - Check if on schedule

**Integrations:**
- **→ heartbeat:** Provides current task for monitoring
- **→ budget:** Task completion triggers token logging
- **→ projects:** Links tasks to PROJECT.md files

---

### 2. clawdbot-budget 💰
**Purpose:** Token usage tracking and cost optimization

**Responsibilities:**
- Track tokens by model, project, shift
- Monitor daily/weekly budgets
- Alert when approaching limits
- Suggest model routing optimizations

**Key Tools:**
- `get_token_usage` - Current usage stats
- `check_budget` - Within budget?
- `suggest_optimization` - Model routing tips

**Background Service:**
- Checks usage every hour
- Alerts at 80% of daily budget
- Sends Telegram notifications

**Integrations:**
- **← calendar:** Logs tokens per task
- **→ heartbeat:** Budget status in health checks
- **→ projects:** Token breakdown by project

---

### 3. clawdbot-projects 📊
**Purpose:** PROJECT.md file management and tracking

**Responsibilities:**
- Read/parse PROJECT.md files
- Track task completion status
- Manage deliverables folder
- Identify blockers across projects

**Key Tools:**
- `get_project_status` - Read PROJECT.md
- `update_task` - Mark task status
- `check_blockers` - Find stuck work

**Integrations:**
- **← calendar:** Tasks link to project files
- **← budget:** Token usage per project
- **→ memory:** Project context for recall

---

### 4. clawdbot-heartbeat ⏰
**Purpose:** Proactive status monitoring and alerts

**Responsibilities:**
- Check schedule adherence every 30 min
- Verify task outputs exist
- Monitor token budget
- Send brief status alerts

**Background Service (in-process):**
- Runs every 30 minutes
- Checks calendar vs reality
- Validates deliverables
- Alerts only when needed

**Key Tools:**
- `check_calendar_adherence` - On task?
- `verify_task_outputs` - Files exist?
- `calculate_progress` - % complete

**Integrations:**
- **← calendar:** Current task from schedule
- **← budget:** Token usage status
- **← projects:** Task completion status

---

### 5. clawdbot-memory 🧠
**Purpose:** Enhanced memory with auto-capture and smart recall

**Responsibilities:**
- Context-aware memory search
- Auto-capture important decisions
- Tag memories by project
- Link related memories

**Key Tools:**
- `smart_recall` - Better search than default
- `create_memory` - Save with tags
- `link_memories` - Connect related

**Hooks:**
- Auto-capture "Key Decisions"
- Auto-tag by project
- Conversation summarization

**Integrations:**
- **← projects:** Project context for tagging
- **← calendar:** Task context for memories
- **All plugins:** Captures cross-plugin decisions

---

## Data Flow

```
┌──────────────┐
│   Calendar   │──────────────────┐
└──────┬───────┘                  │
       │ current task             │
       ↓                          │
┌──────────────┐                  │
│  Heartbeat   │←─────────────────┤
└──────┬───────┘  budget status   │
       │ status check             │
       │                          │
       ↓                          │
┌──────────────┐                  │
│   Projects   │←─────────────────┤
└──────┬───────┘  task completion │
       │ deliverables             │
       ↓                          │
┌──────────────┐                  │
│    Budget    │←─────────────────┘
└──────┬───────┘  tokens per task
       │
       ↓
┌──────────────┐
│    Memory    │ (captures all)
└──────────────┘
```

## Configuration Strategy

### Shared Config Pattern
```json
{
  "plugins": {
    "entries": {
      "clawdbot-calendar": {
        "enabled": true,
        "config": {
          "googleEmail": "cuhnowts@gmail.com",
          "markdownPath": "projects/clawdbot/calendar"
        }
      },
      "clawdbot-budget": {
        "enabled": true,
        "config": {
          "dailyBudget": 100000,
          "trackingPath": "projects/clawdbot/metrics"
        }
      },
      "clawdbot-projects": {
        "enabled": true,
        "config": {
          "projectsPath": "projects/"
        }
      },
      "clawdbot-heartbeat": {
        "enabled": true,
        "config": {
          "checkInterval": 30,
          "quietHours": { "start": "21:00", "end": "07:30" }
        }
      },
      "clawdbot-memory": {
        "enabled": true,
        "config": {
          "autoCapture": true,
          "projectTags": true
        }
      }
    }
  }
}
```

## Plugin Independence

Each plugin:
- ✅ **Self-contained** - Can run independently
- ✅ **No hard dependencies** - Gracefully degrades if others disabled
- ✅ **Clear interfaces** - Well-defined tool signatures
- ✅ **Config-driven** - Behavior controlled via config
- ✅ **Version tracked** - Git for change management

## Deployment Strategy

### Development
1. Build plugins in workspace: `~/clawd/.openclaw/extensions/`
2. Test individually
3. Test integration
4. Commit to Git

### Production
1. Link from Git repo: `ln -s ~/clawd/clawdbot-plugins/plugins/* ~/.openclaw/extensions/`
2. Enable in config
3. Restart Gateway
4. Monitor logs

### Updates
1. Edit plugin in repo
2. Commit changes
3. Restart Gateway (hot-reload)
4. Verify functionality

## Future Enhancements (v2.0)

### Dashboard Visualization
- Real-time token usage graphs
- Calendar view with progress bars
- Project status dashboard
- Memory network visualization

### Advanced Features
- Predictive alerts (ML-based)
- Auto-optimization (model routing)
- Cross-project analytics
- Team collaboration features

---

**This architecture ensures modularity, maintainability, and clear separation of concerns while enabling powerful integrations.**
