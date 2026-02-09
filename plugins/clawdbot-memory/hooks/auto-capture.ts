/**
 * Auto-capture hooks
 * 
 * Intercepts messages to automatically capture important decisions,
 * tag by project, and maintain context.
 */

import { PluginContext, Hook } from '@openclaw/plugin-api';

export function registerAutoCaptureHooks(context: PluginContext, config: any): void {
  
  // Hook: message.post - Capture after message is sent
  context.hooks.register({
    name: 'message.post',
    priority: 10,
    handler: async (hookContext: any) => {
      try {
        const { message, metadata } = hookContext;
        
        if (!message || typeof message !== 'string') return;

        const lower = message.toLowerCase();
        
        // Check if message contains decision keywords
        const hasDecisionKeyword = config.decisionKeywords.some((kw: string) => 
          lower.includes(kw.toLowerCase())
        );

        if (!hasDecisionKeyword) return;

        // Detect project
        let project: string | undefined;
        if (config.projectTags) {
          if (lower.includes('merchant os') || lower.includes('merchantos')) {
            project = 'Merchant OS';
          } else if (lower.includes('scrooge books') || lower.includes('scrooge')) {
            project = 'Scrooge Books';
          } else if (lower.includes('clawdbot') || lower.includes('ike')) {
            project = 'Clawdbot';
          }
        }

        // Extract the decision sentence
        const sentences = message.split(/[.!?]\s+/);
        let decisionText = message;
        
        for (const sentence of sentences) {
          const sentenceLower = sentence.toLowerCase();
          if (config.decisionKeywords.some((kw: string) => sentenceLower.includes(kw.toLowerCase()))) {
            decisionText = sentence.trim();
            break;
          }
        }

        // Call create_memory tool
        const result = await context.tools.call('create_memory', {
          content: decisionText,
          tags: ['decision', 'auto-captured'],
          project,
          source: 'auto-capture'
        });

        if (result.success) {
          context.logger.info(`[auto-capture] Captured decision: ${result.data.id} (project: ${project || 'none'})`);
        }

      } catch (error: any) {
        context.logger.error(`[auto-capture] Error: ${error.message}`);
      }
    }
  });

  // Hook: message.pre - Could be used for context gathering before response
  context.hooks.register({
    name: 'message.pre',
    priority: 10,
    handler: async (hookContext: any) => {
      try {
        const { message } = hookContext;
        
        // Could inject relevant memories into context here
        // For now, just log that we're monitoring
        context.logger.debug('[auto-capture] Pre-message hook triggered');
        
      } catch (error: any) {
        context.logger.error(`[auto-capture] Pre-hook error: ${error.message}`);
      }
    }
  });

  context.logger.info('[auto-capture] Hooks registered (message.pre, message.post)');
}
