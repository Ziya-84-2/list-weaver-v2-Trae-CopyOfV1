import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FileSpreadsheet, FileText, Trash2, ListOrdered } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { exportToExcel, exportToText } from '@/lib/fileParser';

interface MergedListDisplayProps {
  lines: string[];
  currentRow: number;
  onClear: () => void;
}

export function MergedListDisplay({
  lines,
  currentRow,
  onClear,
}: MergedListDisplayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [followTail, setFollowTail] = useState(true);

  const scrollToBottom = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    requestAnimationFrame(() => {
      container.scrollTop = container.scrollHeight;
    });
  }, []);

  const handleScroll = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const thresholdPx = 24;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;

    setFollowTail(distanceFromBottom <= thresholdPx);
  }, []);

  // Keep the latest items visible (unless user scrolls up to inspect history)
  useEffect(() => {
    if (!followTail) return;
    scrollToBottom();
  }, [lines.length, followTail, scrollToBottom]);

  // Ensure we start “following” on first render
  useEffect(() => {
    scrollToBottom();
  }, [scrollToBottom]);

  return (
    <div className="glass-panel flex flex-col">
      <div className="flex items-center justify-between p-3 sm:p-4 border-b border-border/50">
        <div className="flex items-center gap-2 sm:gap-3">
          <ListOrdered size={20} className="text-primary" />
          <h2 className="font-semibold text-sm sm:text-base">Merged List</h2>
          <span className="text-xs sm:text-sm text-muted-foreground">({lines.length})</span>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => void exportToExcel(lines)}
            disabled={lines.length === 0}
            title="Export to Excel"
            className="h-8 w-8"
          >
            <FileSpreadsheet size={16} />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => exportToText(lines)}
            disabled={lines.length === 0}
            title="Export to TXT"
            className="h-8 w-8"
          >
            <FileText size={16} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClear}
            disabled={lines.length === 0}
            title="Clear list"
            className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 w-8"
          >
            <Trash2 size={18} />
          </Button>
        </div>
      </div>

      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="overflow-auto px-3 py-0 h-[31.5rem]"
        aria-label="Merged results"
      >
        {lines.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <ListOrdered size={48} className="mb-4 opacity-30" />
            <p className="text-sm">No merged lines yet</p>
            <p className="text-xs">Start the merge process to see results</p>
          </div>
        ) : (
          <div className="inline-block min-w-full">
            {lines.map((line, index) => (
              <div
                key={index}
                className={`merge-row h-7 py-0 px-3 flex items-center animate-slide-up ${
                  index === lines.length - 1 ? 'glow-border' : ''
                }`}
                style={{ animationDelay: `${Math.min(index * 0.02, 0.5)}s` }}
              >
                <span className="mono-text text-xs text-muted-foreground mr-3 shrink-0">
                  {String(index + 1).padStart(4, '0')}
                </span>
                <span className="whitespace-nowrap">{line}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

