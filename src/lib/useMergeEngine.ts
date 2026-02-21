import { useCallback, useRef, useEffect } from 'react';
import { TextList, MergeState } from './mergerTypes';

interface UseMergeEngineProps {
  files: TextList[];
  mergeState: MergeState;
  startFromLine: number;
  mergeAllAtOnce: boolean;
  fileTransitionInterval: number; // ms
  cycleInterval: number; // ms
  repeatOnCompletion: boolean;
  onMergeUpdate: (newState: Partial<MergeState>) => void;
  onMergedLineAdd: (line: string) => void;
}

export function useMergeEngine({
  files,
  mergeState,
  startFromLine,
  mergeAllAtOnce,
  fileTransitionInterval,
  cycleInterval,
  repeatOnCompletion,
  onMergeUpdate,
  onMergedLineAdd,
}: UseMergeEngineProps) {
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const currentFileIndexRef = useRef(0);
  const isRunningRef = useRef(false);
  const isPausedRef = useRef(false);

  const maxRows = Math.max(...files.map(f => f.lines.length), 0);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const scheduleNext = useCallback((callback: () => void, delay: number) => {
    clearTimer();
    timerRef.current = setTimeout(callback, delay);
  }, [clearTimer]);

  const processFileInRow = useCallback((rowIndex: number, fileIndex: number) => {
    // Check if we should stop
    if (!isRunningRef.current || isPausedRef.current) {
      return;
    }

    if (files.length === 0 || rowIndex >= maxRows) {
      // Check if repeat on completion is enabled
      if (repeatOnCompletion && maxRows > 0 && isRunningRef.current) {
        // Clear merged list and restart
        onMergeUpdate({
          currentRowIndex: 0,
          mergedLines: [],
          startTime: Date.now(),
        });
        currentFileIndexRef.current = 0;
        scheduleNext(() => {
          processFileInRow(0, 0);
        }, cycleInterval > 0 ? cycleInterval : 100);
        return;
      }
      isRunningRef.current = false;
      isPausedRef.current = false;
      onMergeUpdate({ isRunning: false, isPaused: false });
      return;
    }

    // Get line from current file
    const currentFile = files[fileIndex];
    const line = currentFile?.lines[rowIndex] ?? '';
    
    if (line) {
      onMergedLineAdd(line);
    }

    const nextFileIndex = fileIndex + 1;

    if (nextFileIndex < files.length) {
      // Move to next file in same row
      currentFileIndexRef.current = nextFileIndex;
      
      if (!mergeAllAtOnce && fileTransitionInterval > 0) {
        scheduleNext(() => {
          processFileInRow(rowIndex, nextFileIndex);
        }, fileTransitionInterval);
      } else {
        scheduleNext(() => processFileInRow(rowIndex, nextFileIndex), 0);
      }
    } else {
      // Completed all files in this row, move to next row
      const nextRow = rowIndex + 1;
      onMergeUpdate({ currentRowIndex: nextRow });

      if (nextRow >= maxRows) {
        // Check for repeat
        if (repeatOnCompletion && isRunningRef.current) {
          onMergeUpdate({
            currentRowIndex: 0,
            mergedLines: [],
            startTime: Date.now(),
          });
          currentFileIndexRef.current = 0;
          scheduleNext(() => {
            processFileInRow(0, 0);
          }, cycleInterval > 0 ? cycleInterval : 100);
          return;
        }
        isRunningRef.current = false;
        isPausedRef.current = false;
        onMergeUpdate({ isRunning: false, isPaused: false });
        return;
      }

      currentFileIndexRef.current = 0;

      if (!mergeAllAtOnce && cycleInterval > 0) {
        scheduleNext(() => {
          processFileInRow(nextRow, 0);
        }, cycleInterval);
      } else {
        scheduleNext(() => processFileInRow(nextRow, 0), 0);
      }
    }
  }, [files, maxRows, mergeAllAtOnce, fileTransitionInterval, cycleInterval, repeatOnCompletion, onMergeUpdate, onMergedLineAdd, scheduleNext]);

  const start = useCallback(() => {
    clearTimer();
    const startRow = Math.max(0, startFromLine - 1);
    isRunningRef.current = true;
    isPausedRef.current = false;
    onMergeUpdate({
      isRunning: true,
      isPaused: false,
      currentRowIndex: startRow,
      startTime: Date.now(),
      pausedTime: null,
    });
    currentFileIndexRef.current = 0;
    scheduleNext(() => processFileInRow(startRow, 0), 0);
  }, [clearTimer, startFromLine, onMergeUpdate, processFileInRow, scheduleNext]);

  const pause = useCallback(() => {
    clearTimer();
    isRunningRef.current = false;
    isPausedRef.current = true;
    onMergeUpdate({
      isRunning: false,
      isPaused: true,
      pausedTime: Date.now(),
    });
  }, [clearTimer, onMergeUpdate]);

  const resume = useCallback(() => {
    if (!mergeState.isPaused) return;

    isRunningRef.current = true;
    isPausedRef.current = false;
    onMergeUpdate({
      isRunning: true,
      isPaused: false,
      pausedTime: null,
    });
    scheduleNext(
      () => processFileInRow(mergeState.currentRowIndex, currentFileIndexRef.current),
      0
    );
  }, [mergeState.isPaused, mergeState.currentRowIndex, onMergeUpdate, processFileInRow, scheduleNext]);

  const reset = useCallback(() => {
    clearTimer();
    isRunningRef.current = false;
    isPausedRef.current = false;
    currentFileIndexRef.current = 0;
    onMergeUpdate({
      isRunning: false,
      isPaused: false,
      currentRowIndex: 0,
      mergedLines: [],
      startTime: null,
      pausedTime: null,
    });
  }, [clearTimer, onMergeUpdate]);

  const clearMergedList = useCallback(() => {
    onMergeUpdate({ mergedLines: [] });
  }, [onMergeUpdate]);

  useEffect(() => {
    return () => {
      clearTimer();
      isRunningRef.current = false;
      isPausedRef.current = false;
    };
  }, [clearTimer]);

  return {
    start,
    pause,
    resume,
    reset,
    clearMergedList,
    maxRows,
    isComplete: mergeState.currentRowIndex >= maxRows && !mergeState.isRunning,
  };
}
