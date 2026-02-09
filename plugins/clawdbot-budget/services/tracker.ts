import * as fs from 'fs/promises';
import * as path from 'path';

export interface TokenUsageEntry {
  timestamp: string;
  model: string;
  provider: 'anthropic' | 'google' | 'openai' | 'other';
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  project?: string;
  task?: string;
  shift?: 'workday' | 'evening' | 'sleeping' | 'weekend';
  costEstimate?: number;
}

export interface UsageStats {
  period: 'today' | 'week' | 'month';
  totalTokens: number;
  inputTokens: number;
  outputTokens: number;
  byModel: Record<string, number>;
  byProvider: Record<string, number>;
  byProject: Record<string, number>;
  byShift: Record<string, number>;
  estimatedCost: number;
  entries: TokenUsageEntry[];
}

export interface BudgetStatus {
  daily: {
    used: number;
    limit: number;
    percentage: number;
    remaining: number;
  };
  weekly: {
    used: number;
    limit: number;
    percentage: number;
    remaining: number;
  };
  monthly: {
    used: number;
    limit: number;
    percentage: number;
    remaining: number;
  };
  isOverBudget: boolean;
  alertLevel: 'green' | 'yellow' | 'red';
}

export class UsageTracker {
  private workspacePath: string;
  private trackingPath: string;
  private dailyBudget: number;
  private weeklyBudget: number;
  private monthlyBudget: number;

  constructor(
    workspacePath: string,
    trackingPath: string,
    dailyBudget: number = 100000,
    weeklyBudget: number = 700000,
    monthlyBudget: number = 3000000
  ) {
    this.workspacePath = workspacePath;
    this.trackingPath = path.join(workspacePath, trackingPath);
    this.dailyBudget = dailyBudget;
    this.weeklyBudget = weeklyBudget;
    this.monthlyBudget = monthlyBudget;
  }

  /**
   * Log a token usage entry
   */
  async logTokens(entry: Omit<TokenUsageEntry, 'timestamp' | 'totalTokens' | 'shift' | 'costEstimate'>): Promise<void> {
    const now = new Date();
    const timestamp = now.toISOString();
    const shift = this.determineShift(now);
    const totalTokens = entry.inputTokens + entry.outputTokens;
    const costEstimate = this.estimateCost(entry.model, entry.provider, entry.inputTokens, entry.outputTokens);

    const fullEntry: TokenUsageEntry = {
      ...entry,
      timestamp,
      totalTokens,
      shift,
      costEstimate,
    };

    const logFile = this.getLogFilePath(now);
    await this.ensureDirectoryExists(path.dirname(logFile));

    // Append to daily log file
    const logLine = JSON.stringify(fullEntry) + '\n';
    await fs.appendFile(logFile, logLine, 'utf8');
  }

  /**
   * Get usage statistics for a time period
   */
  async getUsage(period: 'today' | 'week' | 'month'): Promise<UsageStats> {
    const entries = await this.loadEntries(period);

    const stats: UsageStats = {
      period,
      totalTokens: 0,
      inputTokens: 0,
      outputTokens: 0,
      byModel: {},
      byProvider: {},
      byProject: {},
      byShift: {},
      estimatedCost: 0,
      entries,
    };

    for (const entry of entries) {
      stats.totalTokens += entry.totalTokens;
      stats.inputTokens += entry.inputTokens;
      stats.outputTokens += entry.outputTokens;
      stats.estimatedCost += entry.costEstimate || 0;

      // Aggregate by model
      stats.byModel[entry.model] = (stats.byModel[entry.model] || 0) + entry.totalTokens;

      // Aggregate by provider
      stats.byProvider[entry.provider] = (stats.byProvider[entry.provider] || 0) + entry.totalTokens;

      // Aggregate by project
      if (entry.project) {
        stats.byProject[entry.project] = (stats.byProject[entry.project] || 0) + entry.totalTokens;
      }

      // Aggregate by shift
      if (entry.shift) {
        stats.byShift[entry.shift] = (stats.byShift[entry.shift] || 0) + entry.totalTokens;
      }
    }

    return stats;
  }

  /**
   * Check current budget status
   */
  async checkBudget(): Promise<BudgetStatus> {
    const [dailyStats, weeklyStats, monthlyStats] = await Promise.all([
      this.getUsage('today'),
      this.getUsage('week'),
      this.getUsage('month'),
    ]);

    const daily = {
      used: dailyStats.totalTokens,
      limit: this.dailyBudget,
      percentage: (dailyStats.totalTokens / this.dailyBudget) * 100,
      remaining: this.dailyBudget - dailyStats.totalTokens,
    };

    const weekly = {
      used: weeklyStats.totalTokens,
      limit: this.weeklyBudget,
      percentage: (weeklyStats.totalTokens / this.weeklyBudget) * 100,
      remaining: this.weeklyBudget - weeklyStats.totalTokens,
    };

    const monthly = {
      used: monthlyStats.totalTokens,
      limit: this.monthlyBudget,
      percentage: (monthlyStats.totalTokens / this.monthlyBudget) * 100,
      remaining: this.monthlyBudget - monthlyStats.totalTokens,
    };

    const maxPercentage = Math.max(daily.percentage, weekly.percentage, monthly.percentage);
    const alertLevel: 'green' | 'yellow' | 'red' = 
      maxPercentage >= 100 ? 'red' : 
      maxPercentage >= 80 ? 'yellow' : 
      'green';

    return {
      daily,
      weekly,
      monthly,
      isOverBudget: maxPercentage >= 100,
      alertLevel,
    };
  }

  /**
   * Suggest model routing optimizations
   */
  async suggestOptimization(): Promise<string[]> {
    const stats = await this.getUsage('week');
    const suggestions: string[] = [];

    // Calculate percentage of usage by provider
    const totalTokens = stats.totalTokens;
    const anthropicUsage = stats.byProvider['anthropic'] || 0;
    const googleUsage = stats.byProvider['google'] || 0;

    const anthropicPct = (anthropicUsage / totalTokens) * 100;
    const googlePct = (googleUsage / totalTokens) * 100;

    // Suggest switching to free/cheaper models
    if (anthropicPct > 50) {
      suggestions.push(
        `🔄 ${anthropicPct.toFixed(1)}% of usage is Anthropic (paid). Consider routing more tasks to Gemini Flash (free) for research, summaries, and monitoring.`
      );
    }

    // Check for expensive model usage
    const opusUsage = stats.byModel['claude-opus-4'] || stats.byModel['opus'] || 0;
    if (opusUsage > totalTokens * 0.1) {
      suggestions.push(
        `💰 Opus usage is ${((opusUsage / totalTokens) * 100).toFixed(1)}%. Reserve Opus for critical decisions only; use Sonnet for most tasks.`
      );
    }

    // Check shift distribution
    const sleepingUsage = stats.byShift['sleeping'] || 0;
    if (sleepingUsage > totalTokens * 0.15) {
      suggestions.push(
        `😴 ${((sleepingUsage / totalTokens) * 100).toFixed(1)}% of tokens used during sleeping hours. Consider deferring non-urgent tasks.`
      );
    }

    // Cost optimization
    if (stats.estimatedCost > 50) {
      suggestions.push(
        `💸 Estimated cost this week: $${stats.estimatedCost.toFixed(2)}. Consider increasing use of free-tier models (Gemini Flash).`
      );
    }

    // If no issues found
    if (suggestions.length === 0) {
      suggestions.push('✅ Token usage is well-optimized! Keep up the efficient model routing.');
    }

    return suggestions;
  }

  /**
   * Get cost breakdown
   */
  async getCostBreakdown(): Promise<{
    byProject: Record<string, number>;
    byModel: Record<string, number>;
    byShift: Record<string, number>;
    total: number;
  }> {
    const stats = await this.getUsage('month');
    const breakdown = {
      byProject: {} as Record<string, number>,
      byModel: {} as Record<string, number>,
      byShift: {} as Record<string, number>,
      total: stats.estimatedCost,
    };

    // Group entries and calculate costs
    for (const entry of stats.entries) {
      const cost = entry.costEstimate || 0;

      if (entry.project) {
        breakdown.byProject[entry.project] = (breakdown.byProject[entry.project] || 0) + cost;
      }

      breakdown.byModel[entry.model] = (breakdown.byModel[entry.model] || 0) + cost;

      if (entry.shift) {
        breakdown.byShift[entry.shift] = (breakdown.byShift[entry.shift] || 0) + cost;
      }
    }

    return breakdown;
  }

  /**
   * Determine shift based on time
   */
  private determineShift(date: Date): 'workday' | 'evening' | 'sleeping' | 'weekend' {
    const day = date.getDay(); // 0 = Sunday, 6 = Saturday
    const hour = date.getHours();

    // Weekend
    if (day === 0 || day === 6) {
      return 'weekend';
    }

    // Workday: 7:30am - 5pm (7.5 - 17)
    if (hour >= 7.5 && hour < 17) {
      return 'workday';
    }

    // Evening: 5pm - 9pm (17 - 21)
    if (hour >= 17 && hour < 21) {
      return 'evening';
    }

    // Sleeping: 9pm - 7:30am
    return 'sleeping';
  }

  /**
   * Estimate cost based on model and usage
   */
  private estimateCost(model: string, provider: string, inputTokens: number, outputTokens: number): number {
    // Prices per 1M tokens
    const pricing: Record<string, { input: number; output: number }> = {
      'claude-sonnet-4': { input: 3, output: 15 },
      'claude-opus-4': { input: 5, output: 25 },
      'claude-haiku-4': { input: 1, output: 5 },
      'gemini-2.0-flash': { input: 0, output: 0 }, // Free
      'gemini-1.5-flash': { input: 0, output: 0 }, // Free
      'gemini-1.5-pro': { input: 1.25, output: 5 },
    };

    const modelKey = model.toLowerCase().includes('sonnet') ? 'claude-sonnet-4' :
                     model.toLowerCase().includes('opus') ? 'claude-opus-4' :
                     model.toLowerCase().includes('haiku') ? 'claude-haiku-4' :
                     model.toLowerCase().includes('flash') ? 'gemini-2.0-flash' :
                     model.toLowerCase().includes('gemini') ? 'gemini-1.5-pro' :
                     'claude-sonnet-4'; // Default

    const prices = pricing[modelKey] || { input: 3, output: 15 };

    const inputCost = (inputTokens / 1000000) * prices.input;
    const outputCost = (outputTokens / 1000000) * prices.output;

    return inputCost + outputCost;
  }

  /**
   * Get log file path for a date
   */
  private getLogFilePath(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return path.join(this.trackingPath, String(year), month, `${year}-${month}-${day}-usage.jsonl`);
  }

  /**
   * Load entries for a time period
   */
  private async loadEntries(period: 'today' | 'week' | 'month'): Promise<TokenUsageEntry[]> {
    const now = new Date();
    const files: string[] = [];

    if (period === 'today') {
      files.push(this.getLogFilePath(now));
    } else if (period === 'week') {
      // Last 7 days
      for (let i = 0; i < 7; i++) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        files.push(this.getLogFilePath(date));
      }
    } else if (period === 'month') {
      // Last 30 days
      for (let i = 0; i < 30; i++) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        files.push(this.getLogFilePath(date));
      }
    }

    const entries: TokenUsageEntry[] = [];

    for (const file of files) {
      try {
        const content = await fs.readFile(file, 'utf8');
        const lines = content.trim().split('\n').filter(line => line.length > 0);
        for (const line of lines) {
          try {
            entries.push(JSON.parse(line));
          } catch (e) {
            // Skip invalid lines
          }
        }
      } catch (e) {
        // File doesn't exist, skip
      }
    }

    return entries;
  }

  /**
   * Ensure directory exists
   */
  private async ensureDirectoryExists(dir: string): Promise<void> {
    try {
      await fs.mkdir(dir, { recursive: true });
    } catch (e) {
      // Ignore if already exists
    }
  }

  /**
   * Update budget limits
   */
  updateBudgets(daily?: number, weekly?: number, monthly?: number): void {
    if (daily !== undefined) this.dailyBudget = daily;
    if (weekly !== undefined) this.weeklyBudget = weekly;
    if (monthly !== undefined) this.monthlyBudget = monthly;
  }
}
