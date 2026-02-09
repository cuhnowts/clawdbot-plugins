/**
 * Clawdbot Heartbeat Plugin
 * Proactive status monitoring and alerting
 */

import { tools } from './tools/heartbeat-tools';
import { startMonitor, performCheck, getMonitorState } from './services/monitor';

interface PluginAPI {
  registerTool: (name: string, handler: Function) => void;
  registerCommand: (name: string, handler: Function) => void;
  registerHook: (event: string, handler: Function) => void;
  config: any;
  workspace: string;
  sendMessage: (channel: string, message: string) => Promise<void>;
  getSessionStatus: () => Promise<any>;
}

let stopMonitor: (() => void) | null = null;

/**
 * Plugin initialization
 */
export async function activate(api: PluginAPI) {
  console.log('[Heartbeat] Plugin activating...');
  
  // Create context for tools and monitor
  const createContext = async () => ({
    config: api.config,
    workspace: api.workspace,
    sessionStatus: await api.getSessionStatus().catch(() => undefined),
    sendMessage: api.sendMessage
  });

  // Register AI-callable tools
  api.registerTool('check_calendar_adherence', async () => {
    const ctx = await createContext();
    return await tools.check_calendar_adherence(ctx);
  });

  api.registerTool('verify_task_outputs', async (params: any) => {
    const ctx = await createContext();
    return await tools.verify_task_outputs(ctx, params);
  });

  api.registerTool('calculate_progress', async (params: any) => {
    const ctx = await createContext();
    return await tools.calculate_progress(ctx, params);
  });

  api.registerTool('get_blockers', async () => {
    const ctx = await createContext();
    return await tools.get_blockers(ctx);
  });

  api.registerTool('check_token_budget', async () => {
    const ctx = await createContext();
    return await tools.check_token_budget(ctx);
  });

  // Register hook for session start (to start background monitoring)
  api.registerHook('session:start', async () => {
    console.log('[Heartbeat] Session started, starting background monitor');
    const ctx = await createContext();
    stopMonitor = startMonitor(ctx);
  });

  // Register hook for session end (to stop monitoring)
  api.registerHook('session:end', async () => {
    console.log('[Heartbeat] Session ending, stopping background monitor');
    if (stopMonitor) {
      stopMonitor();
      stopMonitor = null;
    }
  });

  // Register debug command to check monitor status
  api.registerCommand('heartbeat-status', async () => {
    const state = getMonitorState();
    return {
      lastCheck: state.lastCheck.toISOString(),
      lastAlert: state.lastAlert?.toISOString() || 'Never',
      checksPerformed: state.checksPerformed,
      config: {
        interval: `${api.config.checkInterval} minutes`,
        quietHours: `${api.config.quietHoursStart} - ${api.config.quietHoursEnd}`,
        alertChannel: api.config.alertChannel
      }
    };
  });

  // Register command to trigger manual check
  api.registerCommand('heartbeat-check', async () => {
    console.log('[Heartbeat] Manual check triggered');
    const ctx = await createContext();
    const result = await performCheck(ctx);
    return {
      success: result.success,
      alertSent: result.alertSent,
      message: result.message || 'Check complete'
    };
  });

  console.log('[Heartbeat] Plugin activated successfully');
  
  // Start monitor immediately if in active session
  const ctx = await createContext();
  stopMonitor = startMonitor(ctx);
}

/**
 * Plugin deactivation
 */
export async function deactivate() {
  console.log('[Heartbeat] Plugin deactivating...');
  
  if (stopMonitor) {
    stopMonitor();
    stopMonitor = null;
  }
  
  console.log('[Heartbeat] Plugin deactivated');
}

// Export for testing
export { tools, startMonitor, performCheck, getMonitorState };
