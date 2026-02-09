# clawdbot-projects - Usage Examples

Quick reference for using the clawdbot-projects plugin.

## Setup

```typescript
// The plugin auto-initializes with default config
// Override config if needed:
const config = {
  projectsPath: 'projects/',
  masterProjectFile: 'MASTER_PROJECTS.md',
  workspaceRoot: '~/clawd'
};

await plugin.initialize(config);
```

## AI Assistant Usage

### Example 1: Daily Standup

**User:** "What's on my plate today?"

**Agent uses:**
```typescript
// Get weekly tasks for current week
const { tasks, week } = await tools.get_weekly_tasks({ weekOffset: 0 });

// Filter to today's day of week
const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
const todayTasks = tasks.filter(t => t.day.includes(today));

// Check for blockers
const { blockers } = await tools.check_blockers();

// Format response
if (blockers.length > 0) {
  respond("⚠️ You have ${blockers.length} blocked tasks!");
}
respond(`Today (${today}): ${todayTasks.length} tasks scheduled`);
```

### Example 2: Project Status Check

**User:** "How's Merchant OS doing?"

**Agent uses:**
```typescript
const status = await tools.get_project_status({ 
  projectName: 'merchant-os' 
});

// Check what's complete vs pending
const completedCount = status.currentStatus.completed.length;
const inProgressCount = status.currentStatus.inProgress.length;
const blockedCount = status.currentStatus.blocked.length;

respond(`
Merchant OS Status:
✅ ${completedCount} completed
🟡 ${inProgressCount} in progress
⚠️ ${blockedCount} blocked
`);
```

### Example 3: Mark Task Complete

**User:** "I just registered the domain!"

**Agent uses:**
```typescript
const result = await tools.update_task({
  projectName: 'merchant-os',
  taskDescription: 'Select and register domain',
  status: 'complete'
});

if (result.success) {
  respond("🎉 Awesome! Marked 'Select and register domain' as complete!");
  
  // Optionally create a deliverable
  await tools.create_deliverable({
    projectName: 'merchant-os',
    fileName: 'domain_registration.txt',
    content: `Domain registered: ${domainName}\nDate: ${new Date().toISOString()}`,
    subfolder: 'business'
  });
}
```

### Example 4: Weekly Planning

**User:** "What should I focus on this week?"

**Agent uses:**
```typescript
// Get projects sorted by priority
const { projects } = await tools.list_projects();
const highPriority = projects.filter(p => p.priority === 'HIGH');

// Get this week's tasks
const { tasks } = await tools.get_weekly_tasks({ weekOffset: 0 });

// Get blockers
const { blockers } = await tools.check_blockers();

respond(`
This week's focus:

TOP PRIORITY: ${highPriority[0].name}
${tasks.filter(t => t.project === highPriority[0].name).length} tasks scheduled

⚠️ ${blockers.length} blockers need attention first
`);
```

### Example 5: Blocker Resolution

**User:** "The LLC filing is blocked because I haven't chosen a business name yet"

**Agent uses:**
```typescript
await tools.update_task({
  projectName: 'merchant-os',
  taskDescription: 'Form LLC',
  status: 'blocked',
  blockReason: 'Need to choose business name first'
});

// Create a reminder task or note
await tools.create_deliverable({
  projectName: 'merchant-os',
  fileName: 'llc_blocker_notes.md',
  content: `# LLC Formation Blocker

**Issue:** Can't file LLC without business name
**Resolution:** Must complete domain selection first
**Next Step:** Schedule business name brainstorm session

**Dependencies:**
1. Domain selection → Business name → LLC filing
`,
  subfolder: 'notes'
});

respond("Marked LLC formation as blocked. Added blocker notes to project.");
```

### Example 6: Cross-Project Analysis

**User:** "Which projects have the most blockers?"

**Agent uses:**
```typescript
const { blockers } = await tools.check_blockers();

// Group by project
const blockersByProject = blockers.reduce((acc, b) => {
  if (!acc[b.project]) acc[b.project] = [];
  acc[b.project].push(b);
  return acc;
}, {});

// Sort by count
const sorted = Object.entries(blockersByProject)
  .sort(([,a], [,b]) => b.length - a.length);

respond(`
Projects with blockers:

${sorted.map(([proj, blocks]) => 
  `${proj}: ${blocks.length} blockers`
).join('\n')}

Focus on unblocking ${sorted[0][0]} first.
`);
```

### Example 7: Generate Weekly Report

**User:** "Give me a weekly recap"

**Agent uses:**
```typescript
const { projects } = await tools.list_projects();
const { tasks } = await tools.get_weekly_tasks({ weekOffset: 0 });
const { blockers } = await tools.check_blockers();

let report = `# Weekly Recap - Week of ${tasks.week}\n\n`;

for (const project of projects) {
  const status = await tools.get_project_status({ 
    projectName: project.name 
  });
  
  const projectTasks = tasks.filter(t => t.project === project.name);
  const completedTasks = projectTasks.filter(t => t.status === 'complete');
  
  report += `## ${project.name}\n\n`;
  report += `**Completion:** ${completedTasks.length}/${projectTasks.length} tasks\n`;
  report += `**Blockers:** ${status.currentStatus.blocked.length}\n\n`;
}

// Save as deliverable
await tools.create_deliverable({
  projectName: 'clawdbot',
  fileName: `weekly_recap_${new Date().toISOString().split('T')[0]}.md`,
  content: report,
  subfolder: 'reports'
});

respond("Weekly recap generated and saved!");
```

## Slash Command Examples

### Check All Projects

```
/projects
```

Returns formatted list of all active projects with priorities and descriptions.

### Deep Dive on One Project

```
/project merchant-os
```

Returns current status, weekly tasks, and open issues for Merchant OS.

### See All Tasks at Once

```
/tasks
```

Returns blockers (if any) plus all weekly tasks grouped by project and day.

## Integration Patterns

### Heartbeat Check

In `HEARTBEAT.md`, you might add:

```markdown
## Project Status Check (Daily, 9 AM)

- Check `/tasks` for today
- If blockers exist, alert user
- If high-priority tasks pending, remind user
```

Then in your heartbeat handler:

```typescript
const { tasks } = await tools.get_weekly_tasks({ weekOffset: 0 });
const { blockers } = await tools.check_blockers();

const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
const todayTasks = tasks.filter(t => t.day.includes(today) && t.status !== 'complete');

if (blockers.length > 0) {
  notify(`⚠️ You have ${blockers.length} blocked tasks!`);
}

if (todayTasks.length > 0) {
  notify(`📋 ${todayTasks.length} tasks scheduled for today`);
}
```

### Cron Job: Weekly Recap

```typescript
// Every Sunday at noon
cron.schedule('0 12 * * 0', async () => {
  const weeklyResult = await tools.get_weekly_tasks({ weekOffset: -1 });
  const { projects } = await tools.list_projects();
  
  // Generate recap report
  // Save to deliverables
  // Send summary to user
});
```

### Auto-completion Detection

```typescript
// When user says "done" or "finished" in context of a task
const taskMatch = extractTaskFromContext(userMessage);

if (taskMatch) {
  const { projectName, taskDescription } = taskMatch;
  
  await tools.update_task({
    projectName,
    taskDescription,
    status: 'complete'
  });
  
  celebrate("🎉 Task completed!");
}
```

## Error Handling

All tools return error objects when something fails:

```typescript
const result = await tools.get_project_status({ 
  projectName: 'nonexistent' 
});

if (result.error) {
  console.error(result.error);
  // Handle gracefully
} else {
  // Use result.currentStatus, result.weeklyTasks, etc.
}
```

Always check for `result.error` before accessing data properties.

## Performance Notes

- `list_projects()` reads one file (MASTER_PROJECTS.md)
- `get_project_status()` reads one PROJECT.md file
- `check_blockers()` reads ALL project files (can be slow with many projects)
- `get_weekly_tasks()` reads ALL project files (can be slow with many projects)

For performance with many projects, consider caching results or running expensive operations in background/cron.

## Testing

```bash
# Check TypeScript compilation
npm run typecheck

# Manual testing in Node REPL
node
> const plugin = require('./index.ts');
> await plugin.initialize();
> const result = await plugin.tools.list_projects();
> console.log(result);
```

## Tips

1. **Always check for errors** - All tools return `{ error: string }` on failure
2. **Use specific task descriptions** - Match exact text from PROJECT.md for `update_task`
3. **Deliverables are optional** - Use for important artifacts, not every update
4. **Batch operations** - For multiple updates, consider script files or batch tools
5. **Keep PROJECT.md clean** - Plugin relies on consistent formatting

## Common Gotchas

- ❌ Task description doesn't match exactly → `update_task` fails
- ❌ Project name is case-sensitive → Use exact folder name
- ❌ Weekly tasks must be under "Weekly Task Tracker" heading
- ❌ Blocked tasks need "Blocked" or "BLOCKED" in text to be detected
- ✅ Always use forward slashes in paths, even on Windows

## Next Steps

See [README.md](./README.md) for full API documentation and [ROADMAP](./README.md#roadmap) for upcoming features.
