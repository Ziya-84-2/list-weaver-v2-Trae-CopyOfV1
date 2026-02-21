import React, { useMemo } from 'react';
import { ChevronUp, ChevronDown, X, Clock } from 'lucide-react';
import { TextList, truncateFileName } from '@/lib/mergerTypes';
import { Checkbox } from '@/components/ui/checkbox';

interface FileCardProps {
  file: TextList;
  isSelected: boolean;
  index: number;
  totalFiles: number;
  onSelect: (id: string, selected: boolean) => void;
  onRemove: (id: string) => void;
  onTimeIntervalChange: (id: string, interval: number) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
}

export function FileCard({
  file,
  isSelected,
  index,
  totalFiles,
  onSelect,
  onRemove,
  onTimeIntervalChange,
  onMoveUp,
  onMoveDown,
}: FileCardProps) {
  const displayName = useMemo(
    () => truncateFileName(file.name, 25),
    [file.name]
  );

  return (
    <div className={`file-card flex items-center gap-2 ${isSelected ? 'selected' : ''}`}>
      {/* Reorder buttons */}
      <div className="flex flex-col flex-shrink-0">
        <button
          onClick={() => onMoveUp(file.id)}
          disabled={index === 0}
          className="p-0.5 rounded hover:bg-secondary/50 disabled:opacity-30 disabled:cursor-not-allowed text-muted-foreground hover:text-foreground transition-colors"
          title="Move up"
        >
          <ChevronUp size={14} />
        </button>
        <button
          onClick={() => onMoveDown(file.id)}
          disabled={index === totalFiles - 1}
          className="p-0.5 rounded hover:bg-secondary/50 disabled:opacity-30 disabled:cursor-not-allowed text-muted-foreground hover:text-foreground transition-colors"
          title="Move down"
        >
          <ChevronDown size={14} />
        </button>
      </div>

      <Checkbox
        checked={isSelected}
        onCheckedChange={(checked) => onSelect(file.id, checked as boolean)}
        className="flex-shrink-0"
      />

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate" title={file.name}>
          {displayName}
        </p>
        <p className="text-xs text-muted-foreground">
          {file.lines.length} lines
        </p>
      </div>

      <div className="flex items-center gap-1 flex-shrink-0">
        <Clock size={12} className="text-muted-foreground" />
        <input
          type="number"
          min="0"
          step="0.1"
          value={file.timeInterval}
          onChange={(e) => onTimeIntervalChange(file.id, parseFloat(e.target.value) || 0)}
          className="input-field w-14 text-center text-xs py-1 px-1"
          title="Time interval (seconds)"
        />
        <span className="text-xs text-muted-foreground">s</span>
      </div>

      <button
        onClick={() => onRemove(file.id)}
        className="flex-shrink-0 p-1.5 rounded-md hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition-colors"
        title="Remove file"
      >
        <X size={14} />
      </button>
    </div>
  );
}
