# Clawdbot Budget Plugin

Token usage tracking and budget management for OpenClaw.

## Overview

This plugin helps you monitor and control token consumption across all AI providers, optimize model routing, and stay within budget limits. It tracks usage by provider, model, project, and time shift, providing detailed analytics and cost estimates.

## Features

- **📊 Usage Tracking** - Log and analyze token consumption
- **💰 Budget Management** - Set daily/weekly/monthly limits
- **🚨 Smart Alerts** - Get notified when approaching budget limits
- **💡 Optimization** - AI-powered suggestions for reducing costs
- **📈 Analytics** - Detailed breakdowns by project, model, shift
- **🔄 Background Monitoring** - Automatic hourly budget checks

## Installation

```bash
cd ~/clawd/clawdbot-plugins/plugins/clawdbot-budget

# Link to OpenClaw extensions
ln -s $(pwd) ~/.openclaw/extensions/clawdbot-budget

# Enable the plugin
openclaw plugins enable clawdbot-budget
```

## Configuration

Edit your OpenClaw config or use environment variables:

```json
{
  "plugins": {
    "clawdbot-budget": {
      "dailyBudget": 100000,
      "weeklyBudget": 700000,
      "monthlyBudget": 3000000,
      "alertThreshold": 80,
      "trackingPath": "projects/clawdbot/metrics",
      "telegramAlerts": true,
      "checkIntervalMinutes": 60
    }
  }
}
```

### Configuration Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `dailyBudget` | number | 100000 | Daily token limit |
| `weeklyBudget` | number | 700000 | Weekly token limit |
| `monthlyBudget` | number | 3000000 | Monthly token limit |
| `alertThreshold` | number | 80 | Alert when usage exceeds this % (0-100) |
| `trackingPath` | string | `projects/clawdbot/metrics` | Path to usage logs |
| `telegramAlerts` | boolean | true | Send alerts to Telegram |
| `checkIntervalMinutes` | number | 60 | Background check frequency |

## AI Tools

The plugin provides these tools that AI can call:

### `get_token_usage`

Get usage statistics for a time period.

```typescript
get_token_usage({ period: 'today' | 'week' | 'month' })
```

**Returns:** Formatted report with total tokens, breakdown by provider/model/project/shift, and cost estimates.

**Example:**
```
📊 Token Usage - TODAY

Total: 45,230 tokens
  Input: 32,100
  Output: 13,130
  Est. Cost: $1.85

By Provider:
  anthropic: 30,200 (66.8%)
  google: 15,030 (33.2%)

By Model:
  claude-sonnet-4: 25,100 (55.5%)
  gemini-2.0-flash: 15,030 (33.2%)
  claude-haiku-4: 5,100 (11.3%)
```

### `log_tokens`

Record token usage for a task.

```typescript
log_tokens({
  model: string,
  provider: 'anthropic' | 'google' | 'openai' | 'other',
  inputTokens: number,
  outputTokens: number,
  project?: string,
  task?: string
})
```

**Example:**
```typescript
log_tokens({
  model: 'claude-sonnet-4',
  provider: 'anthropic',
  inputTokens: 5000,
  outputTokens: 2000,
  project: 'merchant-os',
  task: 'API design review'
})
// Returns: ✅ Logged 7,000 tokens (claude-sonnet-4)
```

### `check_budget`

Check current usage against budget limits.

```typescript
check_budget()
```

**Returns:** Status for daily/weekly/monthly budgets with usage percentage, remaining tokens, and alert level.

**Example:**
```
🟡 Budget Status - YELLOW

Daily:
  Used: 85,340 / 100,000 tokens
  Progress: 85.3%
  Remaining: 14,660

Weekly:
  Used: 520,100 / 700,000 tokens
  Progress: 74.3%
  Remaining: 179,900

Monthly:
  Used: 2,150,000 / 3,000,000 tokens
  Progress: 71.7%
  Remaining: 850,000

💡 Approaching budget limit. Monitor usage closely.
```

### `suggest_optimization`

Get AI-powered optimization suggestions.

```typescript
suggest_optimization()
```

**Returns:** List of actionable recommendations based on usage patterns.

**Example:**
```
💡 Usage Optimization Suggestions

• 🔄 67.2% of usage is Anthropic (paid). Consider routing more tasks to Gemini Flash (free) for research, summaries, and monitoring.
• 💰 Opus usage is 15.3%. Reserve Opus for critical decisions only; use Sonnet for most tasks.
• ✅ Token usage is well-optimized! Keep up the efficient model routing.
```

### `get_cost_breakdown`

Get detailed cost analysis.

```typescript
get_cost_breakdown()
```

**Returns:** Monthly cost breakdown by project, model, and time shift.

**Example:**
```
💰 Cost Breakdown (This Month)

Total Estimated Cost: $42.35

By Project:
  merchant-os: $18.50 (43.7%)
  scrooge-books: $15.20 (35.9%)
  clawdbot: $5.65 (13.3%)
  planning: $3.00 (7.1%)

By Model:
  claude-sonnet-4: $28.40 (67.1%)
  gemini-1.5-pro: $8.25 (19.5%)
  claude-opus-4: $5.70 (13.4%)
```

## Slash Commands

### `/tokens [period]`

Show token usage summary.

```bash
/tokens              # Today's usage (default)
/tokens today        # Today's usage
/tokens week         # This week's usage
/tokens month        # This month's usage
```

### `/budget`

Show current budget status with visual progress bars.

```bash
/budget
```

## Background Monitoring

The plugin runs automatic checks every hour (configurable) and sends Telegram alerts when:

- Usage exceeds the alert threshold (default: 80%)
- Any budget limit (daily/weekly/monthly) is exceeded
- Cooldown period has passed (4 hours between alerts)

**Alert Example:**
```
⚠️  Budget Alert

Daily: 87.5% (87,500 / 100,000)
Weekly: 82.3% (576,100 / 700,000)

💡 Suggestions:
  • Use Gemini Flash for research/summaries (free)
  • Defer non-urgent tasks
  • Run /tokens to see usage breakdown
```

## Usage Logs

Logs are stored in JSONL format (one JSON object per line) at:

```
<trackingPath>/YYYY/MM/YYYY-MM-DD-usage.jsonl
```

**Default location:**
```
projects/clawdbot/metrics/2026/02/2026-02-08-usage.jsonl
```

**Log entry format:**
```json
{
  "timestamp": "2026-02-08T19:30:45.123Z",
  "model": "claude-sonnet-4",
  "provider": "anthropic",
  "inputTokens": 5000,
  "outputTokens": 2000,
  "totalTokens": 7000,
  "project": "merchant-os",
  "task": "API design",
  "shift": "evening",
  "costEstimate": 0.045
}
```

## Budget Guidelines

Based on the [Token Budget System](~/clawd/projects/clawdbot/metrics/TOKEN_BUDGET_SYSTEM.md):

### Conservative Budget (Default)
- **Daily:** 100,000 tokens (~$1.50/day)
- **Weekly:** 700,000 tokens (~$10.50/week)
- **Monthly:** 3,000,000 tokens (~$45/month)

### Shift Allocation (Daily)
- **Workday** (7:30am-5pm): 60,000 tokens (60%)
- **Evening** (5pm-9pm): 30,000 tokens (30%)
- **Sleeping** (9pm-7:30am): 10,000 tokens (10%)

### Project Allocation (Weekly)
- **Merchant OS:** 280,000 tokens (40%)
- **Scrooge Books:** 280,000 tokens (40%)
- **Clawdbot:** 70,000 tokens (10%)
- **Planning/Admin:** 70,000 tokens (10%)

### Alert Levels

| Level | Range | Description |
|-------|-------|-------------|
| 🟢 Green | 0-80% | Healthy usage |
| 🟡 Yellow | 80-100% | Approaching limit, watch closely |
| 🔴 Red | >100% | Over budget, optimize immediately |

## Model Routing Strategy

**Maximize free tier:**

1. **Gemini Flash (FREE)** - Research, summaries, status updates, monitoring
2. **Gemini Pro** - Complex research, multi-step analysis
3. **Sonnet (PAID)** - Building, coding, decision-making
4. **Opus (PAID)** - Critical reviews, complex architecture (use sparingly)

**Goal:** 80% of work on free tier (Gemini Flash), reserve paid models for quality-critical tasks.

## API

### TypeScript

```typescript
import { UsageTracker } from './services/tracker';

const tracker = new UsageTracker(
  workspacePath,
  'projects/clawdbot/metrics',
  100000,  // daily
  700000,  // weekly
  3000000  // monthly
);

// Log usage
await tracker.logTokens({
  model: 'claude-sonnet-4',
  provider: 'anthropic',
  inputTokens: 5000,
  outputTokens: 2000,
  project: 'merchant-os',
});

// Get stats
const stats = await tracker.getUsage('today');
console.log(`Total: ${stats.totalTokens} tokens`);

// Check budget
const status = await tracker.checkBudget();
console.log(`Daily: ${status.daily.percentage}%`);

// Get suggestions
const suggestions = await tracker.suggestOptimization();
console.log(suggestions.join('\n'));
```

## Development

### File Structure

```
clawdbot-budget/
├── index.ts                    # Main entry point
├── openclaw.plugin.json        # Plugin manifest
├── services/
│   └── tracker.ts              # Usage tracking service
├── tools/
│   └── budget-tools.ts         # AI-callable tools
├── commands/
│   └── budget-commands.ts      # Slash commands
└── README.md                   # This file
```

### Testing

```bash
# Test tools
node -e "
  const { tools } = require('./tools/budget-tools.ts');
  const context = {
    config: { trackingPath: 'test-metrics' },
    workspacePath: process.cwd()
  };
  tools[0].handler(context, { period: 'today' }).then(console.log);
"

# Test commands
/tokens today
/budget
```

### Debugging

Enable debug logging:

```bash
export DEBUG=clawdbot-budget:*
openclaw start
```

## Troubleshooting

### No usage data showing

- Check that logs exist: `ls -la ~/clawd/projects/clawdbot/metrics/`
- Verify tracking path in config
- Ensure plugin has filesystem write permissions

### Alerts not sending

- Verify `telegramAlerts: true` in config
- Check that Telegram integration is configured
- Alerts have 4-hour cooldown to avoid spam

### Wrong cost estimates

- Cost calculations use standard API pricing
- Your actual costs may vary based on subscription plans
- Update pricing in `services/tracker.ts` if needed

## Roadmap

- [ ] Parse session transcripts for automatic token logging
- [ ] Weekly/monthly usage reports via email
- [ ] Budget forecasting based on trends
- [ ] Integration with billing APIs for actual costs
- [ ] Dashboard visualization (v2.0)
- [ ] Per-user budget limits for shared instances

## License

MIT

## Author

John - Part of the Clawdbot optimization project

## Related

- [Token Budget System](~/clawd/projects/clawdbot/metrics/TOKEN_BUDGET_SYSTEM.md)
- [Clawdbot Plugins](../../README.md)
- [OpenClaw Documentation](https://openclaw.dev/docs)
