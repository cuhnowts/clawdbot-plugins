# Changelog

All notable changes to the clawdbot-projects plugin will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-02-08

### Added

#### Core Plugin
- Initial plugin implementation with OpenClaw plugin structure
- Plugin manifest (`openclaw.plugin.json`) with full configuration schema
- TypeScript-based plugin architecture with strict typing
- Comprehensive error handling across all tools and commands

#### AI-Callable Tools
- `get_project_status` - Read and parse PROJECT.md files
- `list_projects` - Get all active projects from MASTER_PROJECTS.md
- `update_task` - Mark tasks as complete, in-progress, or blocked
- `create_deliverable` - Create files in project deliverables folder
- `check_blockers` - Find all blocked tasks across all projects
- `get_weekly_tasks` - Get tasks for current/offset weeks

#### Slash Commands
- `/project <name>` - Display detailed project status
- `/projects` - List all active projects
- `/tasks` - Show all tasks across projects

#### Documentation
- Comprehensive README.md with API documentation
- EXAMPLES.md with real-world usage patterns
- CHANGELOG.md for version tracking
- Inline code documentation and TypeScript types

#### Configuration
- `projectsPath` - Configurable projects folder path
- `masterProjectFile` - Configurable master plan file name
- `workspaceRoot` - Configurable workspace root directory
- Support for path expansion (tilde ~/)

#### Features
- Markdown parsing for PROJECT.md files
- Section detection (Current Status, Weekly Tasks, Issues)
- Task status tracking (pending/complete/in-progress/blocked)
- Priority-based project sorting
- Week calculation and formatting
- Blocker detection across projects
- Deliverables folder management with subfolder support

#### Developer Experience
- TypeScript configuration (tsconfig.json)
- Package.json with scripts
- Modular code structure (tools/, commands/)
- Strongly typed interfaces
- Clean separation of concerns

### Technical Details

**Lines of Code:**
- `index.ts`: 68 lines
- `tools/project-tools.ts`: 478 lines
- `commands/project-commands.ts`: 210 lines
- **Total**: 756 lines of TypeScript

**File Structure:**
```
clawdbot-projects/
├── index.ts                    # Plugin entry point
├── openclaw.plugin.json        # Plugin manifest
├── package.json                # NPM package config
├── tsconfig.json              # TypeScript config
├── README.md                   # API documentation
├── EXAMPLES.md                 # Usage examples
├── CHANGELOG.md               # This file
├── tools/
│   └── project-tools.ts       # AI-callable tools
└── commands/
    └── project-commands.ts    # Slash commands
```

**Dependencies:**
- No runtime dependencies (uses Node.js built-ins only)
- DevDependencies: TypeScript, @types/node

**Compatibility:**
- Node.js: >=18.0.0
- TypeScript: ^5.0.0
- OpenClaw: Compatible with standard plugin API

### Project Structure Support

The plugin supports these PROJECT.md sections:
- Project Overview
- Success Criteria
- Current Status (Completed/In Progress/Blocked)
- Weekly Task Tracker
- Technical Debt
- Open Issues (GitHub)
- Budget Tracker
- Metrics

The plugin supports MASTER_PROJECTS.md with:
- Active project listings
- Priority levels (HIGH/MEDIUM/LOW)
- Project locations
- Phase tracking
- Project descriptions

## [Unreleased]

### Planned Features
- Task creation and editing (not just status updates)
- Subtask support and dependency tracking
- Gantt chart generation from weekly tasks
- GitHub issue synchronization
- Automated weekly recap generation
- Task time tracking and velocity metrics
- Project health scoring
- Multi-user collaboration features
- Task comments and notes
- Due date tracking and reminders

### Under Consideration
- Integration with calendar systems
- Slack/Discord notifications
- Email digest summaries
- Mobile app support
- AI-powered task recommendations
- Natural language task parsing
- Template system for new projects
- Export to various formats (PDF, Excel, etc.)

---

## Version History

- **v1.0.0** (2026-02-08) - Initial release
- More versions coming soon...

## Links

- [GitHub Repository](https://github.com/username/clawdbot-plugins)
- [OpenClaw Documentation](https://openclaw.dev)
- [Report Issues](https://github.com/username/clawdbot-plugins/issues)
