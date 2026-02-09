# Usage Examples

Quick examples of how to use the clawdbot-budget plugin.

## Installation

```bash
cd ~/clawd/clawdbot-plugins/plugins/clawdbot-budget

# Link to OpenClaw
ln -s $(pwd) ~/.openclaw/extensions/clawdbot-budget

# Enable plugin
openclaw plugins enable clawdbot-budget

# Restart OpenClaw to load the plugin
openclaw restart
```

## AI Tool Examples

### Check Today's Usage

When AI asks or you request usage info:

```
"Show me today's token usage"
```

AI will call:
```typescript
get_token_usage({ period: 'today' })
```

### Log Tokens After a Task

When AI completes work:

```
"Log the tokens for that Merchant OS API design work"
```

AI will call:
```typescript
log_tokens({
  model: 'claude-sonnet-4',
  provider: 'anthropic',
  inputTokens: 5000,
  outputTokens: 2000,
  project: 'merchant-os',
  task: 'API design review'
})
```

### Check Budget Status

```
"Am I over budget this week?"
```

AI will call:
```typescript
check_budget()
```

### Get Optimization Tips

```
"How can I optimize my token usage?"
```

AI will call:
```typescript
suggest_optimization()
```

### Monthly Cost Analysis

```
"Show me where I'm spending the most on tokens this month"
```

AI will call:
```typescript
get_cost_breakdown()
```

## Slash Commands

### View Usage

```bash
# Today's usage
/tokens

# This week
/tokens week

# This month
/tokens month
```

### Check Budget

```bash
/budget
```

Output example:
```
🟢 Budget Status

Daily:
  🟢 [████████████░░░░░░░░]
  45,230 / 100,000 tokens (45.2%)
  Remaining: 54,770

Weekly:
  🟡 [██████████████████░░]
  580,500 / 700,000 tokens (82.9%)
  Remaining: 119,500

Monthly:
  🟢 [████████████████░░░░]
  2,150,000 / 3,000,000 tokens (71.7%)
  Remaining: 850,000

💡 Approaching budget limit. Monitor usage closely.
```

## Programmatic Usage

### Direct API

```typescript
import { UsageTracker } from './services/tracker';

const tracker = new UsageTracker(
  '/path/to/workspace',
  'projects/clawdbot/metrics',
  100000,  // daily budget
  700000,  // weekly budget
  3000000  // monthly budget
);

// Log usage
await tracker.logTokens({
  model: 'claude-sonnet-4',
  provider: 'anthropic',
  inputTokens: 5000,
  outputTokens: 2000,
  project: 'merchant-os',
  task: 'API design'
});

// Get today's stats
const stats = await tracker.getUsage('today');
console.log(`Used ${stats.totalTokens} tokens today`);
console.log(`Cost estimate: $${stats.estimatedCost.toFixed(2)}`);

// Check budget
const budget = await tracker.checkBudget();
if (budget.isOverBudget) {
  console.log('⚠️  Over budget!');
}

// Get suggestions
const suggestions = await tracker.suggestOptimization();
suggestions.forEach(s => console.log(s));
```

## Common Workflows

### Morning Check

```bash
/budget
/tokens today
```

### After Major Task

```
"Log the tokens we just used for that Scrooge Books audit feature:
- Model: Claude Sonnet
- Input: 12,000 tokens
- Output: 8,500 tokens
- Project: scrooge-books"
```

### Weekly Review

```bash
/tokens week
```

Then ask AI:
```
"Analyze this week's usage and suggest optimizations"
```

### Before Starting Expensive Task

```
"Check if I have budget for a large Opus review session (estimated 50k tokens)"
```

AI will check budget and advise.

## Background Monitoring

The plugin automatically checks usage every hour and alerts you via Telegram when:

- Usage exceeds 80% (configurable) of any budget
- You go over budget
- 4+ hours have passed since last alert (cooldown)

You don't need to do anything - it runs in the background!

## Integration with Calendar

When planning tasks in your calendar:

```markdown
## Task: Merchant OS - Payment Gateway Review

- Model: Claude Sonnet
- Est. tokens: 25,000
- Budget check: ✅ Within daily limit
```

AI can check budget before committing to expensive tasks.

## Tips

### Optimize Token Usage

1. **Use Gemini Flash for research** - It's free!
   ```
   "Use Gemini Flash to research best practices for API rate limiting"
   ```

2. **Reserve Opus for critical decisions**
   ```
   "Use Sonnet for the initial implementation, then Opus for final architecture review"
   ```

3. **Batch similar requests**
   ```
   "Analyze all three API endpoints in one session instead of separately"
   ```

4. **Defer non-urgent tasks**
   ```
   "We're at 85% of daily budget. Let's defer the documentation update to tomorrow."
   ```

### Monitor Projects

Track which projects consume most tokens:

```bash
/tokens month
```

Look at "By Project" section to see distribution.

### Cost Awareness

Before starting a big project:

```
"What's our estimated cost per day this week? Can we afford a heavy coding sprint on Merchant OS?"
```

AI will check and advise.

## Troubleshooting

### "No usage data"

Make sure you're logging tokens:

```typescript
// After each AI task
log_tokens({
  model: 'claude-sonnet-4',
  provider: 'anthropic',
  inputTokens: response.usage.input_tokens,
  outputTokens: response.usage.output_tokens,
  project: currentProject
})
```

### "Alerts not coming"

Check config:
```json
{
  "telegramAlerts": true,  // Must be enabled
  "alertThreshold": 80     // Triggers at 80%
}
```

### "Cost estimates seem wrong"

Pricing is based on standard API rates. If you have custom pricing, update `services/tracker.ts`:

```typescript
const pricing = {
  'claude-sonnet-4': { input: 3, output: 15 },  // Adjust these
  // ...
};
```

## Next Steps

1. Run `/budget` to see current status
2. Enable background monitoring (automatic)
3. Log tokens after each major task
4. Review weekly usage trends
5. Optimize based on suggestions

Happy tracking! 📊
