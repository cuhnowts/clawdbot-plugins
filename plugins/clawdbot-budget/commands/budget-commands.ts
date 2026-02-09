import { UsageTracker } from '../services/tracker';

export interface CommandContext {
  config: Record<string, any>;
  workspacePath: string;
  reply: (message: string) => Promise<void>;
}

let tracker: UsageTracker | null = null;

function getTracker(context: CommandContext): UsageTracker {
  if (!tracker) {
    tracker = new UsageTracker(
      context.workspacePath,
      context.config.trackingPath || 'projects/clawdbot/metrics',
      context.config.dailyBudget || 100000,
      context.config.weeklyBudget || 700000,
      context.config.monthlyBudget || 3000000
    );
  }
  return tracker;
}

/**
 * /tokens - Show token usage summary
 */
export async function tokensCommand(context: CommandContext, args: string[]): Promise<void> {
  try {
    const period = (args[0] as 'today' | 'week' | 'month') || 'today';
    
    if (!['today', 'week', 'month'].includes(period)) {
      await context.reply('Usage: /tokens [today|week|month]');
      return;
    }

    const tracker = getTracker(context);
    const stats = await tracker.getUsage(period);

    const lines = [
      `📊 **Token Usage - ${period.toUpperCase()}**`,
      '',
      `**Total:** ${stats.totalTokens.toLocaleString()} tokens`,
      `  • Input: ${stats.inputTokens.toLocaleString()}`,
      `  • Output: ${stats.outputTokens.toLocaleString()}`,
      `  • Cost: $${stats.estimatedCost.toFixed(2)}`,
      '',
    ];

    // Provider breakdown
    if (Object.keys(stats.byProvider).length > 0) {
      lines.push('**By Provider:**');
      for (const [provider, tokens] of Object.entries(stats.byProvider).sort((a, b) => b[1] - a[1])) {
        const pct = ((tokens / stats.totalTokens) * 100).toFixed(1);
        const emoji = provider === 'google' ? '🔷' : provider === 'anthropic' ? '🟣' : '⚪';
        lines.push(`  ${emoji} ${provider}: ${tokens.toLocaleString()} (${pct}%)`);
      }
      lines.push('');
    }

    // Model breakdown (top 5)
    if (Object.keys(stats.byModel).length > 0) {
      lines.push('**Top Models:**');
      const topModels = Object.entries(stats.byModel)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);
      
      for (const [model, tokens] of topModels) {
        const pct = ((tokens / stats.totalTokens) * 100).toFixed(1);
        lines.push(`  • ${model}: ${tokens.toLocaleString()} (${pct}%)`);
      }
      lines.push('');
    }

    // Project breakdown
    if (Object.keys(stats.byProject).length > 0) {
      lines.push('**By Project:**');
      for (const [project, tokens] of Object.entries(stats.byProject).sort((a, b) => b[1] - a[1])) {
        const pct = ((tokens / stats.totalTokens) * 100).toFixed(1);
        lines.push(`  • ${project}: ${tokens.toLocaleString()} (${pct}%)`);
      }
    }

    await context.reply(lines.join('\n'));
  } catch (error) {
    await context.reply(`❌ Error: ${error.message}`);
  }
}

/**
 * /budget - Show budget status
 */
export async function budgetCommand(context: CommandContext, args: string[]): Promise<void> {
  try {
    const tracker = getTracker(context);
    const status = await tracker.checkBudget();

    const alertEmoji = {
      green: '🟢',
      yellow: '🟡',
      red: '🔴',
    }[status.alertLevel];

    const lines = [
      `${alertEmoji} **Budget Status**`,
      '',
      '**Daily:**',
      `  ${formatBudgetBar(status.daily.percentage)}`,
      `  ${status.daily.used.toLocaleString()} / ${status.daily.limit.toLocaleString()} tokens (${status.daily.percentage.toFixed(1)}%)`,
      `  Remaining: ${status.daily.remaining.toLocaleString()}`,
      '',
      '**Weekly:**',
      `  ${formatBudgetBar(status.weekly.percentage)}`,
      `  ${status.weekly.used.toLocaleString()} / ${status.weekly.limit.toLocaleString()} tokens (${status.weekly.percentage.toFixed(1)}%)`,
      `  Remaining: ${status.weekly.remaining.toLocaleString()}`,
      '',
      '**Monthly:**',
      `  ${formatBudgetBar(status.monthly.percentage)}`,
      `  ${status.monthly.used.toLocaleString()} / ${status.monthly.limit.toLocaleString()} tokens (${status.monthly.percentage.toFixed(1)}%)`,
      `  Remaining: ${status.monthly.remaining.toLocaleString()}`,
    ];

    if (status.isOverBudget) {
      lines.push('', '⚠️  **OVER BUDGET**');
      lines.push('Consider:');
      lines.push('  • Using Gemini Flash for research/summaries');
      lines.push('  • Deferring non-urgent tasks');
      lines.push('  • Reviewing token usage with /tokens');
    } else if (status.alertLevel === 'yellow') {
      lines.push('', '💡 Approaching budget limit. Monitor usage closely.');
    } else {
      lines.push('', '✅ Token usage is healthy.');
    }

    await context.reply(lines.join('\n'));
  } catch (error) {
    await context.reply(`❌ Error: ${error.message}`);
  }
}

/**
 * Format a progress bar for budget visualization
 */
function formatBudgetBar(percentage: number): string {
  const barLength = 20;
  const filled = Math.min(Math.round((percentage / 100) * barLength), barLength);
  const empty = barLength - filled;

  const bar = '█'.repeat(filled) + '░'.repeat(empty);
  
  let color = '🟢';
  if (percentage >= 100) color = '🔴';
  else if (percentage >= 80) color = '🟡';

  return `${color} [${bar}]`;
}

// Export command definitions
export const commands = [
  {
    name: 'tokens',
    description: 'Show token usage summary (today/week/month)',
    usage: '/tokens [today|week|month]',
    handler: tokensCommand,
  },
  {
    name: 'budget',
    description: 'Show budget status and remaining allocation',
    usage: '/budget',
    handler: budgetCommand,
  },
];
