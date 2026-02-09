import { execSync } from 'child_process';

/**
 * Execute gog CLI and return output
 */
function executeGog(args: string[]): string {
  try {
    const cmd = `gog ${args.join(' ')}`;
    return execSync(cmd, { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
  } catch (error: any) {
    throw new Error(`gog command failed: ${error.message}`);
  }
}

/**
 * Format calendar output for display
 */
function formatCalendarOutput(output: string): string {
  const lines = output.split('\n').filter(line => line.trim());
  
  if (lines.length === 0) {
    return '📅 No events scheduled for today';
  }
  
  let formatted = '📅 **Today\'s Schedule**\n\n';
  
  for (const line of lines) {
    // Parse event line: "2026-02-08 14:00 - 15:00 | Project work"
    const match = line.match(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})\s*\|\s*(.+)$/);
    if (match) {
      const [_, date, start, end, summary] = match;
      formatted += `🕐 **${start} - ${end}**: ${summary}\n`;
    } else {
      formatted += `${line}\n`;
    }
  }
  
  return formatted;
}

/**
 * Get current time in HH:MM format
 */
function getCurrentTime(): string {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Compare time strings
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
 * Parse calendar events from gog output
 */
function parseCalendarEvents(output: string): any[] {
  const lines = output.split('\n').filter(line => line.trim());
  const events: any[] = [];
  
  for (const line of lines) {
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
 * COMMAND: /calendar
 * Show today's schedule from Google Calendar
 */
export async function calendarCommand(args: string[], ctx: any): Promise<string> {
  try {
    const today = new Date().toISOString().split('T')[0];
    const output = executeGog(['calendar', 'list', '--date', today]);
    
    return formatCalendarOutput(output);
  } catch (error: any) {
    return `❌ Failed to fetch calendar: ${error.message}`;
  }
}

/**
 * COMMAND: /task
 * Show the current task based on Google Calendar
 */
export async function taskCommand(args: string[], ctx: any): Promise<string> {
  try {
    const today = new Date().toISOString().split('T')[0];
    const currentTime = getCurrentTime();
    
    const output = executeGog(['calendar', 'list', '--date', today]);
    const events = parseCalendarEvents(output);
    
    // Find current event
    const currentEvent = events.find(event => {
      return compareTime(event.startTime, currentTime) <= 0 &&
             compareTime(currentTime, event.endTime) < 0;
    });
    
    if (currentEvent) {
      return `⏰ **Current Task** (${currentTime})\n\n` +
             `📌 ${currentEvent.summary}\n` +
             `🕐 ${currentEvent.startTime} - ${currentEvent.endTime}\n\n` +
             `_Use \`log_task_completion\` tool to mark complete_`;
    }
    
    // Find next event
    const nextEvent = events.find(e => compareTime(e.startTime, currentTime) > 0);
    
    if (nextEvent) {
      return `✅ No task scheduled right now (${currentTime})\n\n` +
             `**Next up:**\n` +
             `📌 ${nextEvent.summary}\n` +
             `🕐 ${nextEvent.startTime} - ${nextEvent.endTime}`;
    }
    
    return `✅ No tasks scheduled for the rest of today`;
  } catch (error: any) {
    return `❌ Failed to fetch current task: ${error.message}`;
  }
}
