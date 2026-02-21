export interface TextList {
  id: string;
  name: string;
  displayName: string;
  lines: string[];
  timeInterval: number; // in seconds
}

export interface MergeState {
  isRunning: boolean;
  isPaused: boolean;
  currentRowIndex: number;
  mergedLines: string[];
  startTime: number | null;
  pausedTime: number | null;
}

export interface AppState {
  files: TextList[];
  mergeState: MergeState;
  settings: {
    startFromLine: number;
    mergeAllAtOnce: boolean;
    fileTransitionInterval: number; // ms - delay between files in same row
    cycleInterval: number; // ms - delay after completing all files before next row
    repeatOnCompletion: boolean; // auto-repeat when complete
    autoCleanEnabled: boolean; // auto-clean merged list when maxRows exceeded
    maxRows: number; // max rows before auto-clean triggers
  };
  selectedFileIds: string[];
  filesCollapsed: boolean;
}

export const DEFAULT_MERGE_STATE: MergeState = {
  isRunning: false,
  isPaused: false,
  currentRowIndex: 0,
  mergedLines: [],
  startTime: null,
  pausedTime: null,
};

export const DEFAULT_APP_STATE: AppState = {
  files: [],
  mergeState: DEFAULT_MERGE_STATE,
  settings: {
    startFromLine: 1,
    mergeAllAtOnce: false,
    fileTransitionInterval: 0,
    cycleInterval: 0,
    repeatOnCompletion: false,
    autoCleanEnabled: false,
    maxRows: 1000,
  },
  selectedFileIds: [],
  filesCollapsed: false,
};

export const STORAGE_KEY = 'text-merger-state';

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save state:', e);
  }
}

export function loadState(): AppState | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error('Failed to load state:', e);
  }
  return null;
}

export function truncateFileName(name: string, maxLength: number = 25): string {
  if (name.length <= maxLength) return name;
  const ext = name.includes('.') ? '.' + name.split('.').pop() : '';
  const baseName = name.slice(0, name.length - ext.length);
  const truncatedBase = baseName.slice(0, maxLength - ext.length - 3);
  return `${truncatedBase}...${ext}`;
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

export function formatTime(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  if (hrs > 0) {
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function estimateTimeRemaining(
  files: TextList[],
  currentRow: number,
  mergeAllAtOnce: boolean,
  fileTransitionInterval: number = 0, // ms
  cycleInterval: number = 0 // ms
): number {
  if (mergeAllAtOnce || files.length === 0) return 0;
  
  const maxRows = Math.max(...files.map(f => f.lines.length), 0);
  const remainingRows = Math.max(0, maxRows - currentRow);
  
  if (remainingRows === 0) return 0;
  
  const numFiles = files.length;
  
  // Time per row = (numFiles - 1) * fileTransitionInterval + cycleInterval
  // The fileTransitionInterval is applied between each file in a row
  // The cycleInterval is applied after completing all files before next row
  const timePerRowMs = (numFiles - 1) * fileTransitionInterval + cycleInterval;
  
  // Total remaining time in milliseconds
  const totalRemainingMs = remainingRows * timePerRowMs;
  
  // Return in seconds
  return totalRemainingMs / 1000;
}
