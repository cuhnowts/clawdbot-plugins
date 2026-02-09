/**
 * Background Monitoring Service
 * Runs in-process every N minutes to check status and send alerts
 */

import { tools } from '../tools/heartbeat-tools';

interface MonitorContext {
  config: {
    checkInterval: number;
    quietHoursStart: string;
    quietHoursEnd: string;
    alertChannel: string;
    calendarEmail: string;
    markdownPath: string;
    tokenBudgetDaily: number;
    alertThreshold: number;
  };
  workspace: string;
  sessionStatus?: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
  sendMessage?: (channel: string, message: string) => Promise<void>;
}

interface MonitorState {
  lastCheck: Date;
  lastAlert: Date | null;
  checksPerformed: number;
}

let monitorState: MonitorState = {
  lastCheck: new Date(),
  lastAlert: null,
  checksPerformed: 0
};

/**
 * Check if current time is within quiet hours
 */
function isQuietHours(config: MonitorContext['config']): boolean {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  
  const [startHour, startMin] = config.quietHoursStart.split(':').map(Number);
  const [endHour, endMin] = config.quietHoursEnd.split(':').map(Number);
  
  const quietStart = startHour * 60 + startMin;
  const quietEnd = endHour * 60 + endMin;
  
  // Handle overnight quiet hours (e.g., 21:00 - 07:30)
  if (quietStart > quietEnd) {
    return currentMinutes >= quietStart || currentMinutes < quietEnd;
  }
  
  return currentMinutes >= quietStart && currentMinutes < quietEnd;
}

/**
 * Format alert message
 */
function formatAlert(data: {
  currentTask?: string;
  tokenUsage: number;
  tokenBudget: number;
  tokenPercentage: number;
  issues: string[];
}): string {
  const lines: string[] = [];
  
  if (data.currentTask) {
    lines.push(`⏰ Currently: ${data.currentTask}`);
  }
  
  const tokenEmoji = data.tokenPercentage >= 100 ? '🔴' : 
                     data.tokenPercentage >= 80 ? '🟡' : '🟢';
  lines.push(
    `${tokenEmoji} Tokens: ${data.tokenUsage.toLocaleString()}/${data.tokenBudget.toLocaleString()} (${data.tokenPercentage}%)`
  );
  
  if (data.issues.length > 0) {
    lines.push('');
    lines.push(...data.issues);
  }
  
  return lines.join('\n');
}

/**
 * Perform a single monitoring check
 */
export async function performCheck(ctx: MonitorContext): Promise<{
  success: boolean;
  alertSent: boolean;
  message?: string;
}> {
  try {
    monitorState.lastCheck = new Date();
    monitorState.checksPerformed++;
    
    console.log(`[Heartbeat] Check #${monitorState.checksPerformed} at ${monitorState.lastCheck.toISOString()}`);
    
    // Check if in quiet hours
    if (isQuietHours(ctx.config)) {
      console.log('[Heartbeat] In quiet hours, skipping alert');
      return { success: true, alertSent: false };
    }
    
    // Perform all checks
    const [calendarCheck, tokenCheck, blockerCheck] = await Promise.all([
      tools.check_calendar_adherence(ctx),
      tools.check_token_budget(ctx),
      tools.get_blockers(ctx)
    ]);
    
    // Determine if alert is needed
    const issues: string[] = [];
    let shouldAlert = false;
    
    // Check for blockers (always alert)
    if (blockerCheck.count > 0) {
      shouldAlert = true;
      issues.push(`🔴 ${blockerCheck.count} blocker(s): ${blockerCheck.blockers[0].task}`);
    }
    
    // Check for calendar mismatch (alert if off-task)
    if (!calendarCheck.onTask) {
      shouldAlert = true;
      issues.push(`⚠️ Off scheduled task`);
    }
    
    // Check for token budget (alert if over threshold)
    if (tokenCheck.percentage >= ctx.config.alertThreshold) {
      shouldAlert = true;
      if (tokenCheck.overBudget) {
        issues.push(`🔴 Over daily budget!`);
      } else {
        issues.push(`🟡 Approaching budget limit`);
      }
    }
    
    // Send alert if needed (and not too frequent)
    if (shouldAlert) {
      const timeSinceLastAlert = monitorState.lastAlert 
        ? Date.now() - monitorState.lastAlert.getTime()
        : Infinity;
      
      // Don't spam alerts - at least 2 hours between alerts unless critical
      const isCritical = blockerCheck.count > 0 || tokenCheck.overBudget;
      const minAlertInterval = isCritical ? 30 * 60 * 1000 : 2 * 60 * 60 * 1000; // 30min or 2h
      
      if (timeSinceLastAlert > minAlertInterval) {
        const alertMessage = formatAlert({
          currentTask: calendarCheck.currentTask,
          tokenUsage: tokenCheck.usage,
          tokenBudget: tokenCheck.budget,
          tokenPercentage: tokenCheck.percentage,
          issues
        });
        
        // Send via configured channel
        if (ctx.sendMessage) {
          await ctx.sendMessage(ctx.config.alertChannel, alertMessage);
          monitorState.lastAlert = new Date();
          console.log('[Heartbeat] Alert sent:', alertMessage);
          
          return {
            success: true,
            alertSent: true,
            message: alertMessage
          };
        }
      } else {
        console.log('[Heartbeat] Alert suppressed (too soon since last alert)');
      }
    }
    
    // All good, no alert needed
    console.log('[Heartbeat] Check complete - no alert needed');
    return { success: true, alertSent: false };
    
  } catch (error) {
    console.error('[Heartbeat] Check failed:', error);
    return {
      success: false,
      alertSent: false,
      message: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Start the background monitoring service
 */
export function startMonitor(ctx: MonitorContext): () => void {
  const intervalMs = ctx.config.checkInterval * 60 * 1000;
  
  console.log(`[Heartbeat] Starting monitor with ${ctx.config.checkInterval}min interval`);
  
  // Run first check after 1 minute
  const initialTimeout = setTimeout(() => {
    performCheck(ctx).catch(err => {
      console.error('[Heartbeat] Initial check failed:', err);
    });
  }, 60 * 1000);
  
  // Then run periodically
  const interval = setInterval(() => {
    performCheck(ctx).catch(err => {
      console.error('[Heartbeat] Periodic check failed:', err);
    });
  }, intervalMs);
  
  // Return cleanup function
  return () => {
    clearTimeout(initialTimeout);
    clearInterval(interval);
    console.log('[Heartbeat] Monitor stopped');
  };
}

/**
 * Get current monitor state (for debugging)
 */
export function getMonitorState(): MonitorState {
  return { ...monitorState };
}

/**
 * Reset monitor state (for testing)
 */
export function resetMonitorState(): void {
  monitorState = {
    lastCheck: new Date(),
    lastAlert: null,
    checksPerformed: 0
  };
}
