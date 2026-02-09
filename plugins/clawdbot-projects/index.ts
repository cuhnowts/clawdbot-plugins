/**
 * clawdbot-projects - OpenClaw Plugin
 * PROJECT.md file management and project tracking system
 */

import { ProjectTools } from './tools/project-tools';
import { ProjectCommands } from './commands/project-commands';

export interface PluginConfig {
  projectsPath: string;
  masterProjectFile: string;
  workspaceRoot: string;
}

export interface OpenClawPlugin {
  name: string;
  version: string;
  initialize: (config: PluginConfig) => Promise<void>;
  tools: Record<string, Function>;
  commands: Record<string, Function>;
}

class ClawdbotProjectsPlugin implements OpenClawPlugin {
  name = 'clawdbot-projects';
  version = '1.0.0';
  
  private config: PluginConfig = {
    projectsPath: 'projects/',
    masterProjectFile: 'MASTER_PROJECTS.md',
    workspaceRoot: '~/clawd'
  };
  
  private projectTools!: ProjectTools;
  private projectCommands!: ProjectCommands;
  
  async initialize(config: Partial<PluginConfig> = {}): Promise<void> {
    // Merge provided config with defaults
    this.config = { ...this.config, ...config };
    
    // Initialize tools and commands
    this.projectTools = new ProjectTools(this.config);
    this.projectCommands = new ProjectCommands(this.config, this.projectTools);
    
    console.log(`[${this.name}] Initialized with config:`, this.config);
  }
  
  get tools() {
    return {
      get_project_status: this.projectTools.getProjectStatus.bind(this.projectTools),
      list_projects: this.projectTools.listProjects.bind(this.projectTools),
      update_task: this.projectTools.updateTask.bind(this.projectTools),
      create_deliverable: this.projectTools.createDeliverable.bind(this.projectTools),
      check_blockers: this.projectTools.checkBlockers.bind(this.projectTools),
      get_weekly_tasks: this.projectTools.getWeeklyTasks.bind(this.projectTools)
    };
  }
  
  get commands() {
    return {
      project: this.projectCommands.project.bind(this.projectCommands),
      projects: this.projectCommands.projects.bind(this.projectCommands),
      tasks: this.projectCommands.tasks.bind(this.projectCommands)
    };
  }
}

// Export plugin instance
export default new ClawdbotProjectsPlugin();
