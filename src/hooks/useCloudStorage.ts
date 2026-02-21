import { useEffect, useCallback, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { TextList, AppState, DEFAULT_APP_STATE, DEFAULT_MERGE_STATE } from '@/lib/mergerTypes';
import { useAuth } from '@/hooks/useAuth';

interface CloudStorageResult {
  appState: AppState;
  setAppState: React.Dispatch<React.SetStateAction<AppState>>;
  isLoading: boolean;
  isSyncing: boolean;
  loadError: string | null;
  saveNow: () => Promise<void>;
  retryLoad: () => void;
}

export function useCloudStorage(): CloudStorageResult {
  const { user } = useAuth();
  const [appState, setAppState] = useState<AppState>(DEFAULT_APP_STATE);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSavedStateRef = useRef<string>('');

  // Load state from cloud when user changes
  useEffect(() => {
    if (user) {
      loadFromCloud();
    } else {
      // Reset to default state if no user
      setAppState(DEFAULT_APP_STATE);
      setIsLoading(false);
    }
  }, [user?.id]);

  // Auto-save state when it changes (debounced)
  useEffect(() => {
    if (isLoading || !user) return;

    const currentStateStr = JSON.stringify({
      files: appState.files,
      settings: appState.settings,
      selectedFileIds: appState.selectedFileIds,
      filesCollapsed: appState.filesCollapsed,
    });

    // Skip if state hasn't changed
    if (currentStateStr === lastSavedStateRef.current) return;

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      saveToCloud();
    }, 2000);

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [appState.files, appState.settings, appState.selectedFileIds, appState.filesCollapsed, isLoading, user]);

  const loadFromCloud = async () => {
    if (!user) return;
    
    try {
      setIsLoading(true);
      setLoadError(null);

      // Load text lists for this user
      const { data: listsData, error: listsError } = await supabase
        .from('text_lists')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });

      if (listsError) throw listsError;

      // Load app settings for this user
      const { data: settingsData, error: settingsError } = await supabase
        .from('app_settings')
        .select('*')
        .eq('user_id', user.id)
        .limit(1)
        .maybeSingle();

      if (settingsError) throw settingsError;

      // Convert cloud data to app state
      const files: TextList[] = (listsData || []).map((item) => ({
        id: item.list_id,
        name: item.name,
        displayName: item.display_name,
        lines: item.lines || [],
        timeInterval: item.time_interval,
      }));

      const newState: AppState = {
        files,
        mergeState: DEFAULT_MERGE_STATE,
        settings: settingsData
          ? {
              startFromLine: settingsData.start_from_line,
              mergeAllAtOnce: settingsData.merge_all_at_once,
              fileTransitionInterval: settingsData.file_transition_interval,
              cycleInterval: settingsData.cycle_interval,
              repeatOnCompletion: settingsData.repeat_on_completion,
              autoCleanEnabled: settingsData.auto_clean_enabled ?? false,
              maxRows: settingsData.max_rows ?? 1000,
            }
          : DEFAULT_APP_STATE.settings,
        selectedFileIds: settingsData?.selected_file_ids || [],
        filesCollapsed: settingsData?.files_collapsed || false,
      };

      setAppState(newState);
      lastSavedStateRef.current = JSON.stringify({
        files: newState.files,
        settings: newState.settings,
        selectedFileIds: newState.selectedFileIds,
        filesCollapsed: newState.filesCollapsed,
      });
    } catch (error) {
      console.error('Failed to load from cloud:', error);
      setLoadError('Could not connect to the server. The backend may be temporarily unavailable.');
      // Still allow the app to work with default state
      setAppState(DEFAULT_APP_STATE);
    } finally {
      setIsLoading(false);
    }
  };

  const retryLoad = () => {
    if (user) {
      loadFromCloud();
    }
  };

  const saveToCloud = useCallback(async () => {
    if (!user) return;
    
    try {
      setIsSyncing(true);

      // Get current lists from cloud to compare
      const { data: existingLists } = await supabase
        .from('text_lists')
        .select('list_id')
        .eq('user_id', user.id);

      const existingIds = new Set((existingLists || []).map((l) => l.list_id));
      const currentIds = new Set(appState.files.map((f) => f.id));

      // Delete removed lists
      const idsToDelete = [...existingIds].filter((id) => !currentIds.has(id));
      if (idsToDelete.length > 0) {
        await supabase
          .from('text_lists')
          .delete()
          .eq('user_id', user.id)
          .in('list_id', idsToDelete);
      }

      // Upsert all current lists
      if (appState.files.length > 0) {
        const listsToUpsert = appState.files.map((file) => ({
          list_id: file.id,
          name: file.name,
          display_name: file.displayName,
          lines: file.lines,
          time_interval: file.timeInterval,
          user_id: user.id,
        }));

        const { error: upsertError } = await supabase
          .from('text_lists')
          .upsert(listsToUpsert, { onConflict: 'list_id' });

        if (upsertError) throw upsertError;
      }

      // Upsert settings (single row per user)
      const settingsToSave = {
        user_id: user.id,
        start_from_line: appState.settings.startFromLine,
        merge_all_at_once: appState.settings.mergeAllAtOnce,
        file_transition_interval: appState.settings.fileTransitionInterval,
        cycle_interval: appState.settings.cycleInterval,
        repeat_on_completion: appState.settings.repeatOnCompletion,
        auto_clean_enabled: appState.settings.autoCleanEnabled,
        max_rows: appState.settings.maxRows,
        selected_file_ids: appState.selectedFileIds,
        files_collapsed: appState.filesCollapsed,
      };

      // Check if settings exist for this user
      const { data: existingSettings } = await supabase
        .from('app_settings')
        .select('id')
        .eq('user_id', user.id)
        .limit(1)
        .maybeSingle();

      if (existingSettings) {
        await supabase
          .from('app_settings')
          .update(settingsToSave)
          .eq('id', existingSettings.id);
      } else {
        await supabase.from('app_settings').insert(settingsToSave);
      }

      lastSavedStateRef.current = JSON.stringify({
        files: appState.files,
        settings: appState.settings,
        selectedFileIds: appState.selectedFileIds,
        filesCollapsed: appState.filesCollapsed,
      });
    } catch (error) {
      console.error('Failed to save to cloud:', error);
    } finally {
      setIsSyncing(false);
    }
  }, [appState, user]);

  const saveNow = useCallback(async () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    await saveToCloud();
  }, [saveToCloud]);

  return {
    appState,
    setAppState,
    isLoading,
    isSyncing,
    loadError,
    saveNow,
    retryLoad,
  };
}
