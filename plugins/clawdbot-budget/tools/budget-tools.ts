import { UsageTracker } from '../services/tracker';

export interface PluginContext {
  config: Record<string, any>;
  workspacePath: string;
}

let tracker: UsageTracker | null = null;

function getTracker(context: PluginContext): UsageTracker {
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
 * Get token usage statistics for a time period
 */
export async function get_token_usage(
  context: PluginContext,
  args: { period: 'today' | 'week' | 'month' }
): Promise<string> {
  try {
    const tracker = getTracker(context);
    const stats = await tracker.getUsage(args.period);

    const output = [
      `📊 Token Usage - ${args.period.toUpperCase()}`,
      '',
      `**Total:** ${stats.totalTokens.toLocaleString()} tokens`,
      `  Input: ${stats.inputTokens.toLocaleString()}`,
      `  Output: ${stats.outputTokens.toLocaleString()}`,
      `  Est. Cost: $${stats.estimatedCost.toFixed(2)}`,
      '',
      '**By Provider:**',
    ];

    for (const [provider, tokens] of Object.entries(stats.byProvider).sort((a, b) => b[1] - a[1])) {
      const pct = ((tokens / stats.totalTokens) * 100).toFixed(1);
      output.push(`  ${provider}: ${tokens.toLocaleString()} (${pct}%)`);
    }

    output.push('', '**By Model:**');
    for (const [model, tokens] of Object.entries(stats.byModel).sort((a, b) => b[1] - a[1])) {
      const pct = ((tokens / stats.totalTokens) * 100).toFixed(1);
      output.push(`  ${model}: ${tokens.toLocaleString()} (${pct}%)`);
    }

    if (Object.keys(stats.byProject).length > 0) {
      output.push('', '**By Project:**');
      for (const [project, tokens] of Object.entries(stats.byProject).sort((a, b) => b[1] - a[1])) {
        const pct = ((tokens / stats.totalTokens) * 100).toFixed(1);
        output.push(`  ${project}: ${tokens.toLocaleString()} (${pct}%)`);
      }
    }

    if (Object.keys(stats.byShift).length > 0) {
      output.push('', '**By Shift:**');
      for (const [shift, tokens] of Object.entries(stats.byShift).sort((a, b) => b[1] - a[1])) {
        const pct = ((tokens / stats.totalTokens) * 100).toFixed(1);
        output.push(`  ${shift}: ${tokens.toLocaleString()} (${pct}%)`);
      }
    }

    return output.join('\n');
  } catch (error) {
    return `❌ Error getting usage: ${error.message}`;
  }
}

/**
 * Log token usage for a task
 */
export async function log_tokens(
  context: PluginContext,
  args: {
    model: string;
    provider: 'anthropic' | 'google' | 'openai' | 'other';
    inputTokens: number;
    outputTokens: number;
    project?: string;
    task?: string;
  }
): Promise<string> {
  try {
    const tracker = getTracker(context);
    
    // Validate inputs
    if (!args.model || args.model.trim().length === 0) {
      return '❌ Model name is required';
    }
    if (args.inputTokens < 0 || args.outputTokens < 0) {
      return '❌ Token counts must be non-negative';
    }
    if (!['anthropic', 'google', 'openai', 'other'].includes(args.provider)) {
      return '❌ Invalid provider. Must be: anthropic, google, openai, or other';
    }

    await tracker.logTokens({
      model: args.model,
      provider: args.provider,
      inputTokens: args.inputTokens,
      outputTokens: args.outputTokens,
      project: args.project,
      task: args.task,
    });

    const total = args.inputTokens + args.outputTokens;
    return `✅ Logged ${total.toLocaleString()} tokens (${args.model})`;
  } catch (error) {
    return `❌ Error logging tokens: ${error.message}`;
  }
}

/**
 * Check budget status against limits
 */
export async function check_budget(context: PluginContext): Promise<string> {
  try {
    const tracker = getTracker(context);
    const status = await tracker.checkBudget();

    const alertEmoji = {
      green: '🟢',
      yellow: '🟡',
      red: '🔴',
    }[status.alertLevel];

    const output = [
      `${alertEmoji} Budget Status - ${status.alertLevel.toUpperCase()}`,
      '',
      '**Daily:**',
      `  Used: ${status.daily.used.toLocaleString()} / ${status.daily.limit.toLocaleString()} tokens`,
      `  Progress: ${status.daily.percentage.toFixed(1)}%`,
      `  Remaining: ${status.daily.remaining.toLocaleString()}`,
      '',
      '**Weekly:**',
      `  Used: ${status.weekly.used.toLocaleString()} / ${status.weekly.limit.toLocaleString()} tokens`,
      `  Progress: ${status.weekly.percentage.toFixed(1)}%`,
      `  Remaining: ${status.weekly.remaining.toLocaleString()}`,
      '',
      '**Monthly:**',
      `  Used: ${status.monthly.used.toLocaleString()} / ${status.monthly.limit.toLocaleString()} tokens`,
      `  Progress: ${status.monthly.percentage.toFixed(1)}%`,
      `  Remaining: ${status.monthly.remaining.toLocaleString()}`,
    ];

    if (status.isOverBudget) {
      output.push('', '⚠️  **OVER BUDGET** - Consider optimizing model usage');
    }

    return output.join('\n');
  } catch (error) {
    return `❌ Error checking budget: ${error.message}`;
  }
}

/**
 * Get optimization suggestions based on usage patterns
 */
export async function suggest_optimization(context: PluginContext): Promise<string> {
  try {
    const tracker = getTracker(context);
    const suggestions = await tracker.suggestOptimization();

    const output = [
      '💡 Usage Optimization Suggestions',
      '',
      ...suggestions.map(s => `• ${s}`),
    ];

    return output.join('\n');
  } catch (error) {
    return `❌ Error generating suggestions: ${error.message}`;
  }
}

/**
 * Get detailed cost breakdown
 */
export async function get_cost_breakdown(context: PluginContext): Promise<string> {
  try {
    const tracker = getTracker(context);
    const breakdown = await tracker.getCostBreakdown();

    const output = [
      '💰 Cost Breakdown (This Month)',
      '',
      `**Total Estimated Cost:** $${breakdown.total.toFixed(2)}`,
      '',
    ];

    if (Object.keys(breakdown.byProject).length > 0) {
      output.push('**By Project:**');
      for (const [project, cost] of Object.entries(breakdown.byProject).sort((a, b) => b[1] - a[1])) {
        const pct = ((cost / breakdown.total) * 100).toFixed(1);
        output.push(`  ${project}: $${cost.toFixed(2)} (${pct}%)`);
      }
      output.push('');
    }

    output.push('**By Model:**');
    for (const [model, cost] of Object.entries(breakdown.byModel).sort((a, b) => b[1] - a[1])) {
      const pct = ((cost / breakdown.total) * 100).toFixed(1);
      output.push(`  ${model}: $${cost.toFixed(2)} (${pct}%)`);
    }

    if (Object.keys(breakdown.byShift).length > 0) {
      output.push('', '**By Shift:**');
      for (const [shift, cost] of Object.entries(breakdown.byShift).sort((a, b) => b[1] - a[1])) {
        const pct = ((cost / breakdown.total) * 100).toFixed(1);
        output.push(`  ${shift}: $${cost.toFixed(2)} (${pct}%)`);
      }
    }

    return output.join('\n');
  } catch (error) {
    return `❌ Error getting cost breakdown: ${error.message}`;
  }
}

// Export tool definitions for OpenClaw
export const tools = [
  {
    name: 'get_token_usage',
    description: 'Get token usage statistics for today, this week, or this month. Shows total tokens, breakdown by provider/model/project/shift, and estimated costs.',
    parameters: {
      type: 'object',
      properties: {
        period: {
          type: 'string',
          enum: ['today', 'week', 'month'],
          description: 'Time period to analyze',
        },
      },
      required: ['period'],
    },
    handler: get_token_usage,
  },
  {
    name: 'log_tokens',
    description: 'Record token usage for a specific task. Use this to manually log token consumption when you complete work.',
    parameters: {
      type: 'object',
      properties: {
        model: {
          type: 'string',
          description: 'Model name (e.g., "claude-sonnet-4", "gemini-2.0-flash")',
        },
        provider: {
          type: 'string',
          enum: ['anthropic', 'google', 'openai', 'other'],
          description: 'Model provider',
        },
        inputTokens: {
          type: 'number',
          description: 'Number of input tokens consumed',
        },
        outputTokens: {
          type: 'number',
          description: 'Number of output tokens generated',
        },
        project: {
          type: 'string',
          description: 'Project name (optional)',
        },
        task: {
          type: 'string',
          description: 'Task description (optional)',
        },
      },
      required: ['model', 'provider', 'inputTokens', 'outputTokens'],
    },
    handler: log_tokens,
  },
  {
    name: 'check_budget',
    description: 'Check current token usage against daily, weekly, and monthly budget limits. Returns usage percentage and remaining budget.',
    parameters: {
      type: 'object',
      properties: {},
      required: [],
    },
    handler: check_budget,
  },
  {
    name: 'suggest_optimization',
    description: 'Analyze usage patterns and suggest optimizations for reducing token consumption and costs. Recommends model routing strategies.',
    parameters: {
      type: 'object',
      properties: {},
      required: [],
    },
    handler: suggest_optimization,
  },
  {
    name: 'get_cost_breakdown',
    description: 'Get detailed cost breakdown by project, model, and time shift for the current month. Shows where money is being spent.',
    parameters: {
      type: 'object',
      properties: {},
      required: [],
    },
    handler: get_cost_breakdown,
  },
];
