/**
 * AI-callable memory tools
 */

import { PluginContext, ToolDefinition, ToolResult } from '@openclaw/plugin-api';
import * as fs from 'fs/promises';
import * as path from 'path';

interface MemoryEntry {
  id: string;
  content: string;
  tags: string[];
  timestamp: number;
  project?: string;
  links?: string[]; // IDs of related memories
  source?: string; // Where this came from (conversation, manual, auto-capture)
}

interface MemoryIndex {
  entries: Record<string, MemoryEntry>;
  lastUpdated: number;
}

export function registerMemoryTools(context: PluginContext, config: any): void {
  const memoryDir = context.workspace.resolve(config.memoryPath);
  const indexPath = path.join(memoryDir, '.memory-index.json');

  // Helper: Load memory index
  async function loadIndex(): Promise<MemoryIndex> {
    try {
      const data = await fs.readFile(indexPath, 'utf-8');
      return JSON.parse(data);
    } catch {
      return { entries: {}, lastUpdated: Date.now() };
    }
  }

  // Helper: Save memory index
  async function saveIndex(index: MemoryIndex): Promise<void> {
    index.lastUpdated = Date.now();
    await fs.writeFile(indexPath, JSON.stringify(index, null, 2), 'utf-8');
  }

  // Helper: Detect project from content
  function detectProject(content: string): string | undefined {
    const lower = content.toLowerCase();
    if (lower.includes('merchant os') || lower.includes('merchantos')) return 'Merchant OS';
    if (lower.includes('scrooge books') || lower.includes('scrooge')) return 'Scrooge Books';
    if (lower.includes('clawdbot') || lower.includes('ike')) return 'Clawdbot';
    return undefined;
  }

  // Helper: Calculate relevance score
  function calculateRelevance(entry: MemoryEntry, query: string, includeRecency: boolean = true): number {
    const lower = entry.content.toLowerCase();
    const queryTerms = query.toLowerCase().split(/\s+/);
    
    // Text matching score
    let textScore = 0;
    queryTerms.forEach(term => {
      if (lower.includes(term)) textScore += 1;
      entry.tags.forEach(tag => {
        if (tag.toLowerCase().includes(term)) textScore += 2; // Tags weigh more
      });
    });

    // Recency score (decay over 30 days)
    let recencyScore = 0;
    if (includeRecency && config.smartRanking) {
      const ageMs = Date.now() - entry.timestamp;
      const ageDays = ageMs / (1000 * 60 * 60 * 24);
      recencyScore = Math.max(0, 1 - (ageDays / 30));
    }

    return textScore + (recencyScore * 3); // Recency multiplier
  }

  // Tool 1: smart_recall - Context-aware memory search
  context.tools.register({
    name: 'smart_recall',
    description: 'Search memories with enhanced ranking (recency + relevance). Returns most relevant memories for the given query.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search query (keywords, topic, or question)'
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Filter by tags (optional)'
        },
        project: {
          type: 'string',
          description: 'Filter by project: "Merchant OS", "Scrooge Books", or "Clawdbot" (optional)'
        },
        limit: {
          type: 'number',
          description: `Max memories to return (default: ${config.maxMemories})`
        }
      },
      required: ['query']
    },
    handler: async (params: any): Promise<ToolResult> => {
      try {
        const index = await loadIndex();
        const { query, tags = [], project, limit = config.maxMemories } = params;

        // Filter and rank
        let results = Object.values(index.entries)
          .filter(entry => {
            if (tags.length > 0 && !tags.some((t: string) => entry.tags.includes(t))) return false;
            if (project && entry.project !== project) return false;
            return true;
          })
          .map(entry => ({
            ...entry,
            score: calculateRelevance(entry, query, config.smartRanking)
          }))
          .filter(entry => entry.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, limit);

        if (results.length === 0) {
          return {
            success: true,
            data: {
              memories: [],
              message: 'No relevant memories found'
            }
          };
        }

        return {
          success: true,
          data: {
            memories: results.map(r => ({
              id: r.id,
              content: r.content,
              tags: r.tags,
              project: r.project,
              timestamp: new Date(r.timestamp).toISOString(),
              score: r.score.toFixed(2)
            })),
            count: results.length
          }
        };
      } catch (error: any) {
        return { success: false, error: error.message };
      }
    }
  });

  // Tool 2: create_memory - Save important context with tags
  context.tools.register({
    name: 'create_memory',
    description: 'Create a new memory entry with content, tags, and optional project association',
    parameters: {
      type: 'object',
      properties: {
        content: {
          type: 'string',
          description: 'Memory content (what to remember)'
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Tags for categorization'
        },
        project: {
          type: 'string',
          description: 'Associated project (auto-detected if not provided)'
        },
        source: {
          type: 'string',
          description: 'Source of memory (e.g., "conversation", "manual")'
        }
      },
      required: ['content']
    },
    handler: async (params: any): Promise<ToolResult> => {
      try {
        const index = await loadIndex();
        const { content, tags = [], source = 'manual' } = params;
        
        // Auto-detect project if enabled and not provided
        let project = params.project;
        if (!project && config.projectTags) {
          project = detectProject(content);
        }

        // Generate ID
        const id = `mem_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        const entry: MemoryEntry = {
          id,
          content,
          tags,
          timestamp: Date.now(),
          project,
          source,
          links: []
        };

        index.entries[id] = entry;
        await saveIndex(index);

        context.logger.info(`[memory] Created: ${id} (project: ${project || 'none'}, tags: ${tags.join(', ')})`);

        return {
          success: true,
          data: {
            id,
            message: `Memory created: ${id}`,
            project,
            tags
          }
        };
      } catch (error: any) {
        return { success: false, error: error.message };
      }
    }
  });

  // Tool 3: link_memories - Connect related memories
  context.tools.register({
    name: 'link_memories',
    description: 'Create bidirectional links between related memories',
    parameters: {
      type: 'object',
      properties: {
        memoryId1: {
          type: 'string',
          description: 'First memory ID'
        },
        memoryId2: {
          type: 'string',
          description: 'Second memory ID'
        }
      },
      required: ['memoryId1', 'memoryId2']
    },
    handler: async (params: any): Promise<ToolResult> => {
      try {
        const index = await loadIndex();
        const { memoryId1, memoryId2 } = params;

        if (!index.entries[memoryId1] || !index.entries[memoryId2]) {
          return { success: false, error: 'One or both memory IDs not found' };
        }

        // Add bidirectional links
        if (!index.entries[memoryId1].links) index.entries[memoryId1].links = [];
        if (!index.entries[memoryId2].links) index.entries[memoryId2].links = [];

        if (!index.entries[memoryId1].links.includes(memoryId2)) {
          index.entries[memoryId1].links.push(memoryId2);
        }
        if (!index.entries[memoryId2].links.includes(memoryId1)) {
          index.entries[memoryId2].links.push(memoryId1);
        }

        await saveIndex(index);

        return {
          success: true,
          data: {
            message: `Linked ${memoryId1} ↔ ${memoryId2}`
          }
        };
      } catch (error: any) {
        return { success: false, error: error.message };
      }
    }
  });

  // Tool 4: get_related - Find memories related to current context
  context.tools.register({
    name: 'get_related',
    description: 'Find memories related to a given memory ID (follows links)',
    parameters: {
      type: 'object',
      properties: {
        memoryId: {
          type: 'string',
          description: 'Memory ID to find relations for'
        },
        depth: {
          type: 'number',
          description: 'How many levels of links to follow (default: 1)'
        }
      },
      required: ['memoryId']
    },
    handler: async (params: any): Promise<ToolResult> => {
      try {
        const index = await loadIndex();
        const { memoryId, depth = 1 } = params;

        if (!index.entries[memoryId]) {
          return { success: false, error: 'Memory ID not found' };
        }

        const related = new Set<string>();
        const queue: Array<{ id: string; currentDepth: number }> = [{ id: memoryId, currentDepth: 0 }];
        const visited = new Set<string>([memoryId]);

        while (queue.length > 0) {
          const { id, currentDepth } = queue.shift()!;
          
          if (currentDepth >= depth) continue;

          const entry = index.entries[id];
          if (!entry.links) continue;

          for (const linkId of entry.links) {
            if (!visited.has(linkId)) {
              visited.add(linkId);
              related.add(linkId);
              queue.push({ id: linkId, currentDepth: currentDepth + 1 });
            }
          }
        }

        const relatedMemories = Array.from(related).map(id => {
          const entry = index.entries[id];
          return {
            id,
            content: entry.content,
            tags: entry.tags,
            project: entry.project,
            timestamp: new Date(entry.timestamp).toISOString()
          };
        });

        return {
          success: true,
          data: {
            related: relatedMemories,
            count: relatedMemories.length
          }
        };
      } catch (error: any) {
        return { success: false, error: error.message };
      }
    }
  });

  // Tool 5: tag_memory - Add tags to existing memory
  context.tools.register({
    name: 'tag_memory',
    description: 'Add or remove tags from an existing memory',
    parameters: {
      type: 'object',
      properties: {
        memoryId: {
          type: 'string',
          description: 'Memory ID to tag'
        },
        addTags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Tags to add'
        },
        removeTags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Tags to remove'
        }
      },
      required: ['memoryId']
    },
    handler: async (params: any): Promise<ToolResult> => {
      try {
        const index = await loadIndex();
        const { memoryId, addTags = [], removeTags = [] } = params;

        if (!index.entries[memoryId]) {
          return { success: false, error: 'Memory ID not found' };
        }

        const entry = index.entries[memoryId];
        
        // Add tags
        addTags.forEach((tag: string) => {
          if (!entry.tags.includes(tag)) {
            entry.tags.push(tag);
          }
        });

        // Remove tags
        entry.tags = entry.tags.filter((tag: string) => !removeTags.includes(tag));

        await saveIndex(index);

        return {
          success: true,
          data: {
            message: `Updated tags for ${memoryId}`,
            tags: entry.tags
          }
        };
      } catch (error: any) {
        return { success: false, error: error.message };
      }
    }
  });

  // Tool 6: auto_summarize - Summarize long conversations
  context.tools.register({
    name: 'auto_summarize',
    description: 'Summarize a conversation and save key points as memories',
    parameters: {
      type: 'object',
      properties: {
        conversationText: {
          type: 'string',
          description: 'Full conversation text to summarize'
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Tags to apply to generated memories'
        },
        extractDecisions: {
          type: 'boolean',
          description: 'Extract key decisions as separate memories (default: true)'
        }
      },
      required: ['conversationText']
    },
    handler: async (params: any): Promise<ToolResult> => {
      try {
        const { conversationText, tags = ['summary'], extractDecisions = true } = params;
        const index = await loadIndex();

        // Simple extraction: look for decision keywords
        const decisions: string[] = [];
        const lines = conversationText.split('\n');
        
        if (extractDecisions) {
          for (const line of lines) {
            const lower = line.toLowerCase();
            if (config.decisionKeywords.some((kw: string) => lower.includes(kw))) {
              decisions.push(line.trim());
            }
          }
        }

        // Create summary memory
        const summaryId = `mem_${Date.now()}_summary`;
        const project = detectProject(conversationText);
        
        index.entries[summaryId] = {
          id: summaryId,
          content: `Conversation summary:\n\n${conversationText.substring(0, 500)}...`,
          tags: [...tags, 'auto-summary'],
          timestamp: Date.now(),
          project,
          source: 'auto-summarize',
          links: []
        };

        // Create decision memories
        const decisionIds: string[] = [];
        for (const decision of decisions) {
          const decId = `mem_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
          index.entries[decId] = {
            id: decId,
            content: decision,
            tags: [...tags, 'decision', 'auto-captured'],
            timestamp: Date.now(),
            project,
            source: 'auto-summarize',
            links: [summaryId]
          };
          decisionIds.push(decId);
          
          // Link back to summary
          if (!index.entries[summaryId].links) index.entries[summaryId].links = [];
          index.entries[summaryId].links.push(decId);
        }

        await saveIndex(index);

        return {
          success: true,
          data: {
            summaryId,
            decisionIds,
            decisionsExtracted: decisions.length,
            message: `Created summary and extracted ${decisions.length} decisions`
          }
        };
      } catch (error: any) {
        return { success: false, error: error.message };
      }
    }
  });
}
