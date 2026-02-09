# clawdbot-projects

OpenClaw plugin for PROJECT.md file management and project tracking.

## Overview

This plugin provides AI-callable tools and slash commands for managing project files in the Clawdbot workflow optimization system. It reads and parses PROJECT.md files, tracks tasks across projects, and helps maintain project status.

## Features

- 📊 **Project Status Tracking** - Read and parse PROJECT.md files
- 📂 **Project Discovery** - List all active projects from MASTER_PROJECTS.md
- ✅ **Task Management** - Mark tasks complete, in-progress, or blocked
- 📁 **Deliverables** - Create and organize project deliverable files
- ⚠️ **Blocker Detection** - Find all blocked tasks across projects
- 📅 **Weekly Planning** - Get tasks for current/upcoming weeks

## Installation

```bash
# Navigate to the plugin directory
cd ~/clawd/clawdbot-plugins/plugins/clawdbot-projects

# Link to OpenClaw workspace (if needed)
ln -s $(pwd) ~/.openclaw/extensions/clawdbot-projects

# Enable the plugin
openclaw plugins enable clawdbot-projects
```

## Configuration

The plugin uses these configuration options (defaults shown):

```json
{
  "projectsPath": "projects/",
  "masterProjectFile": "MASTER_PROJECTS.md",
  "workspaceRoot": "~/clawd"
}
```

Configure in your OpenClaw settings or plugin config file.

## AI-Callable Tools

### `get_project_status`

Read and parse a PROJECT.md file for a specific project.

**Parameters:**
- `projectName` (string, required) - Project name (folder name)

**Returns:**
- Project overview, current status (completed/in-progress/blocked tasks), weekly tasks, issues, and metrics

**Example:**
```typescript
const status = await tools.get_project_status({ 
  projectName: 'merchant-os' 
});
```

### `list_projects`

Get all active projects from MASTER_PROJECTS.md.

**Parameters:** None

**Returns:**
- Array of projects with name, priority, phase, path, and description

**Example:**
```typescript
const { projects, count } = await tools.list_projects();
```

### `update_task`

Mark a task as complete, in-progress, or blocked.

**Parameters:**
- `projectName` (string, required) - Project name
- `taskDescription` (string, required) - Task description to match
- `status` (string, required) - New status: 'complete', 'in-progress', or 'blocked'
- `blockReason` (string, optional) - Reason for blocked status

**Returns:**
- Success status, project name, task description, and line number

**Example:**
```typescript
await tools.update_task({
  projectName: 'merchant-os',
  taskDescription: 'Select and register domain',
  status: 'complete'
});
```

### `create_deliverable`

Add a file to the project deliverables folder.

**Parameters:**
- `projectName` (string, required) - Project name
- `fileName` (string, required) - File name to create
- `content` (string, required) - File content
- `subfolder` (string, optional) - Subfolder within deliverables/

**Returns:**
- Success status, file path, and size

**Example:**
```typescript
await tools.create_deliverable({
  projectName: 'merchant-os',
  fileName: 'domain_analysis.md',
  content: '# Domain Analysis\n\n...',
  subfolder: 'research'
});
```

### `check_blockers`

Find all blocked tasks across all projects.

**Parameters:** None

**Returns:**
- Array of blocked tasks with project name, task description, and priority

**Example:**
```typescript
const { blockers, count } = await tools.check_blockers();
```

### `get_weekly_tasks`

Get tasks for the current week (or offset week).

**Parameters:**
- `weekOffset` (number, optional) - Week offset (0 = current week, 1 = next week, -1 = last week)

**Returns:**
- Array of tasks with project, priority, day, status, and description

**Example:**
```typescript
const { tasks, week } = await tools.get_weekly_tasks({ weekOffset: 0 });
```

## Slash Commands

### `/project <name>`

Show detailed project status including current tasks, weekly schedule, and open issues.

**Usage:**
```
/project merchant-os
```

**Output:**
```
📊 merchant-os

## Current Status

### ✅ Completed
- Prototype UI complete
- Domain research complete

### 🟡 In Progress
- Domain selection

### ⚠️ Blocked
- MVP scope definition (waiting for domain decision)

## 📅 This Week

### Tuesday
- [ ] Verify pricing for finalists
- [ ] Make final decision

...
```

### `/projects`

List all active projects with priority, phase, and description.

**Usage:**
```
/projects
```

**Output:**
```
📂 Active Projects (3)

## 1. Merchant OS 🔴

Priority: HIGH
Phase: Pre-MVP / Business Formation
Location: `projects/merchant-os/`

All-in-one e-commerce operating system for small businesses...

Use `/project merchant-os` for details

---

...
```

### `/tasks`

Show all tasks across projects, highlighting blockers and weekly schedule.

**Usage:**
```
/tasks
```

**Output:**
```
📋 All Tasks

## ⚠️ Blocked Tasks (2)

### Merchant OS 🔴
- MVP scope definition (waiting for domain decision)

---

## 📅 Week of Feb 8-14, 2026

### Merchant OS 🔴

**Tuesday**
- [ ] Verify pricing for finalists
- [x] Make final decision

...
```

## File Structure

```
clawdbot-projects/
├── index.ts                    # Main plugin entry point
├── openclaw.plugin.json        # Plugin manifest
├── tools/
│   └── project-tools.ts        # AI-callable tools implementation
├── commands/
│   └── project-commands.ts     # Slash commands implementation
└── README.md                   # This file
```

## PROJECT.md Format

This plugin expects PROJECT.md files to follow this structure:

```markdown
# Project Name - Project Tracker

## 📋 Project Overview
...

## 🎯 Success Criteria
- [ ] Task 1
- [x] Task 2 (completed)

## 📊 Current Status

### ✅ Completed
- Task that's done

### 🟡 In Progress
- Task being worked on

### ⚠️ Blocked/Waiting
- Task that's blocked

## 📅 Weekly Task Tracker

### Week of MMM DD-DD, YYYY

#### Monday
- [ ] Task for Monday
- [x] Completed Monday task

#### Tuesday
- [ ] Task for Tuesday
...
```

## MASTER_PROJECTS.md Format

The master projects file should follow this structure:

```markdown
# Master Projects - Active Focus Areas

## 🎯 Current Active Projects (N)

## 1. Project Name (Priority: HIGH)

**Location:** `projects/project-name/`
**Type:** Project Type
**Phase:** Current Phase

### What It Is
Brief description of the project...

### Current Status
- ✅ Completed items
- 🟡 In-progress items
...
```

## Development

### TypeScript Types

The plugin uses strongly typed interfaces:

```typescript
interface ProjectInfo {
  name: string;
  path: string;
  priority: string;
  phase: string;
  description: string;
}

interface TaskInfo {
  project: string;
  description: string;
  status: 'pending' | 'in-progress' | 'complete' | 'blocked';
  weekDay?: string;
  blockReason?: string;
}
```

### Error Handling

All tools return structured error objects:

```typescript
{
  error: "Error message",
  project: "project-name",
  path: "/path/to/file"
}
```

Check for the `error` property in results before using data.

### Testing

```bash
# Run TypeScript compiler check
tsc --noEmit

# Test a specific tool (in Node REPL or test runner)
const plugin = require('./index');
await plugin.initialize();
const result = await plugin.tools.list_projects();
console.log(result);
```

## Use Cases

### 1. Daily Standup

```typescript
// Get today's tasks
const { tasks } = await tools.get_weekly_tasks({ weekOffset: 0 });

// Check blockers
const { blockers } = await tools.check_blockers();
```

### 2. Project Review

```typescript
// List all projects
const { projects } = await tools.list_projects();

// Get detailed status for each
for (const project of projects) {
  const status = await tools.get_project_status({ 
    projectName: project.name 
  });
  // Analyze status...
}
```

### 3. Task Completion

```typescript
// Mark task complete
await tools.update_task({
  projectName: 'merchant-os',
  taskDescription: 'Register domain',
  status: 'complete'
});

// Create deliverable
await tools.create_deliverable({
  projectName: 'merchant-os',
  fileName: 'registration_receipt.pdf',
  content: receiptData,
  subfolder: 'business'
});
```

### 4. Weekly Planning

```typescript
// Get next week's tasks
const nextWeek = await tools.get_weekly_tasks({ weekOffset: 1 });

// Check if tasks are realistic
const blockers = await tools.check_blockers();
// Adjust planning based on blockers...
```

## Roadmap

- [ ] Add task creation and editing (not just status updates)
- [ ] Support for subtasks and dependencies
- [ ] Gantt chart generation from weekly tasks
- [ ] GitHub issue synchronization
- [ ] Automated weekly recap generation
- [ ] Task time tracking and velocity metrics
- [ ] Project health scoring

## Contributing

This plugin is part of the Clawdbot optimization project. See the main repository for contribution guidelines.

## License

MIT

## Author

John - Clawdbot optimization project
