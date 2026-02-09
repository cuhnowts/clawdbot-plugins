import { UsageTracker } from './services/tracker';
import { tools } from './tools/budget-tools';
import { commands } from './commands/budget-commands';

export interface Plugin {
  name: string;
  version: string;
  tools?: any[];
  commands?: any[];
  hooks?: {
    onInit?: (context: PluginContext) => Promise<void>;
    onStart?: (context: PluginContext) => Promise<void>;
    onStop?: (context: PluginContext) => Promise<void>;
  };
  background?: {
    interval: number; // milliseconds
    handler: (context: PluginContext) => Promise<void>;
  };
}

export interface PluginContext {
  config: Record<string, any>;
  workspacePath: string;
  sendMessage?: (channel: string, message: string) => Promise<void>;
  log: (level: 'info' | 'warn' | 'error', message: string) => void;
}

let tracker: UsageTracker | null = null;
let lastAlertTime: number = 0;
const ALERT_COOLDOWN = 4 * 60 * 60 * 1000; // 4 hours

/**
 * Get or create tracker instance
 */
function getTracker(context: PluginContext): UsageTracker {
  if (!tracker) {
    tracker = new UsageTracker(
      context.workspacePath,
      context.config.trackingPath || 'projects/clawdbot/metrics',
      context.config.dailyBudget || 100000,
      context.config.weeklyBudget || 700000,
      context.config.monthlyBudget || 3000000
    );
  } else {
    // Update budgets in case config changed
    tracker.updateBudgets(
      context.config.dailyBudget,
      context.config.weeklyBudget,
      context.config.monthlyBudget
    );
  }
  return tracker;
}

/**
 * Background monitoring task
 */
async function backgroundMonitor(context: PluginContext): Promise<void> {
  try {
    const tracker = getTracker(context);
    const status = await tracker.checkBudget();
    const alertThreshold = context.config.alertThreshold || 80;

    context.log('info', `Budget check: Daily ${status.daily.percentage.toFixed(1)}%, Weekly ${status.weekly.percentage.toFixed(1)}%, Monthly ${status.monthly.percentage.toFixed(1)}%`);

    // Check if we should send an alert
    const maxPercentage = Math.max(
      status.daily.percentage,
      status.weekly.percentage,
      status.monthly.percentage
    );

    const shouldAlert = 
      context.config.telegramAlerts !== false &&
      maxPercentage >= alertThreshold &&
      Date.now() - lastAlertTime > ALERT_COOLDOWN;

    if (shouldAlert && context.sendMessage) {
      const alertEmoji = status.alertLevel === 'red' ? '🚨' : '⚠️';
      const message = formatAlertMessage(status, alertThreshold);
      
      try {
        await context.sendMessage('telegram', message);
        lastAlertTime = Date.now();
        context.log('info', `Sent budget alert (${status.alertLevel})`);
      } catch (error) {
        context.log('error', `Failed to send alert: ${error.message}`);
      }
    }
  } catch (error) {
    context.log('error', `Background monitor error: ${error.message}`);
  }
}

/**
 * Format budget alert message
 */
function formatAlertMessage(status: any, threshold: number): string {
  const lines = [];

  if (status.alertLevel === 'red') {
    lines.push('🚨 **TOKEN BUDGET EXCEEDED**');
  } else {
    lines.push('⚠️  **Budget Alert**');
  }

  lines.push('');

  // Show which budget triggered the alert
  if (status.daily.percentage >= threshold) {
    lines.push(`**Daily:** ${status.daily.percentage.toFixed(1)}% (${status.daily.used.toLocaleString()} / ${status.daily.limit.toLocaleString()})`);
  }
  if (status.weekly.percentage >= threshold) {
    lines.push(`**Weekly:** ${status.weekly.percentage.toFixed(1)}% (${status.weekly.used.toLocaleString()} / ${status.weekly.limit.toLocaleString()})`);
  }
  if (status.monthly.percentage >= threshold) {
    lines.push(`**Monthly:** ${status.monthly.percentage.toFixed(1)}% (${status.monthly.used.toLocaleString()} / ${status.monthly.limit.toLocaleString()})`);
  }

  lines.push('');
  lines.push('💡 **Suggestions:**');
  lines.push('  • Use Gemini Flash for research/summaries (free)');
  lines.push('  • Defer non-urgent tasks');
  lines.push('  • Run /tokens to see usage breakdown');

  return lines.join('\n');
}

/**
 * Plugin initialization
 */
async function onInit(context: PluginContext): Promise<void> {
  context.log('info', 'Clawdbot Budget plugin initializing...');
  
  // Initialize tracker to ensure directory structure exists
  const tracker = getTracker(context);
  
  context.log('info', `Budget limits: Daily=${context.config.dailyBudget}, Weekly=${context.config.weeklyBudget}, Monthly=${context.config.monthlyBudget}`);
  context.log('info', `Alert threshold: ${context.config.alertThreshold}%`);
  context.log('info', `Check interval: ${context.config.checkIntervalMinutes} minutes`);
}

/**
 * Plugin start
 */
async function onStart(context: PluginContext): Promise<void> {
  context.log('info', 'Clawdbot Budget plugin started');
  
  // Run initial check
  await backgroundMonitor(context);
}

/**
 * Plugin stop
 */
async function onStop(context: PluginContext): Promise<void> {
  context.log('info', 'Clawdbot Budget plugin stopped');
  tracker = null;
}

/**
 * Export plugin definition
 */
export const plugin: Plugin = {
  name: 'clawdbot-budget',
  version: '1.0.0',
  tools,
  commands,
  hooks: {
    onInit,
    onStart,
    onStop,
  },
  background: {
    interval: (process.env.CHECK_INTERVAL_MINUTES ? parseInt(process.env.CHECK_INTERVAL_MINUTES) : 60) * 60 * 1000,
    handler: backgroundMonitor,
  },
};

export default plugin;
