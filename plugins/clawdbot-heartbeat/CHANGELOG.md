# Changelog

All notable changes to the Clawdbot Heartbeat plugin will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-02-08

### Added
- Initial release of clawdbot-heartbeat plugin
- 5 AI-callable tools:
  - `check_calendar_adherence` - Verify working on scheduled task
  - `verify_task_outputs` - Check completed tasks have deliverables
  - `calculate_progress` - Calculate task progress percentage
  - `get_blockers` - Find blocked/stalled tasks
  - `check_token_budget` - Monitor token usage vs budget
- Background monitoring service (runs in-process every 30 minutes)
- Proactive Telegram alerts when issues detected
- Quiet hours support (no alerts 9pm-7:30am by default)
- Alert suppression to prevent spam
- Integration with Google Calendar via `gog` CLI
- Markdown calendar file parsing
- Token budget tracking
- Blocker detection across calendar and PROJECT.md files
- Configurable check intervals and thresholds
- Debug commands: `/heartbeat-status`, `/heartbeat-check`

### Configuration Options
- `checkInterval` - Minutes between checks (default: 30)
- `calendarEmail` - Google account (default: cuhnowts@gmail.com)
- `markdownPath` - Calendar files path (default: projects/clawdbot/calendar)
- `alertChannel` - Alert destination (default: telegram)
- `quietHoursStart` - Alert quiet start (default: 21:00)
- `quietHoursEnd` - Alert quiet end (default: 07:30)
- `tokenBudgetDaily` - Daily token limit (default: 100,000)
- `alertThreshold` - Budget alert threshold (default: 80%)

### Documentation
- Comprehensive README.md with usage examples
- EXAMPLE_CONFIG.md with configuration templates
- Inline code documentation and TypeScript types
- Troubleshooting guide

### Technical
- Written in TypeScript with strict type checking
- In-process background monitoring (not cron-based)
- Async/await error handling throughout
- Modular architecture (tools, services, main)
- Configurable via plugin manifest

## [Unreleased]

### Planned
- Historical tracking with JSON logs
- Smart scheduling based on activity patterns
- Predictive alerts for time overruns
- Multi-calendar support
- Slack/Discord support
- Weekly adherence summaries
- Task completion velocity metrics
- Integration with PROJECT.md task system
