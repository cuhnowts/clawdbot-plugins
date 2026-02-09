/**
 * clawdbot-memory - Enhanced memory management plugin
 * 
 * Provides smart memory search, auto-capture, relationship linking,
 * and conversation summarization.
 */

import { Plugin, PluginContext, ToolDefinition } from '@openclaw/plugin-api';
import { registerMemoryTools } from './tools/memory-tools';
import { registerAutoCaptureHooks } from './hooks/auto-capture';

export default class ClawdbotMemoryPlugin implements Plugin {
  name = 'clawdbot-memory';
  version = '1.0.0';

  private config: {
    memoryPath: string;
    autoCapture: boolean;
    projectTags: boolean;
    maxMemories: number;
    smartRanking: boolean;
    decisionKeywords: string[];
  };

  async initialize(context: PluginContext): Promise<void> {
    // Load configuration
    this.config = {
      memoryPath: context.config.get('memoryPath', 'memory/'),
      autoCapture: context.config.get('autoCapture', true),
      projectTags: context.config.get('projectTags', true),
      maxMemories: context.config.get('maxMemories', 5),
      smartRanking: context.config.get('smartRanking', true),
      decisionKeywords: context.config.get('decisionKeywords', [
        'decided', 'decision', 'will use', 'switching to', 'chosen',
        'agreed', 'key takeaway', 'lesson learned', 'important'
      ])
    };

    // Ensure memory directory exists
    const memoryDir = context.workspace.resolve(this.config.memoryPath);
    await context.fs.mkdir(memoryDir, { recursive: true });

    context.logger.info(`[clawdbot-memory] Initialized with memory path: ${this.config.memoryPath}`);
    context.logger.info(`[clawdbot-memory] Auto-capture: ${this.config.autoCapture}, Project tags: ${this.config.projectTags}`);

    // Register tools
    registerMemoryTools(context, this.config);

    // Register hooks if auto-capture is enabled
    if (this.config.autoCapture) {
      registerAutoCaptureHooks(context, this.config);
    }
  }

  async shutdown(context: PluginContext): Promise<void> {
    context.logger.info('[clawdbot-memory] Shutting down');
  }
}
