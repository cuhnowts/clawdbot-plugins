/**
 * Project Tools - AI-callable tools for PROJECT.md management
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { existsSync } from 'fs';

export interface PluginConfig {
  projectsPath: string;
  masterProjectFile: string;
  workspaceRoot: string;
}

export interface ProjectInfo {
  name: string;
  path: string;
  priority: string;
  phase: string;
  description: string;
}

export interface TaskInfo {
  project: string;
  description: string;
  status: 'pending' | 'in-progress' | 'complete' | 'blocked';
  weekDay?: string;
  blockReason?: string;
}

export class ProjectTools {
  constructor(private config: PluginConfig) {}
  
  /**
   * Expand tilde in path to home directory
   */
  private expandPath(filePath: string): string {
    if (filePath.startsWith('~/')) {
      return path.join(process.env.HOME || '', filePath.slice(2));
    }
    return filePath;
  }
  
  /**
   * Get full path to a project file
   */
  private getProjectPath(projectName: string, fileName: string = 'PROJECT.md'): string {
    const root = this.expandPath(this.config.workspaceRoot);
    return path.join(root, this.config.projectsPath, projectName, fileName);
  }
  
  /**
   * Get path to master projects file
   */
  private getMasterProjectPath(): string {
    const root = this.expandPath(this.config.workspaceRoot);
    return path.join(root, this.config.masterProjectFile);
  }
  
  /**
   * Read and parse a PROJECT.md file
   */
  async getProjectStatus(params: { projectName: string }): Promise<any> {
    try {
      const projectPath = this.getProjectPath(params.projectName);
      
      if (!existsSync(projectPath)) {
        return {
          error: `Project not found: ${params.projectName}`,
          path: projectPath
        };
      }
      
      const content = await fs.readFile(projectPath, 'utf-8');
      
      // Parse the PROJECT.md file
      const parsed = this.parseProjectFile(content, params.projectName);
      
      return {
        project: params.projectName,
        path: projectPath,
        ...parsed
      };
    } catch (error) {
      return {
        error: `Failed to read project: ${error instanceof Error ? error.message : String(error)}`,
        project: params.projectName
      };
    }
  }
  
  /**
   * Parse PROJECT.md content into structured data
   */
  private parseProjectFile(content: string, projectName: string): any {
    const lines = content.split('\n');
    const result: any = {
      overview: '',
      currentStatus: { completed: [], inProgress: [], blocked: [] },
      weeklyTasks: [],
      technicalDebt: [],
      metrics: {},
      issues: []
    };
    
    let currentSection = '';
    let currentSubsection = '';
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // Track sections
      if (line.startsWith('## ')) {
        currentSection = line.replace('## ', '').replace(/[📋📊🎯🏗️📅💰📈🔗📝🤝🔄]/g, '').trim();
        currentSubsection = '';
      } else if (line.startsWith('### ')) {
        currentSubsection = line.replace('### ', '').replace(/[✅🟡⚠️🔴]/g, '').trim();
      }
      
      // Extract tasks from "Current Status" section
      if (currentSection.includes('Current Status')) {
        const taskMatch = line.match(/^- \[([ x])\] (.+)/);
        if (taskMatch) {
          const status = taskMatch[1] === 'x' ? 'complete' : 'pending';
          const description = taskMatch[2];
          
          if (currentSubsection.includes('Completed')) {
            result.currentStatus.completed.push(description);
          } else if (currentSubsection.includes('In Progress')) {
            result.currentStatus.inProgress.push(description);
          } else if (currentSubsection.includes('Blocked')) {
            result.currentStatus.blocked.push(description);
          }
        }
      }
      
      // Extract weekly tasks
      if (currentSection.includes('Weekly Task Tracker')) {
        const taskMatch = line.match(/^- \[([ x])\] (.+)/);
        if (taskMatch && currentSubsection) {
          result.weeklyTasks.push({
            day: currentSubsection,
            status: taskMatch[1] === 'x' ? 'complete' : 'pending',
            description: taskMatch[2]
          });
        }
      }
      
      // Extract issues
      const issueMatch = line.match(/^\d+\.\s+\*\*Issue #(\d+):\*\*\s+(.+)/);
      if (issueMatch && currentSection.includes('Open Issues')) {
        result.issues.push({
          number: issueMatch[1],
          title: issueMatch[2].replace(/⚠️|🔴/g, '').trim()
        });
      }
    }
    
    return result;
  }
  
  /**
   * Get all active projects from MASTER_PROJECTS.md
   */
  async listProjects(): Promise<any> {
    try {
      const masterPath = this.getMasterProjectPath();
      
      if (!existsSync(masterPath)) {
        return {
          error: 'Master projects file not found',
          path: masterPath
        };
      }
      
      const content = await fs.readFile(masterPath, 'utf-8');
      const projects = this.parseMasterProjects(content);
      
      return {
        projects,
        count: projects.length,
        path: masterPath
      };
    } catch (error) {
      return {
        error: `Failed to list projects: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }
  
  /**
   * Parse MASTER_PROJECTS.md to extract project list
   */
  private parseMasterProjects(content: string): ProjectInfo[] {
    const projects: ProjectInfo[] = [];
    const lines = content.split('\n');
    
    let currentProject: Partial<ProjectInfo> | null = null;
    
    for (const line of lines) {
      // Match project headers like "## 1. Merchant OS (Priority: HIGH)"
      const headerMatch = line.match(/^##\s+\d+\.\s+(.+?)\s+\(Priority:\s+(\w+)\)/);
      if (headerMatch) {
        if (currentProject && currentProject.name) {
          projects.push(currentProject as ProjectInfo);
        }
        currentProject = {
          name: headerMatch[1],
          priority: headerMatch[2],
          description: '',
          path: '',
          phase: ''
        };
      }
      
      // Extract location
      const locationMatch = line.match(/\*\*Location:\*\*\s+`(.+?)`/);
      if (locationMatch && currentProject) {
        currentProject.path = locationMatch[1];
      }
      
      // Extract phase
      const phaseMatch = line.match(/\*\*Phase:\*\*\s+(.+)/);
      if (phaseMatch && currentProject) {
        currentProject.phase = phaseMatch[1];
      }
      
      // Extract "What It Is" description
      if (line.startsWith('### What It Is') && currentProject) {
        // Description is in the next non-empty line
        currentProject.description = '';
      } else if (currentProject && currentProject.description === '' && line.trim() && !line.startsWith('#') && !line.startsWith('**')) {
        currentProject.description = line.trim();
      }
    }
    
    // Add the last project
    if (currentProject && currentProject.name) {
      projects.push(currentProject as ProjectInfo);
    }
    
    return projects;
  }
  
  /**
   * Update a task status in PROJECT.md
   */
  async updateTask(params: {
    projectName: string;
    taskDescription: string;
    status: 'complete' | 'in-progress' | 'blocked';
    blockReason?: string;
  }): Promise<any> {
    try {
      const projectPath = this.getProjectPath(params.projectName);
      
      if (!existsSync(projectPath)) {
        return {
          error: `Project not found: ${params.projectName}`,
          path: projectPath
        };
      }
      
      let content = await fs.readFile(projectPath, 'utf-8');
      const lines = content.split('\n');
      let updated = false;
      let lineNumber = -1;
      
      // Find and update the task
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const taskMatch = line.match(/^- \[([ x])\] (.+)/);
        
        if (taskMatch && taskMatch[2].includes(params.taskDescription)) {
          lineNumber = i;
          
          if (params.status === 'complete') {
            lines[i] = line.replace(/\[([ x])\]/, '[x]');
          } else if (params.status === 'in-progress') {
            lines[i] = line.replace(/\[([ x])\]/, '[ ]');
            // Move to "In Progress" section if needed
          } else if (params.status === 'blocked') {
            lines[i] = line.replace(/\[([ x])\]/, '[ ]');
            if (params.blockReason) {
              lines[i] += ` ⚠️ BLOCKED: ${params.blockReason}`;
            }
          }
          
          updated = true;
          break;
        }
      }
      
      if (!updated) {
        return {
          error: `Task not found: ${params.taskDescription}`,
          project: params.projectName
        };
      }
      
      // Write back to file
      await fs.writeFile(projectPath, lines.join('\n'), 'utf-8');
      
      return {
        success: true,
        project: params.projectName,
        task: params.taskDescription,
        status: params.status,
        lineNumber: lineNumber + 1
      };
    } catch (error) {
      return {
        error: `Failed to update task: ${error instanceof Error ? error.message : String(error)}`,
        project: params.projectName
      };
    }
  }
  
  /**
   * Create a deliverable file in the project deliverables folder
   */
  async createDeliverable(params: {
    projectName: string;
    fileName: string;
    content: string;
    subfolder?: string;
  }): Promise<any> {
    try {
      const root = this.expandPath(this.config.workspaceRoot);
      const projectDir = path.join(root, this.config.projectsPath, params.projectName);
      
      if (!existsSync(projectDir)) {
        return {
          error: `Project directory not found: ${params.projectName}`,
          path: projectDir
        };
      }
      
      // Create deliverables directory if it doesn't exist
      const deliverablesDir = params.subfolder
        ? path.join(projectDir, 'deliverables', params.subfolder)
        : path.join(projectDir, 'deliverables');
      
      await fs.mkdir(deliverablesDir, { recursive: true });
      
      // Write the file
      const filePath = path.join(deliverablesDir, params.fileName);
      await fs.writeFile(filePath, params.content, 'utf-8');
      
      return {
        success: true,
        project: params.projectName,
        file: params.fileName,
        path: filePath,
        size: params.content.length
      };
    } catch (error) {
      return {
        error: `Failed to create deliverable: ${error instanceof Error ? error.message : String(error)}`,
        project: params.projectName
      };
    }
  }
  
  /**
   * Find all blocked tasks across all projects
   */
  async checkBlockers(): Promise<any> {
    try {
      const { projects } = await this.listProjects();
      
      if (!projects || projects.length === 0) {
        return { blockers: [], count: 0 };
      }
      
      const blockers: any[] = [];
      
      for (const project of projects) {
        const status = await this.getProjectStatus({ projectName: project.name });
        
        if (status.currentStatus && status.currentStatus.blocked) {
          for (const task of status.currentStatus.blocked) {
            blockers.push({
              project: project.name,
              task,
              priority: project.priority
            });
          }
        }
        
        // Also check for BLOCKED markers in weekly tasks
        if (status.weeklyTasks) {
          for (const task of status.weeklyTasks) {
            if (task.description.includes('BLOCKED')) {
              blockers.push({
                project: project.name,
                task: task.description,
                day: task.day,
                priority: project.priority
              });
            }
          }
        }
      }
      
      return {
        blockers,
        count: blockers.length
      };
    } catch (error) {
      return {
        error: `Failed to check blockers: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }
  
  /**
   * Get tasks for the current week (or offset week)
   */
  async getWeeklyTasks(params: { weekOffset?: number } = {}): Promise<any> {
    try {
      const offset = params.weekOffset || 0;
      const { projects } = await this.listProjects();
      
      if (!projects || projects.length === 0) {
        return { tasks: [], count: 0 };
      }
      
      const weeklyTasks: any[] = [];
      const targetWeek = this.getWeekString(offset);
      
      for (const project of projects) {
        const status = await this.getProjectStatus({ projectName: project.name });
        
        if (status.weeklyTasks) {
          for (const task of status.weeklyTasks) {
            weeklyTasks.push({
              project: project.name,
              priority: project.priority,
              ...task
            });
          }
        }
      }
      
      return {
        tasks: weeklyTasks,
        count: weeklyTasks.length,
        week: targetWeek
      };
    } catch (error) {
      return {
        error: `Failed to get weekly tasks: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }
  
  /**
   * Get week string for offset (e.g., "Week of Feb 8-14, 2026")
   */
  private getWeekString(offset: number): string {
    const now = new Date();
    const targetDate = new Date(now.getTime() + offset * 7 * 24 * 60 * 60 * 1000);
    
    // Get Monday of the week
    const day = targetDate.getDay();
    const diff = targetDate.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(targetDate.setDate(diff));
    
    // Get Sunday
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    return `Week of ${monthNames[monday.getMonth()]} ${monday.getDate()}-${sunday.getDate()}, ${monday.getFullYear()}`;
  }
}
