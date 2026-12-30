export type ManualToolTab = 'erase' | 'restore' | 'pen';

export interface ManualToolSessionState {
  activeTool: ManualToolTab | null;
  panelOpen: boolean;
  strokesCommitted: number;
  undoneSteps: number;
  clearedExistingLayer: boolean;
}

export const INITIAL_MANUAL_TOOL_SESSION: ManualToolSessionState = {
  activeTool: null,
  panelOpen: false,
  strokesCommitted: 0,
  undoneSteps: 0,
  clearedExistingLayer: false
};

export function hasManualSessionStrokes(session: ManualToolSessionState): boolean {
  if (!session.activeTool) return false;
  if (session.clearedExistingLayer) return true;
  return session.strokesCommitted - session.undoneSteps > 0;
}

export function getManualToolDisplayName(tool: ManualToolTab): string {
  switch (tool) {
    case 'erase':
      return 'Erase';
    case 'restore':
      return 'Restore';
    case 'pen':
      return 'Pen';
  }
}

export function openToolFromUi(
  prev: ManualToolSessionState,
  tool: ManualToolTab
): ManualToolSessionState {
  const switchingLayerGroup =
    prev.activeTool !== null &&
    ((prev.activeTool === 'pen') !== (tool === 'pen'));

  if (!prev.activeTool || switchingLayerGroup) {
    return {
      activeTool: tool,
      panelOpen: true,
      strokesCommitted: 0,
      undoneSteps: 0,
      clearedExistingLayer: false
    };
  }

  // Reopening settings for same tool / brush pair keeps current session stroke count.
  return {
    ...prev,
    activeTool: tool,
    panelOpen: true
  };
}

export function chooseToolSettings(
  prev: ManualToolSessionState
): ManualToolSessionState {
  if (!prev.activeTool) return prev;
  return {
    ...prev,
    panelOpen: false
  };
}

export function dismissToolSettingsX(
  _prev: ManualToolSessionState
): ManualToolSessionState {
  return { ...INITIAL_MANUAL_TOOL_SESSION };
}

export function recordSessionStrokeCommit(
  prev: ManualToolSessionState
): ManualToolSessionState {
  if (!prev.activeTool) return prev;
  const activeCount = Math.max(0, prev.strokesCommitted - prev.undoneSteps);
  return {
    ...prev,
    strokesCommitted: activeCount + 1,
    undoneSteps: 0
  };
}

export function recordSessionUndo(
  prev: ManualToolSessionState
): ManualToolSessionState {
  if (!prev.activeTool) return prev;
  if (prev.strokesCommitted - prev.undoneSteps <= 0) return prev;
  return {
    ...prev,
    undoneSteps: prev.undoneSteps + 1
  };
}

export function recordSessionRedo(
  prev: ManualToolSessionState
): ManualToolSessionState {
  if (!prev.activeTool) return prev;
  if (prev.undoneSteps <= 0) return prev;
  return {
    ...prev,
    undoneSteps: prev.undoneSteps - 1
  };
}

export function recordSessionReset(
  prev: ManualToolSessionState,
  hadExistingMarks: boolean
): ManualToolSessionState {
  if (!prev.activeTool) return prev;
  return {
    ...prev,
    strokesCommitted: 0,
    undoneSteps: 0,
    clearedExistingLayer: prev.clearedExistingLayer || hadExistingMarks
  };
}

export function finishToolSession(): ManualToolSessionState {
  return { ...INITIAL_MANUAL_TOOL_SESSION };
}
