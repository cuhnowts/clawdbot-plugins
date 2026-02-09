/**
 * Project Commands - Slash commands for project management
 */

import { ProjectTools } from '../tools/project-tools';
import { PluginConfig } from '../tools/project-tools';

export class ProjectCommands {
  constructor(
    private config: PluginConfig,
    private tools: ProjectTools
  ) {}
  
  /**
   * /project <name> - Show project status
   */
  async project(args: string[]): Promise<string> {
    if (args.length === 0) {
      return '❌ Usage: /project <name>\n\nExample: /project merchant-os';
    }
    
    const projectName = args[0];
    const result = await this.tools.getProjectStatus({ projectName });
    
    if (result.error) {
      return `❌ ${result.error}`;
    }
    
    // Format the output
    let output = `# 📊 ${projectName}\n\n`;
    
    // Current Status
    if (result.currentStatus) {
      const { completed, inProgress, blocked } = result.currentStatus;
      
      output += '## Current Status\n\n';
      
      if (completed.length > 0) {
        output += '### ✅ Completed\n';
        completed.forEach((task: string) => {
          output += `- ${task}\n`;
        });
        output += '\n';
      }
      
      if (inProgress.length > 0) {
        output += '### 🟡 In Progress\n';
        inProgress.forEach((task: string) => {
          output += `- ${task}\n`;
        });
        output += '\n';
      }
      
      if (blocked.length > 0) {
        output += '### ⚠️ Blocked\n';
        blocked.forEach((task: string) => {
          output += `- ${task}\n`;
        });
        output += '\n';
      }
    }
    
    // Weekly Tasks
    if (result.weeklyTasks && result.weeklyTasks.length > 0) {
      output += '## 📅 This Week\n\n';
      
      const tasksByDay: Record<string, any[]> = {};
      result.weeklyTasks.forEach((task: any) => {
        if (!tasksByDay[task.day]) {
          tasksByDay[task.day] = [];
        }
        tasksByDay[task.day].push(task);
      });
      
      for (const [day, tasks] of Object.entries(tasksByDay)) {
        output += `### ${day}\n`;
        tasks.forEach(task => {
          const checkbox = task.status === 'complete' ? '[x]' : '[ ]';
          output += `- ${checkbox} ${task.description}\n`;
        });
        output += '\n';
      }
    }
    
    // Issues
    if (result.issues && result.issues.length > 0) {
      output += '## 🔗 Open Issues\n\n';
      result.issues.forEach((issue: any) => {
        output += `- #${issue.number}: ${issue.title}\n`;
      });
      output += '\n';
    }
    
    output += `\n_Path: ${result.path}_`;
    
    return output;
  }
  
  /**
   * /projects - List all projects
   */
  async projects(): Promise<string> {
    const result = await this.tools.listProjects();
    
    if (result.error) {
      return `❌ ${result.error}`;
    }
    
    if (result.count === 0) {
      return '📭 No active projects found.';
    }
    
    let output = `# 📂 Active Projects (${result.count})\n\n`;
    
    // Sort by priority
    const priorityOrder: Record<string, number> = { HIGH: 1, MEDIUM: 2, LOW: 3 };
    const sorted = result.projects.sort((a: any, b: any) => {
      return (priorityOrder[a.priority] || 99) - (priorityOrder[b.priority] || 99);
    });
    
    sorted.forEach((project: any, index: number) => {
      const priorityEmoji = project.priority === 'HIGH' ? '🔴' : project.priority === 'MEDIUM' ? '🟡' : '🟢';
      
      output += `## ${index + 1}. ${project.name} ${priorityEmoji}\n\n`;
      output += `**Priority:** ${project.priority}  \n`;
      output += `**Phase:** ${project.phase}  \n`;
      output += `**Location:** \`${project.path}\`\n\n`;
      
      if (project.description) {
        output += `${project.description}\n\n`;
      }
      
      output += `_Use \`/project ${project.name}\` for details_\n\n`;
      output += '---\n\n';
    });
    
    return output;
  }
  
  /**
   * /tasks - Show all tasks across projects
   */
  async tasks(): Promise<string> {
    const weeklyResult = await this.tools.getWeeklyTasks();
    const blockersResult = await this.tools.checkBlockers();
    
    let output = '# 📋 All Tasks\n\n';
    
    // Show blockers first (if any)
    if (blockersResult.count > 0) {
      output += `## ⚠️ Blocked Tasks (${blockersResult.count})\n\n`;
      
      blockersResult.blockers.forEach((blocker: any) => {
        const priorityEmoji = blocker.priority === 'HIGH' ? '🔴' : blocker.priority === 'MEDIUM' ? '🟡' : '🟢';
        output += `### ${blocker.project} ${priorityEmoji}\n`;
        output += `- ${blocker.task}\n`;
        if (blocker.day) {
          output += `  _Scheduled: ${blocker.day}_\n`;
        }
        output += '\n';
      });
      
      output += '---\n\n';
    }
    
    // Show weekly tasks
    if (weeklyResult.count > 0) {
      output += `## 📅 ${weeklyResult.week}\n\n`;
      
      // Group by project
      const tasksByProject: Record<string, any[]> = {};
      weeklyResult.tasks.forEach((task: any) => {
        if (!tasksByProject[task.project]) {
          tasksByProject[task.project] = [];
        }
        tasksByProject[task.project].push(task);
      });
      
      for (const [project, tasks] of Object.entries(tasksByProject)) {
        const priority = tasks[0]?.priority;
        const priorityEmoji = priority === 'HIGH' ? '🔴' : priority === 'MEDIUM' ? '🟡' : '🟢';
        
        output += `### ${project} ${priorityEmoji}\n\n`;
        
        // Group by day
        const tasksByDay: Record<string, any[]> = {};
        tasks.forEach((task: any) => {
          if (!tasksByDay[task.day]) {
            tasksByDay[task.day] = [];
          }
          tasksByDay[task.day].push(task);
        });
        
        for (const [day, dayTasks] of Object.entries(tasksByDay)) {
          output += `**${day}**\n`;
          dayTasks.forEach(task => {
            const checkbox = task.status === 'complete' ? '[x]' : '[ ]';
            const blockedMarker = task.description.includes('BLOCKED') ? ' ⚠️' : '';
            output += `- ${checkbox} ${task.description}${blockedMarker}\n`;
          });
          output += '\n';
        }
      }
    } else {
      output += '📭 No weekly tasks found.\n\n';
    }
    
    return output;
  }
}
