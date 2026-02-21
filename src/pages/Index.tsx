import React, { useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import { Layers, Cloud, Loader2, LogOut, AlertTriangle, RefreshCw } from 'lucide-react';
import { FileListPanel } from '@/components/FileListPanel';
import { MergedListDisplay } from '@/components/MergedListDisplay';
import { ControlPanel } from '@/components/ControlPanel';
import { Button } from '@/components/ui/button';
import { MergeState } from '@/lib/mergerTypes';
import { useMergeEngine } from '@/lib/useMergeEngine';
import { useCloudStorage } from '@/hooks/useCloudStorage';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

const Index = () => {
  const { user, isLoading: authLoading, signOut } = useAuth();
  const { appState, setAppState, isLoading, isSyncing, loadError, saveNow, retryLoad } = useCloudStorage();

  const { files, mergeState, settings, selectedFileIds, filesCollapsed } = appState;

  const updateMergeState = useCallback((newState: Partial<MergeState>) => {
    setAppState((prev) => ({
      ...prev,
      mergeState: { ...prev.mergeState, ...newState },
    }));
  }, [setAppState]);

  const addMergedLine = useCallback((line: string) => {
    setAppState((prev) => {
      const newMergedLines = [...prev.mergeState.mergedLines, line];
      
      // Auto-clean: if enabled and exceeded maxRows, clear the list
      if (prev.settings.autoCleanEnabled && newMergedLines.length > prev.settings.maxRows) {
        return {
          ...prev,
          mergeState: {
            ...prev.mergeState,
            mergedLines: [], // Clear the list
          },
        };
      }
      
      return {
        ...prev,
        mergeState: {
          ...prev.mergeState,
          mergedLines: newMergedLines,
        },
      };
    });
  }, [setAppState]);

  const { start, pause, resume, reset, clearMergedList } = useMergeEngine({
    files,
    mergeState,
    startFromLine: settings.startFromLine,
    mergeAllAtOnce: settings.mergeAllAtOnce,
    fileTransitionInterval: settings.fileTransitionInterval,
    cycleInterval: settings.cycleInterval,
    repeatOnCompletion: settings.repeatOnCompletion,
    onMergeUpdate: updateMergeState,
    onMergedLineAdd: addMergedLine,
  });

  const handleFilesChange = useCallback((newFiles: typeof files) => {
    setAppState((prev) => ({ ...prev, files: newFiles }));
  }, [setAppState]);

  const handleSelectedIdsChange = useCallback((ids: string[]) => {
    setAppState((prev) => ({ ...prev, selectedFileIds: ids }));
  }, [setAppState]);

  const handleSettingsChange = useCallback(
    (newSettings: Partial<typeof settings>) => {
      setAppState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...newSettings },
      }));
    },
    [setAppState]
  );

  const handleFilesCollapsedChange = useCallback((collapsed: boolean) => {
    setAppState((prev) => ({ ...prev, filesCollapsed: collapsed }));
  }, [setAppState]);

  const handleSaveState = useCallback(async () => {
    await saveNow();
    toast({
      title: 'Saved to cloud',
      description: 'Your lists and settings have been saved to the cloud.',
    });
  }, [saveNow]);

  const handleSignOut = async () => {
    await signOut();
    toast({
      title: 'Signed out',
      description: 'You have been signed out.',
    });
  };

  // Redirect to auth if not logged in
  if (!authLoading && !user) {
    return <Navigate to="/auth" replace />;
  }

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading your lists from cloud...</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-4 max-w-md text-center">
          <div className="p-3 rounded-full bg-destructive/20">
            <AlertTriangle className="h-8 w-8 text-destructive" />
          </div>
          <h2 className="text-xl font-semibold">Connection Issue</h2>
          <p className="text-muted-foreground">
            {loadError}
          </p>
          <div className="flex gap-3">
            <Button onClick={retryLoad} variant="default">
              <RefreshCw className="mr-2 h-4 w-4" />
              Retry
            </Button>
            <Button onClick={handleSignOut} variant="outline">
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/20 text-primary">
                <Layers size={24} />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">Text List Merger</h1>
                <p className="text-sm text-muted-foreground">
                  Merge up to 200 lists with custom time intervals
                </p>
              </div>
            </div>
            {/* Cloud sync indicator and user menu */}
            <div className="flex items-center gap-4">
              {isSyncing ? (
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="hidden sm:inline text-sm">Syncing...</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-green-600 dark:text-green-400">
                  <Cloud className="h-4 w-4" />
                  <span className="hidden sm:inline text-sm">Cloud synced</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground hidden md:inline">
                  {user?.email}
                </span>
                <Button variant="ghost" size="sm" onClick={handleSignOut}>
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline ml-1">Sign out</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 container max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
          {/* Left Panel - Files */}
          <div className={`${filesCollapsed ? 'lg:col-span-12' : 'lg:col-span-5 xl:col-span-4'} flex flex-col ${filesCollapsed ? '' : 'min-h-[400px] lg:min-h-0 lg:h-[calc(100vh-220px)]'}`}>
            <FileListPanel
              files={files}
              selectedIds={selectedFileIds}
              onFilesChange={handleFilesChange}
              onSelectedIdsChange={handleSelectedIdsChange}
              disabled={mergeState.isRunning && !mergeState.isPaused}
              isCollapsed={filesCollapsed}
              onCollapsedChange={handleFilesCollapsedChange}
            />
          </div>

          {/* Right Panel - Controls + Merged List */}
          <div className={`${filesCollapsed ? 'lg:col-span-12' : 'lg:col-span-7 xl:col-span-8'} flex flex-col gap-4 min-h-[500px] lg:min-h-0 lg:h-[calc(100vh-220px)]`}>
            <ControlPanel
              files={files}
              mergeState={mergeState}
              settings={settings}
              onSettingsChange={handleSettingsChange}
              onStart={start}
              onPause={pause}
              onResume={resume}
              onReset={reset}
              onSaveState={handleSaveState}
            />

            <div className="flex-1 min-h-0">
              <MergedListDisplay
                lines={mergeState.mergedLines}
                currentRow={mergeState.currentRowIndex}
                onClear={clearMergedList}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/30 bg-card/30 py-3">
        <div className="container max-w-7xl mx-auto px-4">
          <p className="text-xs text-muted-foreground text-center">
            Supports Excel (.xlsx, .xls), CSV, and text files • Auto-saves to cloud
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
