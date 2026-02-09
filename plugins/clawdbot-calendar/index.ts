import type { AgentPlugin } from '@openclaw/types';
import { 
  getCurrentTask, 
  logTaskCompletion, 
  createCalendarEvent, 
  verifyProgress, 
  syncCalendars 
} from './tools/calendar-tools.js';
import { calendarCommand, taskCommand } from './commands/calendar-commands.js';

/**
 * Clawdbot Calendar Plugin
 * 
 * Hybrid calendar management system integrating Google Calendar with markdown logs.
 * Enables AI-driven task tracking, time blocking, and productivity monitoring.
 */
export default function clawdbotCalendar(): AgentPlugin {
  return {
    id: 'clawdbot-calendar',
    
    // AI-callable tools
    tools: [
      {
        name: 'get_current_task',
        description: 'Get the scheduled task from Google Calendar for the current time. Returns the active event or next upcoming event.',
        parameters: {
          type: 'object',
          properties: {},
          required: []
        },
        handler: getCurrentTask
      },
      {
        name: 'log_task_completion',
        description: 'Mark a task as complete in the markdown calendar with outputs and notes. Creates daily log entries.',
        parameters: {
          type: 'object',
          properties: {
            task: {
              type: 'string',
              description: 'Name of the completed task'
            },
            outputs: {
              type: 'string',
              description: 'Deliverables or outputs produced (markdown formatted)'
            },
            notes: {
              type: 'string',
              description: 'Additional notes, learnings, or context'
            },
            date: {
              type: 'string',
              description: 'Date in YYYY-MM-DD format (defaults to today)'
            }
          },
          required: ['task']
        },
        handler: logTaskCompletion
      },
      {
        name: 'create_calendar_event',
        description: 'Add a new event to Google Calendar with time blocking. Supports project color coding.',
        parameters: {
          type: 'object',
          properties: {
            summary: {
              type: 'string',
              description: 'Event title/summary'
            },
            date: {
              type: 'string',
              description: 'Date in YYYY-MM-DD format'
            },
            startTime: {
              type: 'string',
              description: 'Start time in HH:MM format (24-hour)'
            },
            endTime: {
              type: 'string',
              description: 'End time in HH:MM format (24-hour)'
            },
            description: {
              type: 'string',
              description: 'Event description or notes'
            },
            project: {
              type: 'string',
              description: 'Project name for color coding (e.g., merchant-os, scrooge-books, clawdbot)'
            }
          },
          required: ['summary', 'date', 'startTime', 'endTime']
        },
        handler: createCalendarEvent
      },
      {
        name: 'verify_progress',
        description: 'Check if current work activity matches the scheduled calendar task. Helps maintain focus and adherence.',
        parameters: {
          type: 'object',
          properties: {
            currentActivity: {
              type: 'string',
              description: 'Description of what you are currently working on'
            }
          },
          required: ['currentActivity']
        },
        handler: verifyProgress
      },
      {
        name: 'sync_calendars',
        description: 'Sync Google Calendar events to markdown files. Supports one-way (Google→markdown) or bidirectional sync.',
        parameters: {
          type: 'object',
          properties: {
            date: {
              type: 'string',
              description: 'Date to sync in YYYY-MM-DD format (defaults to today)'
            },
            mode: {
              type: 'string',
              enum: ['google-to-markdown', 'markdown-to-google', 'bidirectional'],
              description: 'Sync direction',
              default: 'google-to-markdown'
            }
          },
          required: []
        },
        handler: syncCalendars
      }
    ],
    
    // Slash commands
    commands: [
      {
        name: 'calendar',
        description: 'Show today\'s schedule from Google Calendar',
        handler: calendarCommand
      },
      {
        name: 'task',
        description: 'Show the current task based on calendar schedule',
        handler: taskCommand
      }
    ],
    
    // Plugin lifecycle
    onLoad: async (api) => {
      console.log('[clawdbot-calendar] Plugin loaded');
      console.log(`[clawdbot-calendar] Config:`, api.config);
      
      // Validate gog CLI is available
      try {
        const { execSync } = await import('child_process');
        execSync('which gog', { stdio: 'ignore' });
        console.log('[clawdbot-calendar] gog CLI found ✓');
      } catch (error) {
        console.error('[clawdbot-calendar] WARNING: gog CLI not found. Install with: npm install -g gog-cli');
      }
    },
    
    onUnload: async (api) => {
      console.log('[clawdbot-calendar] Plugin unloaded');
    }
  };
}
