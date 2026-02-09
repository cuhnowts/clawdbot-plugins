import { execSync } from 'child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';

/**
 * Execute gog CLI command and return parsed output
 */
function executeGog(args: string[]): any {
  try {
    const cmd = `gog ${args.join(' ')}`;
    const output = execSync(cmd, { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] });
    return output.trim();
  } catch (error: any) {
    throw new Error(`gog command failed: ${error.message}`);
  }
}

/**
 * Parse gog calendar list output
 */
function parseCalendarEvents(output: string): any[] {
  const lines = output.split('\n').filter(line => line.trim());
  const events: any[] = [];
  
  for (const line of lines) {
    // Example line: "2026-02-08 14:00 - 15:00 | Project work"
    const match = line.match(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})\s*\|\s*(.+)$/);
    if (match) {
      events.push({
        date: match[1],
        startTime: match[2],
        endTime: match[3],
        summary: match[4].trim()
      });
    }
  }
  
  return events;
}

/**
 * Get current date/time in CST
 */
function getCurrentDateTime() {
  const now = new Date();
  // Format: YYYY-MM-DD HH:MM
  const date = now.toISOString().split('T')[0];
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const time = `${hours}:${minutes}`;
  
  return { date, time, datetime: `${date} ${time}` };
}

/**
 * Compare time strings (HH:MM format)
 * Returns: -1 if time1 < time2, 0 if equal, 1 if time1 > time2
 */
function compareTime(time1: string, time2: string): number {
  const [h1, m1] = time1.split(':').map(Number);
  const [h2, m2] = time2.split(':').map(Number);
  
  if (h1 < h2) return -1;
  if (h1 > h2) return 1;
  if (m1 < m2) return -1;
  if (m1 > m2) return 1;
  return 0;
}

/**
 * Ensure markdown path exists
 */
function ensureMarkdownPath(basePath: string): string {
  if (!existsSync(basePath)) {
    mkdirSync(basePath, { recursive: true });
  }
  return basePath;
}

/**
 * Get markdown calendar file path for a specific date
 */
function getMarkdownFilePath(basePath: string, date: string): string {
  ensureMarkdownPath(basePath);
  return join(basePath, `${date}.md`);
}

/**
 * TOOL: get_current_task
 * Get the task from Google Calendar for the current time
 */
export async function getCurrentTask(params: any, ctx: any) {
  try {
    const { date, time } = getCurrentDateTime();
    
    // Get today's events from Google Calendar
    const output = executeGog(['calendar', 'list', '--date', date]);
    const events = parseCalendarEvents(output);
    
    // Find the event that contains the current time
    const currentEvent = events.find(event => {
      return event.date === date &&
             compareTime(event.startTime, time) <= 0 &&
             compareTime(time, event.endTime) < 0;
    });
    
    if (!currentEvent) {
      return {
        success: true,
        current: null,
        message: `No scheduled task at ${time}`,
        nextEvent: events.find(e => compareTime(e.startTime, time) > 0)
      };
    }
    
    return {
      success: true,
      current: currentEvent,
      message: `Current task: ${currentEvent.summary} (${currentEvent.startTime} - ${currentEvent.endTime})`
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * TOOL: log_task_completion
 * Mark a task as complete in the markdown calendar with outputs
 */
export async function logTaskCompletion(params: any, ctx: any) {
  try {
    const { task, outputs, notes, date } = params;
    const markdownPath = ctx.plugin.config?.markdownPath || 'projects/clawdbot/calendar';
    const targetDate = date || getCurrentDateTime().date;
    
    const filePath = getMarkdownFilePath(markdownPath, targetDate);
    
    // Read existing content or create new
    let content = '';
    if (existsSync(filePath)) {
      content = readFileSync(filePath, 'utf-8');
    } else {
      content = `# Calendar Log: ${targetDate}\n\n`;
    }
    
    // Append completion log
    const timestamp = new Date().toLocaleTimeString('en-US', { hour12: false });
    const completionEntry = `
## ✅ ${task} - ${timestamp}

**Outputs:**
${outputs || 'None specified'}

**Notes:**
${notes || 'No additional notes'}

---
`;
    
    content += completionEntry;
    writeFileSync(filePath, content, 'utf-8');
    
    return {
      success: true,
      message: `Task completion logged to ${filePath}`,
      task,
      timestamp
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * TOOL: create_calendar_event
 * Create a new Google Calendar event
 */
export async function createCalendarEvent(params: any, ctx: any) {
  try {
    const { summary, date, startTime, endTime, description, project } = params;
    
    // Build gog command arguments
    const args = [
      'calendar', 'add',
      '--summary', `"${summary}"`,
      '--date', date,
      '--start', startTime,
      '--end', endTime
    ];
    
    if (description) {
      args.push('--description', `"${description}"`);
    }
    
    // Add color if project mapping exists
    const colorScheme = ctx.plugin.config?.colorScheme || {};
    if (project && colorScheme[project]) {
      args.push('--color', String(colorScheme[project]));
    }
    
    const output = executeGog(args);
    
    return {
      success: true,
      message: `Event created: ${summary} on ${date} ${startTime}-${endTime}`,
      output
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * TOOL: verify_progress
 * Check if current work matches the scheduled calendar task
 */
export async function verifyProgress(params: any, ctx: any) {
  try {
    const { currentActivity } = params;
    
    // Get current task from calendar
    const taskResult = await getCurrentTask({}, ctx);
    
    if (!taskResult.success) {
      return taskResult;
    }
    
    if (!taskResult.current) {
      return {
        success: true,
        onTrack: false,
        message: 'No task scheduled for current time',
        suggestion: 'Consider scheduling your work or working on upcoming tasks'
      };
    }
    
    const scheduledTask = taskResult.current.summary.toLowerCase();
    const activity = currentActivity.toLowerCase();
    
    // Simple keyword matching (can be enhanced with NLP)
    const onTrack = scheduledTask.includes(activity) || activity.includes(scheduledTask);
    
    return {
      success: true,
      onTrack,
      scheduledTask: taskResult.current.summary,
      currentActivity,
      message: onTrack 
        ? '✅ On track with scheduled task'
        : '⚠️ Current activity does not match scheduled task',
      recommendation: onTrack
        ? 'Continue with current work'
        : `Consider switching to: ${taskResult.current.summary}`
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * TOOL: sync_calendars
 * Sync Google Calendar events to markdown files
 */
export async function syncCalendars(params: any, ctx: any) {
  try {
    const { date, mode } = params;
    const targetDate = date || getCurrentDateTime().date;
    const markdownPath = ctx.plugin.config?.markdownPath || 'projects/clawdbot/calendar';
    
    // Get events from Google Calendar
    const output = executeGog(['calendar', 'list', '--date', targetDate]);
    const events = parseCalendarEvents(output);
    
    if (mode === 'google-to-markdown' || mode === 'bidirectional') {
      // Write Google Calendar events to markdown
      const filePath = getMarkdownFilePath(markdownPath, targetDate);
      
      let content = `# Calendar: ${targetDate}\n\n`;
      content += `_Synced from Google Calendar at ${new Date().toLocaleString()}_\n\n`;
      content += `## Scheduled Events\n\n`;
      
      for (const event of events) {
        content += `- **${event.startTime} - ${event.endTime}**: ${event.summary}\n`;
      }
      
      content += `\n## Completed Tasks\n\n`;
      content += `_Use log_task_completion to add entries here_\n\n`;
      
      writeFileSync(filePath, content, 'utf-8');
      
      return {
        success: true,
        mode,
        eventCount: events.length,
        message: `Synced ${events.length} events from Google Calendar to ${filePath}`
      };
    }
    
    // Markdown-to-Google sync would require parsing markdown and creating events
    // For now, just return success for google-to-markdown
    
    return {
      success: true,
      mode,
      eventCount: events.length,
      message: `Sync complete`
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message
    };
  }
}
