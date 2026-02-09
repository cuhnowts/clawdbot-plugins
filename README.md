# Clawdbot Plugins

OpenClaw plugins for the Clawdbot optimization system.

## Overview

This repository contains modular plugins that extend OpenClaw with Clawdbot-specific functionality:

1. **clawdbot-calendar** - Hybrid Google Calendar + markdown calendar system
2. **clawdbot-budget** - Token usage tracking and cost optimization
3. **clawdbot-projects** - PROJECT.md file management and tracking
4. **clawdbot-heartbeat** - Status monitoring and proactive alerts
5. **clawdbot-memory** - Enhanced memory system with auto-capture

## Installation

```bash
# Clone the repo
git clone <repo-url>
cd clawdbot-plugins

# Install a plugin
cd plugins/clawdbot-calendar
npm install  # if it has dependencies

# Link to OpenClaw workspace
ln -s $(pwd) ~/clawd/.openclaw/extensions/clawdbot-calendar

# Enable in config
openclaw plugins enable clawdbot-calendar
```

## Development

Each plugin follows the standard OpenClaw plugin structure:

```
plugin-name/
├── index.ts                    # Main entry point
├── openclaw.plugin.json        # Plugin manifest
├── package.json                # Dependencies (optional)
├── tools/                      # AI-callable tools
├── commands/                   # Slash commands
├── hooks/                      # Behavior intercepts
└── README.md                   # Plugin documentation
```

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed system design.

## Version History

- **v1.0.0** - Initial release (calendar, budget, projects, heartbeat, memory plugins)
- Dashboard visualization planned for v2.0.0

## License

MIT

## Author

John - Clawdbot optimization project
