# Clawdbot Plugins Review

**Review Date:** 2026-02-08  
**Reviewer:** Clawdbot (Subagent)  
**Scope:** All plugins in `plugins/` directory

---

## 📊 Overall Assessment

### Summary
**Status: NOT READY FOR TESTING ❌**

The plugin system has a solid architectural vision (ARCHITECTURE.md is excellent), but implementation is incomplete. Of 5 plugins, only 1 has substantial code, and even that one has critical missing pieces.

| Plugin | Manifest | Entry Point | Tools | Commands | Services | Docs | Status |
|--------|----------|-------------|-------|----------|----------|------|--------|
| clawdbot-calendar | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | **Empty** |
| clawdbot-budget | ✅ | ❌ | ❌ | ❌ | ✅ | ❌ | **Partial** |
| clawdbot-projects | ✅ | ✅ | ❌ | ❌ | N/A | ❌ | **Broken** |
| clawdbot-heartbeat | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | **Stub** |
| clawdbot-memory | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | **Empty** |

**Completion Estimate:** ~20-25% overall

---

## 🔍 Issues by Plugin

### 1. clawdbot-calendar 🗓️

**Status: EMPTY DIRECTORY**

**Missing Everything:**
- [ ] `openclaw.plugin.json` - No manifest
- [ ] `index.ts` - No entry point
- [ ] `tools/` - No tools implemented
- [ ] `commands/` - No commands
- [ ] `README.md` - No documentation

**Impact:** High. This is the core plugin that other plugins depend on for task context. Per ARCHITECTURE.md, it should provide `get_current_task`, `log_task_completion`, and `verify_progress` tools.

---

### 2. clawdbot-budget 💰

**Status: PARTIALLY IMPLEMENTED**

**What Exists:**
- ✅ `openclaw.plugin.json` - Complete manifest with config schema
- ✅ `services/tracker.ts` - **Well-implemented** UsageTracker class (340 lines)

**What's Missing:**
- [ ] `index.ts` - Main entry point (manifest says `main: "index.ts"`)
- [ ] `tools/*.ts` - Tool implementations exposing tracker to AI
- [ ] `commands/*.ts` - Slash command handlers
- [ ] `README.md` - Documentation
- [ ] Background service bootstrap code

**Code Quality Assessment (tracker.ts):**
| Criteria | Status | Notes |
|----------|--------|-------|
| TypeScript typing | ✅ Good | Proper interfaces, no `any` types |
| Error handling | ⚠️ Partial | Try-catch exists but errors silently swallowed |
| Code style | ✅ Good | Clean, readable, well-organized |
| Hardcoded values | ⚠️ Some | Pricing table hardcoded (acceptable), shift times hardcoded |
| Comments | ✅ Good | JSDoc comments on all methods |

**Specific Issues:**
1. **Line 72-73:** `workspacePath` constructor param is never validated
2. **Line 241:** `determineShift()` uses `hour >= 7.5` but hours are integers - should be `hour >= 8` or handle minutes
3. **Line 283:** Cost estimation prices may become stale; consider config or external source
4. **Missing:** No export of tools that wrap the UsageTracker class

---

### 3. clawdbot-projects 📊

**Status: BROKEN - Imports Non-existent Files**

**What Exists:**
- ✅ `openclaw.plugin.json` - Complete manifest with 6 tools, 3 commands
- ⚠️ `index.ts` - Entry point with fatal import errors

**What's Missing:**
- [ ] `tools/project-tools.ts` - **IMPORTED BUT DOESN'T EXIST**
- [ ] `commands/project-commands.ts` - **IMPORTED BUT DOESN'T EXIST**
- [ ] `README.md` - Documentation

**Code Quality Assessment (index.ts):**
| Criteria | Status | Notes |
|----------|--------|-------|
| TypeScript typing | ✅ Good | Proper interfaces defined |
| Error handling | ❌ None | No error handling |
| Plugin pattern | ✅ Good | Follows OpenClaw plugin structure |
| Hardcoded values | ✅ None | Uses config object |

**Critical Issue:**
```typescript
// These imports will fail at runtime:
import { ProjectTools } from './tools/project-tools';     // FILE DOESN'T EXIST
import { ProjectCommands } from './commands/project-commands'; // FILE DOESN'T EXIST
```

**Plugin Will Crash on Load.**

---

### 4. clawdbot-heartbeat ⏰

**Status: MANIFEST ONLY**

**What Exists:**
- ✅ `openclaw.plugin.json` - Well-defined manifest

**What's Missing:**
- [ ] `index.ts` - Main entry point
- [ ] `tools/` - Tool implementations
- [ ] `hooks/` - Hook handlers
- [ ] `services/` - Background monitoring service
- [ ] `README.md` - Documentation

**Manifest Analysis:**
- Good config schema with quiet hours, alert thresholds
- Declares `background: true` but no implementation
- No tools defined in manifest (needs tools array)

---

### 5. clawdbot-memory 🧠

**Status: EMPTY SKELETON**

**What Exists:**
- Empty `hooks/` directory
- Empty `tools/` directory

**What's Missing:**
- [ ] `openclaw.plugin.json` - **CRITICAL: No manifest**
- [ ] `index.ts` - No entry point
- [ ] All implementations
- [ ] `README.md` - Documentation

**This plugin is essentially non-existent.**

---

## 🏗️ Structural Issues

### Inconsistent Manifest Format
Two different field naming conventions observed:

**clawdbot-budget/heartbeat style:**
```json
{
  "id": "clawdbot-budget",
  "capabilities": { "tools": true, "commands": true }
}
```

**clawdbot-projects style:**
```json
{
  "name": "clawdbot-projects",
  "tools": [ { "name": "get_project_status", ... } ]
}
```

**Recommendation:** Standardize on one format. The `capabilities` + separate files pattern is cleaner.

### Empty Directory Structure
Several empty directories exist that suggest planned but unimplemented features:
- `clawdbot-budget/commands/` (empty)
- `clawdbot-budget/tools/` (empty)
- `clawdbot-projects/commands/` (empty)
- `clawdbot-projects/tools/` (empty)
- `clawdbot-memory/hooks/` (empty)
- `clawdbot-memory/tools/` (empty)

---

## 🔗 Integration Concerns

### Dependencies Will Fail

Per ARCHITECTURE.md, the plugin flow is:
```
Calendar → Heartbeat → Projects → Budget → Memory
```

**Issues:**
1. **Calendar is empty** → Heartbeat can't get current task → breaks monitoring chain
2. **Memory has no manifest** → Can't capture cross-plugin decisions
3. **Projects imports missing files** → Will crash OpenClaw on load

### Missing Cross-Plugin Interfaces

No shared types/interfaces for inter-plugin communication:
- No `Task` interface that Calendar, Heartbeat, and Projects could share
- No `BudgetStatus` export that Heartbeat could consume
- No `ProjectContext` type for Memory to tag with

**Recommendation:** Create `shared/types.ts` with common interfaces.

---

## 📝 Recommendations

### Immediate (Must Fix Before Testing)

1. **clawdbot-projects:** Create the missing files or remove broken imports
   ```bash
   # Either create the files:
   touch plugins/clawdbot-projects/tools/project-tools.ts
   touch plugins/clawdbot-projects/commands/project-commands.ts
   # Or comment out the imports until implemented
   ```

2. **clawdbot-budget:** Create `index.ts` entry point
   ```typescript
   // Minimal index.ts to export the tracker
   import { UsageTracker } from './services/tracker';
   export { UsageTracker };
   // Plus tool wrapper functions
   ```

3. **clawdbot-memory:** Create `openclaw.plugin.json` manifest

### Short-term (Before Production)

4. **Implement clawdbot-calendar first** - It's the foundation other plugins depend on

5. **Add error handling everywhere** - Current code silently swallows errors

6. **Create README.md for each plugin** with:
   - Purpose and features
   - Installation steps
   - Configuration options
   - Usage examples

7. **Standardize manifest format** across all plugins

### Medium-term (Polish)

8. **Create `shared/types.ts`** for cross-plugin interfaces

9. **Add unit tests** for each plugin

10. **Fix the shift calculation bug** in tracker.ts (hour 7.5 issue)

11. **Make pricing configurable** instead of hardcoded

---

## ✅ What's Good

Despite the incomplete state, several positive aspects:

1. **ARCHITECTURE.md is excellent** - Clear vision, well-documented data flow
2. **tracker.ts is well-written** - Good TypeScript, proper interfaces, useful features
3. **Manifest schemas are thoughtful** - Good config options, reasonable defaults
4. **Project structure is correct** - Follows OpenClaw plugin conventions
5. **Git tracking in place** - Ready for version control

---

## 🎯 Ready for Testing?

**NO ❌**

**Reasons:**
1. 3 of 5 plugins won't load (missing entry points/manifests)
2. 1 plugin will crash on import (projects has broken imports)
3. Only 1 plugin has actual implementation (budget's tracker.ts)
4. Zero end-to-end functionality is possible
5. No plugin has documentation

**Minimum for "testable" state:**
- [ ] All plugins have `openclaw.plugin.json`
- [ ] All plugins have `index.ts` that doesn't crash
- [ ] At least one tool per plugin is functional
- [ ] clawdbot-calendar has basic implementation (others depend on it)

**Estimated Work to Reach Testable:** 2-4 development sessions

---

## 📁 File Inventory

### Existing Files (5)
```
plugins/
├── clawdbot-budget/
│   ├── openclaw.plugin.json     ✅
│   └── services/tracker.ts      ✅
├── clawdbot-projects/
│   ├── openclaw.plugin.json     ✅
│   └── index.ts                 ⚠️ (broken imports)
└── clawdbot-heartbeat/
    └── openclaw.plugin.json     ✅
```

### Missing Critical Files (15+)
```
plugins/
├── clawdbot-calendar/
│   ├── openclaw.plugin.json     ❌ MISSING
│   ├── index.ts                 ❌ MISSING
│   ├── tools/*.ts               ❌ MISSING
│   └── README.md                ❌ MISSING
├── clawdbot-budget/
│   ├── index.ts                 ❌ MISSING
│   ├── tools/*.ts               ❌ MISSING
│   └── README.md                ❌ MISSING
├── clawdbot-projects/
│   ├── tools/project-tools.ts   ❌ MISSING (BREAKING)
│   ├── commands/project-commands.ts ❌ MISSING (BREAKING)
│   └── README.md                ❌ MISSING
├── clawdbot-heartbeat/
│   ├── index.ts                 ❌ MISSING
│   ├── services/*.ts            ❌ MISSING
│   └── README.md                ❌ MISSING
└── clawdbot-memory/
    ├── openclaw.plugin.json     ❌ MISSING
    ├── index.ts                 ❌ MISSING
    └── README.md                ❌ MISSING
```

---

*Review complete. The foundation is solid but substantial implementation work remains.*
