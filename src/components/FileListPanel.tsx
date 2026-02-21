import React, { useRef } from 'react';
import { ChevronDown, ChevronUp, Upload, Trash2, FileText, ArrowUpNarrowWide, ArrowDownNarrowWide } from 'lucide-react';
import { TextList } from '@/lib/mergerTypes';
import { parseFile } from '@/lib/fileParser';
import { FileCard } from './FileCard';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';

const getFirstNumber = (name: string): number => {
  // Match the first sequence of digits that doesn't start with 0 (or is just "0")
  const match = name.match(/[1-9]\d*|0/);
  if (match) {
    return parseInt(match[0], 10);
  }
  return Infinity; // Files without numbers go to the end
};

interface FileListPanelProps {
  files: TextList[];
  selectedIds: string[];
  onFilesChange: (files: TextList[]) => void;
  onSelectedIdsChange: (ids: string[]) => void;
  disabled?: boolean;
  isCollapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
}

export function FileListPanel({
  files,
  selectedIds,
  onFilesChange,
  onSelectedIdsChange,
  disabled = false,
  isCollapsed,
  onCollapsedChange,
}: FileListPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files ?? []);
    if (selectedFiles.length === 0) return;

    const totalFiles = files.length + selectedFiles.length;
    if (totalFiles > 200) {
      toast({
        title: 'Too many files',
        description: `Maximum 200 files allowed. You can add ${200 - files.length} more files.`,
        variant: 'destructive',
      });
      return;
    }

    try {
      const parsed = await Promise.all(selectedFiles.map(parseFile));
      onFilesChange([...files, ...parsed]);
      toast({
        title: 'Files imported',
        description: `${parsed.length} file(s) added successfully.`,
      });
    } catch (error) {
      toast({
        title: 'Import failed',
        description: 'Failed to parse one or more files.',
        variant: 'destructive',
      });
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSelect = (id: string, selected: boolean) => {
    if (selected) {
      onSelectedIdsChange([...selectedIds, id]);
    } else {
      onSelectedIdsChange(selectedIds.filter((i) => i !== id));
    }
  };

  const handleRemove = (id: string) => {
    onFilesChange(files.filter((f) => f.id !== id));
    onSelectedIdsChange(selectedIds.filter((i) => i !== id));
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    onFilesChange(files.filter((f) => !selectedIds.includes(f.id)));
    onSelectedIdsChange([]);
    toast({
      title: 'Files removed',
      description: `${selectedIds.length} file(s) deleted.`,
    });
  };

  const handleTimeIntervalChange = (id: string, interval: number) => {
    onFilesChange(
      files.map((f) => (f.id === id ? { ...f, timeInterval: interval } : f))
    );
  };

  const handleMoveUp = (id: string) => {
    const index = files.findIndex((f) => f.id === id);
    if (index > 0) {
      const newFiles = [...files];
      [newFiles[index - 1], newFiles[index]] = [newFiles[index], newFiles[index - 1]];
      onFilesChange(newFiles);
    }
  };

  const handleMoveDown = (id: string) => {
    const index = files.findIndex((f) => f.id === id);
    if (index < files.length - 1) {
      const newFiles = [...files];
      [newFiles[index], newFiles[index + 1]] = [newFiles[index + 1], newFiles[index]];
      onFilesChange(newFiles);
    }
  };

  const selectAll = () => {
    onSelectedIdsChange(files.map((f) => f.id));
  };

  const deselectAll = () => {
    onSelectedIdsChange([]);
  };

  const sortByNumber = (descending: boolean = false) => {
    const sorted = [...files].sort((a, b) => {
      const numA = getFirstNumber(a.name);
      const numB = getFirstNumber(b.name);
      return descending ? numB - numA : numA - numB;
    });
    onFilesChange(sorted);
    toast({
      title: 'Files sorted',
      description: descending ? 'Files sorted by number (high to low).' : 'Files sorted by number (low to high).',
    });
  };

  return (
    <div className={`glass-panel flex flex-col ${isCollapsed ? '' : 'h-full'}`}>
      <div
        className="flex items-center justify-between p-4 border-b border-border/50 cursor-pointer hover:bg-secondary/30 transition-colors"
        onClick={() => onCollapsedChange(!isCollapsed)}
      >
        <div className="flex items-center gap-3">
          <FileText size={20} className="text-primary" />
          <h2 className="font-semibold">Files</h2>
          <span className="text-sm text-muted-foreground">({files.length}/200)</span>
        </div>
        {isCollapsed ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
      </div>

      {!isCollapsed && (
        <div className="flex flex-col flex-1 overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 p-3 border-b border-border/30">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".txt,.csv,.xlsx,.xls"
              onChange={handleFileSelect}
              className="hidden"
              disabled={disabled}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled || files.length >= 200}
              className="gap-2"
            >
              <Upload size={14} />
              Import
            </Button>

            {files.length > 0 && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={selectAll}
                  disabled={disabled}
                >
                  Select All
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={deselectAll}
                  disabled={disabled || selectedIds.length === 0}
                >
                  Deselect
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => sortByNumber(false)}
                  disabled={disabled || files.length < 2}
                  className="gap-1"
                >
                  <ArrowUpNarrowWide size={14} />
                  Sort 1→200
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => sortByNumber(true)}
                  disabled={disabled || files.length < 2}
                  className="gap-1"
                >
                  <ArrowDownNarrowWide size={14} />
                  Sort 200→1
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleBulkDelete}
                  disabled={disabled || selectedIds.length === 0}
                  className="text-destructive hover:text-destructive hover:bg-destructive/10 gap-1"
                >
                  <Trash2 size={14} />
                  Delete ({selectedIds.length})
                </Button>
              </>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {files.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
                <FileText size={32} className="mb-2 opacity-50" />
                <p className="text-sm">No files imported</p>
                <p className="text-xs">Import Excel, CSV, or text files</p>
              </div>
            ) : (
              files.map((file, index) => (
                <FileCard
                  key={file.id}
                  file={file}
                  index={index}
                  totalFiles={files.length}
                  isSelected={selectedIds.includes(file.id)}
                  onSelect={handleSelect}
                  onRemove={handleRemove}
                  onTimeIntervalChange={handleTimeIntervalChange}
                  onMoveUp={handleMoveUp}
                  onMoveDown={handleMoveDown}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
