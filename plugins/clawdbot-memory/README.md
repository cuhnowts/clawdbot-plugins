# clawdbot-memory

**Enhanced memory management plugin for OpenClaw**

Improves on the default memory-core plugin with auto-capture, smart search, relationship linking, and conversation summarization.

## Features

### 🧠 Smart Memory Search
- **Context-aware ranking** combining recency + relevance
- Filter by tags, projects, or keywords
- Better than default memory search

### 🏷️ Auto-Tagging by Project
- Automatically detects and tags memories by project:
  - **Merchant OS**
  - **Scrooge Books**
  - **Clawdbot**
- Manual project override available

### 🔗 Memory Relationships
- Link related memories together
- Traverse memory graph to find connected context
- Bidirectional links maintained automatically

### 📝 Auto-Capture
- Automatically saves important decisions from conversations
- Keyword-triggered (configurable)
- Captures context without manual intervention

### 📊 Conversation Summarization
- Summarize long conversations
- Extract key decisions as separate memories
- Link summary to extracted decisions

## Tools

### `smart_recall`
Search memories with enhanced ranking.

**Parameters:**
- `query` (string, required) - Search query
- `tags` (array, optional) - Filter by tags
- `project` (string, optional) - Filter by project
- `limit` (number, optional) - Max results (default: 5)

**Example:**
```typescript
await tools.call('smart_recall', {
  query: 'domain selection strategy',
  project: 'Merchant OS',
  limit: 3
});
```

### `create_memory`
Save a new memory with tags and project association.

**Parameters:**
- `content` (string, required) - Memory content
- `tags` (array, optional) - Categorization tags
- `project` (string, optional) - Associated project (auto-detected if enabled)
- `source` (string, optional) - Source identifier

**Example:**
```typescript
await tools.call('create_memory', {
  content: 'Decided to use Firebase for Merchant OS backend',
  tags: ['decision', 'architecture'],
  project: 'Merchant OS'
});
```

### `link_memories`
Connect two related memories.

**Parameters:**
- `memoryId1` (string, required) - First memory ID
- `memoryId2` (string, required) - Second memory ID

**Example:**
```typescript
await tools.call('link_memories', {
  memoryId1: 'mem_123',
  memoryId2: 'mem_456'
});
```

### `get_related`
Find memories related to a given memory (follows links).

**Parameters:**
- `memoryId` (string, required) - Memory ID
- `depth` (number, optional) - Link depth to traverse (default: 1)

**Example:**
```typescript
await tools.call('get_related', {
  memoryId: 'mem_123',
  depth: 2
});
```

### `tag_memory`
Add or remove tags from existing memory.

**Parameters:**
- `memoryId` (string, required) - Memory ID
- `addTags` (array, optional) - Tags to add
- `removeTags` (array, optional) - Tags to remove

**Example:**
```typescript
await tools.call('tag_memory', {
  memoryId: 'mem_123',
  addTags: ['important', 'milestone'],
  removeTags: ['draft']
});
```

### `auto_summarize`
Summarize a conversation and extract key decisions.

**Parameters:**
- `conversationText` (string, required) - Full conversation
- `tags` (array, optional) - Tags for summary (default: ['summary'])
- `extractDecisions` (boolean, optional) - Extract decisions (default: true)

**Example:**
```typescript
await tools.call('auto_summarize', {
  conversationText: conversationHistory,
  tags: ['weekly-recap'],
  extractDecisions: true
});
```

## Configuration

Edit `openclaw.plugin.json` or use plugin config:

```json
{
  "memoryPath": "memory/",
  "autoCapture": true,
  "projectTags": true,
  "maxMemories": 5,
  "smartRanking": true,
  "decisionKeywords": [
    "decided",
    "decision",
    "will use",
    "switching to",
    "chosen",
    "agreed",
    "key takeaway",
    "lesson learned",
    "important"
  ]
}
```

### Configuration Options

- **memoryPath** (string) - Where to store memory files
- **autoCapture** (boolean) - Enable auto-capture of decisions
- **projectTags** (boolean) - Auto-tag by detected project
- **maxMemories** (number) - Default max search results
- **smartRanking** (boolean) - Use recency + relevance ranking
- **decisionKeywords** (array) - Keywords that trigger auto-capture

## Auto-Capture Hooks

The plugin registers two hooks:

### `message.post`
Triggered after a message is sent. Checks for decision keywords and automatically creates memories.

### `message.pre`
Triggered before processing a message. Can be used for context injection (future enhancement).

## Memory Storage

Memories are stored in a JSON index at `{memoryPath}/.memory-index.json`:

```json
{
  "entries": {
    "mem_123": {
      "id": "mem_123",
      "content": "Decided to use Firebase",
      "tags": ["decision", "architecture"],
      "timestamp": 1707432000000,
      "project": "Merchant OS",
      "source": "manual",
      "links": ["mem_456"]
    }
  },
  "lastUpdated": 1707432000000
}
```

## Enhancements Over Default

1. **Smart Ranking** - Combines text relevance + recency decay
2. **Auto-Tagging** - Detects projects automatically
3. **Relationship Linking** - Connect related memories
4. **Auto-Capture** - No manual memory creation needed
5. **Decision Extraction** - Finds important decisions in conversations
6. **Graph Traversal** - Follow memory links to find context

## Usage Tips

1. **Let auto-capture work** - It will catch decisions automatically
2. **Use tags liberally** - Makes search more effective
3. **Link related memories** - Builds context graph over time
4. **Summarize weekly** - Use `auto_summarize` for weekly recaps
5. **Filter by project** - Keep memories organized

## Integration with MEMORY.md

This plugin complements (doesn't replace) `~/clawd/MEMORY.md`:

- **MEMORY.md** - Human-curated long-term memory
- **clawdbot-memory** - Automated, searchable memory index

Use both together for maximum context retention!

## License

MIT
