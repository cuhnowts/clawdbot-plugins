/**
 * Heartbeat Tools - AI-callable functions for status monitoring
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';

const execAsync = promisify(exec);

interface PluginContext {
  config: {
    calendarEmail: string;
    markdownPath: string;
    tokenBudgetDaily: number;
  };
  workspace: string;
  sessionStatus?: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
}

/**
 * Check if current work matches scheduled calendar task
 */
export async function check_calendar_adherence(ctx: PluginContext): Promise<{
  onTask: boolean;
  currentTask?: string;
  scheduledTask?: string;
  message: string;
}> {
  try {
    const now = new Date();
    const hour = now.getHours();
    const minute = now.getMinutes();
    
    // Check if in quiet hours
    if (hour >= 21 || hour < 7 || (hour === 7 && minute < 30)) {
      return {
        onTask: true,
        message: "Outside work hours - no task expected"
      };
    }

    // Get current Google Calendar event
    const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);
    const fromTime = now.toISOString();
    const toTime = oneHourLater.toISOString();
    
    let calendarEvent: string | null = null;
    try {
      const { stdout } = await execAsync(
        `gog calendar events primary --from "${fromTime}" --to "${toTime}" --account ${ctx.config.calendarEmail}`
      );
      const events = stdout.trim().split('\n').filter(Boolean);
      calendarEvent = events.length > 0 ? events[0] : null;
    } catch (err) {
      console.error('Error fetching calendar:', err);
    }

    // Get markdown calendar for today
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const calendarPath = path.join(
      ctx.workspace,
      ctx.config.markdownPath,
      String(year),
      month,
      `${year}-${month}-${day}.md`
    );

    let markdownTask: string | null = null;
    try {
      const content = await fs.readFile(calendarPath, 'utf-8');
      
      // Find current shift section and active task
      const lines = content.split('\n');
      let inCurrentShift = false;
      
      for (const line of lines) {
        // Detect shift sections
        if (line.includes('Workday') && hour >= 7 && hour < 17) inCurrentShift = true;
        else if (line.includes('Evening') && hour >= 17 && hour < 21) inCurrentShift = true;
        else if (line.startsWith('##')) inCurrentShift = false;
        
        // Look for in-progress or current task
        if (inCurrentShift && (line.includes('🟡') || line.includes('⏳'))) {
          markdownTask = line.trim();
          break;
        }
      }
    } catch (err) {
      console.error('Error reading markdown calendar:', err);
    }

    // Compare
    const onTask = !calendarEvent || !markdownTask || 
                   (calendarEvent && markdownTask && 
                    markdownTask.toLowerCase().includes(calendarEvent.toLowerCase().substring(0, 20)));

    return {
      onTask,
      currentTask: markdownTask || 'Unknown',
      scheduledTask: calendarEvent || 'No calendar event',
      message: onTask 
        ? '✅ Working on scheduled task'
        : `⚠️ Mismatch: Calendar says "${calendarEvent}", but working on "${markdownTask}"`
    };

  } catch (error) {
    return {
      onTask: false,
      message: `Error checking calendar: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Verify that completed tasks have deliverable files
 */
export async function verify_task_outputs(ctx: PluginContext, params: {
  projectName?: string;
  date?: string;
}): Promise<{
  verified: boolean;
  missingOutputs: string[];
  message: string;
}> {
  try {
    const now = new Date();
    const targetDate = params.date || 
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    
    const [year, month, day] = targetDate.split('-');
    const calendarPath = path.join(
      ctx.workspace,
      ctx.config.markdownPath,
      year,
      month,
      `${targetDate}.md`
    );

    const content = await fs.readFile(calendarPath, 'utf-8');
    const lines = content.split('\n');
    
    const missingOutputs: string[] = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Look for completed tasks (✅)
      if (line.includes('✅')) {
        // Check if there's an output file mentioned
        const hasOutput = line.match(/\[.*?\]\(.*?\)/) || // Markdown link
                         line.match(/`.*?\..*?`/) ||       // Code block with file
                         line.toLowerCase().includes('output:') ||
                         line.toLowerCase().includes('deliverable:');
        
        if (!hasOutput) {
          const taskName = line.replace(/✅/g, '').trim();
          
          // Verify if file actually exists if path is mentioned
          const fileMatch = line.match(/`([^`]+\.[a-z]+)`/);
          if (fileMatch) {
            const filePath = path.join(ctx.workspace, fileMatch[1]);
            try {
              await fs.access(filePath);
            } catch {
              missingOutputs.push(`${taskName} - file not found: ${fileMatch[1]}`);
            }
          } else {
            missingOutputs.push(taskName);
          }
        }
      }
    }

    return {
      verified: missingOutputs.length === 0,
      missingOutputs,
      message: missingOutputs.length === 0
        ? '✅ All completed tasks have documented outputs'
        : `⚠️ ${missingOutputs.length} completed task(s) missing outputs`
    };

  } catch (error) {
    return {
      verified: false,
      missingOutputs: [],
      message: `Error verifying outputs: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Calculate progress percentage on current task
 */
export async function calculate_progress(ctx: PluginContext, params: {
  taskName?: string;
}): Promise<{
  percentage: number;
  estimated: string;
  actual: string;
  message: string;
}> {
  try {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    
    const calendarPath = path.join(
      ctx.workspace,
      ctx.config.markdownPath,
      String(year),
      month,
      `${year}-${month}-${day}.md`
    );

    const content = await fs.readFile(calendarPath, 'utf-8');
    const lines = content.split('\n');
    
    let estimatedMinutes = 0;
    let actualMinutes = 0;
    
    for (const line of lines) {
      // Look for time estimates (e.g., "2h", "90m", "1.5h")
      const estimateMatch = line.match(/(\d+(?:\.\d+)?)\s*h(?:ours?)?|(\d+)\s*m(?:in(?:utes?)?)?/i);
      if (estimateMatch) {
        if (estimateMatch[1]) {
          estimatedMinutes = parseFloat(estimateMatch[1]) * 60;
        } else if (estimateMatch[2]) {
          estimatedMinutes = parseInt(estimateMatch[2]);
        }
      }
      
      // Look for actual time (Start: HH:MM, logged times, etc.)
      const startMatch = line.match(/Start(?:ed)?:\s*(\d{1,2}):(\d{2})/i);
      if (startMatch) {
        const startHour = parseInt(startMatch[1]);
        const startMin = parseInt(startMatch[2]);
        const startTime = startHour * 60 + startMin;
        const currentTime = now.getHours() * 60 + now.getMinutes();
        actualMinutes = currentTime - startTime;
      }
    }

    const percentage = estimatedMinutes > 0 
      ? Math.round((actualMinutes / estimatedMinutes) * 100)
      : 0;

    const formatTime = (mins: number) => {
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return h > 0 ? `${h}h ${m}m` : `${m}m`;
    };

    return {
      percentage,
      estimated: formatTime(estimatedMinutes),
      actual: formatTime(actualMinutes),
      message: percentage > 0 
        ? `📊 Progress: ${percentage}% (${formatTime(actualMinutes)} / ${formatTime(estimatedMinutes)})`
        : '⚠️ No time estimate found for current task'
    };

  } catch (error) {
    return {
      percentage: 0,
      estimated: 'Unknown',
      actual: 'Unknown',
      message: `Error calculating progress: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Find all blocked or stalled tasks
 */
export async function get_blockers(ctx: PluginContext): Promise<{
  blockers: Array<{
    task: string;
    reason?: string;
    date: string;
  }>;
  count: number;
  message: string;
}> {
  try {
    const blockers: Array<{ task: string; reason?: string; date: string }> = [];
    
    // Check today's calendar
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    
    const calendarPath = path.join(
      ctx.workspace,
      ctx.config.markdownPath,
      String(year),
      month,
      `${year}-${month}-${day}.md`
    );

    try {
      const content = await fs.readFile(calendarPath, 'utf-8');
      const lines = content.split('\n');
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        
        // Look for blocked tasks (🔴)
        if (line.includes('🔴')) {
          const taskName = line.replace(/🔴/g, '').trim();
          
          // Look for reason in next line or same line
          let reason: string | undefined;
          if (line.includes('-')) {
            reason = line.split('-').slice(1).join('-').trim();
          } else if (i + 1 < lines.length && lines[i + 1].trim().startsWith('-')) {
            reason = lines[i + 1].trim().substring(1).trim();
          }
          
          blockers.push({
            task: taskName,
            reason,
            date: `${year}-${month}-${day}`
          });
        }
        
        // Look for stalled tasks (🟡 with no recent activity)
        if (line.includes('🟡') && line.toLowerCase().includes('stalled')) {
          const taskName = line.replace(/🟡/g, '').trim();
          blockers.push({
            task: taskName,
            reason: 'No activity >1 hour',
            date: `${year}-${month}-${day}`
          });
        }
      }
    } catch (err) {
      console.error('Error reading calendar:', err);
    }

    // Also check PROJECT.md files for blocked tasks
    const projectsPath = path.join(ctx.workspace, 'projects');
    try {
      const projects = await fs.readdir(projectsPath);
      
      for (const project of projects) {
        const projectFile = path.join(projectsPath, project, 'PROJECT.md');
        try {
          const content = await fs.readFile(projectFile, 'utf-8');
          const lines = content.split('\n');
          
          for (const line of lines) {
            if (line.includes('🔴') || line.toLowerCase().includes('blocked')) {
              const taskName = `${project}: ${line.replace(/🔴/g, '').trim()}`;
              blockers.push({
                task: taskName,
                reason: 'From PROJECT.md',
                date: 'Unknown'
              });
            }
          }
        } catch {
          // Skip if PROJECT.md doesn't exist
        }
      }
    } catch {
      // Projects folder might not exist
    }

    return {
      blockers,
      count: blockers.length,
      message: blockers.length === 0
        ? '✅ No blockers found'
        : `🔴 ${blockers.length} blocker(s) found: ${blockers.map(b => b.task).join(', ')}`
    };

  } catch (error) {
    return {
      blockers: [],
      count: 0,
      message: `Error checking blockers: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Check current token usage against budget
 */
export async function check_token_budget(ctx: PluginContext): Promise<{
  usage: number;
  budget: number;
  percentage: number;
  overBudget: boolean;
  message: string;
}> {
  try {
    // Get token usage from session status
    const usage = ctx.sessionStatus?.totalTokens || 0;
    const budget = ctx.config.tokenBudgetDaily;
    const percentage = Math.round((usage / budget) * 100);
    const overBudget = percentage > 100;

    let emoji = '🟢';
    if (percentage >= 100) emoji = '🔴';
    else if (percentage >= 80) emoji = '🟡';

    return {
      usage,
      budget,
      percentage,
      overBudget,
      message: `${emoji} Tokens: ${usage.toLocaleString()}/${budget.toLocaleString()} (${percentage}%)`
    };

  } catch (error) {
    return {
      usage: 0,
      budget: 0,
      percentage: 0,
      overBudget: false,
      message: `Error checking token budget: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

export const tools = {
  check_calendar_adherence,
  verify_task_outputs,
  calculate_progress,
  get_blockers,
  check_token_budget
};
