import React from 'react';
import { Play, Pause, RotateCcw, Zap, Save, Clock, Repeat, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MergeState, formatTime, estimateTimeRemaining, TextList } from '@/lib/mergerTypes';

interface ControlPanelProps {
  files: TextList[];
  mergeState: MergeState;
  settings: {
    startFromLine: number;
    mergeAllAtOnce: boolean;
    fileTransitionInterval: number;
    cycleInterval: number;
    repeatOnCompletion: boolean;
    autoCleanEnabled: boolean;
    maxRows: number;
  };
  onSettingsChange: (settings: { 
    startFromLine?: number; 
    mergeAllAtOnce?: boolean;
    fileTransitionInterval?: number;
    cycleInterval?: number;
    repeatOnCompletion?: boolean;
    autoCleanEnabled?: boolean;
    maxRows?: number;
  }) => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
  onSaveState: () => void;
}

export function ControlPanel({
  files,
  mergeState,
  settings,
  onSettingsChange,
  onStart,
  onPause,
  onResume,
  onReset,
  onSaveState,
}: ControlPanelProps) {
  const maxRows = Math.max(...files.map((f) => f.lines.length), 0);
  const progress = maxRows > 0 ? (mergeState.currentRowIndex / maxRows) * 100 : 0;
  const timeRemaining = estimateTimeRemaining(
    files,
    mergeState.currentRowIndex,
    settings.mergeAllAtOnce,
    settings.fileTransitionInterval,
    settings.cycleInterval
  );
  const isComplete = mergeState.currentRowIndex >= maxRows && !mergeState.isRunning;

  return (
    <div className="glass-panel p-4 space-y-4">
      {/* Progress Display */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <div className="text-center">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
              Progress
            </p>
            <p className="counter-display text-primary">
              {mergeState.currentRowIndex}
              <span className="text-muted-foreground text-lg mx-1">/</span>
              {maxRows}
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
              Percentage
            </p>
            <p className="counter-display text-primary">
              {progress.toFixed(1)}%
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
              Time Remaining
            </p>
            <p className="time-display">
              {settings.mergeAllAtOnce ? '--:--' : formatTime(timeRemaining)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!mergeState.isRunning && !mergeState.isPaused ? (
            <Button
              onClick={onStart}
              disabled={files.length === 0}
              className="control-btn-primary gap-2"
            >
              <Play size={16} />
              Start
            </Button>
          ) : mergeState.isPaused ? (
            <Button onClick={onResume} className="control-btn-primary gap-2">
              <Play size={16} />
              Resume
            </Button>
          ) : (
            <Button onClick={onPause} variant="secondary" className="gap-2">
              <Pause size={16} />
              Pause
            </Button>
          )}
          <Button
            onClick={onReset}
            variant="outline"
            className="gap-2"
            disabled={!mergeState.isRunning && mergeState.mergedLines.length === 0}
          >
            <RotateCcw size={16} />
            Reset
          </Button>
          <Button
            onClick={onSaveState}
            variant="outline"
            className="gap-2"
          >
            <Save size={16} />
            Save
          </Button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="progress-bar">
        <div
          className="progress-fill"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Settings Row */}
      <div className="flex flex-wrap items-center gap-4 pt-2">
        <div className="flex items-center gap-2">
          <label className="text-sm text-muted-foreground">Start from line:</label>
          <input
            type="number"
            min="1"
            max={maxRows || 1}
            value={settings.startFromLine}
            onChange={(e) =>
              onSettingsChange({ startFromLine: parseInt(e.target.value) || 1 })
            }
            disabled={mergeState.isRunning && !mergeState.isPaused}
            className="input-field w-20 text-center"
          />
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.mergeAllAtOnce}
            onChange={(e) => onSettingsChange({ mergeAllAtOnce: e.target.checked })}
            disabled={mergeState.isRunning && !mergeState.isPaused}
            className="rounded border-border"
          />
          <span className="text-sm flex items-center gap-1">
            <Zap size={14} className="text-warning" />
            Merge all at once (no delays)
          </span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.repeatOnCompletion}
            onChange={(e) => onSettingsChange({ repeatOnCompletion: e.target.checked })}
            disabled={mergeState.isRunning && !mergeState.isPaused}
            className="rounded border-border"
          />
          <span className="text-sm flex items-center gap-1">
            <Repeat size={14} className="text-primary" />
            Repeat on completion
          </span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.autoCleanEnabled}
            onChange={(e) => onSettingsChange({ autoCleanEnabled: e.target.checked })}
            disabled={mergeState.isRunning && !mergeState.isPaused}
            className="rounded border-border"
          />
          <span className="text-sm flex items-center gap-1">
            <Trash2 size={14} className="text-destructive" />
            Auto-Clean
          </span>
        </label>

        {settings.autoCleanEnabled && (
          <div className="flex items-center gap-2">
            <label className="text-sm text-muted-foreground">Max rows:</label>
            <input
              type="number"
              min="1"
              value={settings.maxRows}
              onChange={(e) =>
                onSettingsChange({ maxRows: parseInt(e.target.value) || 1000 })
              }
              disabled={mergeState.isRunning && !mergeState.isPaused}
              className="input-field w-24 text-center"
            />
          </div>
        )}

        {isComplete && maxRows > 0 && !settings.repeatOnCompletion && (
          <span className="text-success text-sm font-medium animate-fade-in">
            ✓ Merge complete!
          </span>
        )}
      </div>

      {/* Time Intervals */}
      {!settings.mergeAllAtOnce && (
        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-border/30">
          <div className="flex items-center gap-2">
            <Clock size={14} className="text-muted-foreground" />
            <label className="text-sm text-muted-foreground">File to file:</label>
            <input
              type="number"
              min="0"
              step="100"
              value={settings.fileTransitionInterval}
              onChange={(e) =>
                onSettingsChange({ fileTransitionInterval: parseInt(e.target.value) || 0 })
              }
              disabled={mergeState.isRunning && !mergeState.isPaused}
              className="input-field w-24 text-center"
            />
            <span className="text-xs text-muted-foreground">ms</span>
          </div>

          <div className="flex items-center gap-2">
            <Clock size={14} className="text-muted-foreground" />
            <label className="text-sm text-muted-foreground">After cycle:</label>
            <input
              type="number"
              min="0"
              step="100"
              value={settings.cycleInterval}
              onChange={(e) =>
                onSettingsChange({ cycleInterval: parseInt(e.target.value) || 0 })
              }
              disabled={mergeState.isRunning && !mergeState.isPaused}
              className="input-field w-24 text-center"
            />
            <span className="text-xs text-muted-foreground">ms</span>
          </div>
        </div>
      )}
    </div>
  );
}
