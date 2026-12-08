import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  getAllComics,
  addComic as addComicDB,
  updateComic as updateComicDB,
  patchComic as patchComicDB,
  updateComicsNSFWBulk as updateComicsNSFWBulkDB,
  deleteComic as deleteComicDB,
  deleteComicsBulk as deleteComicsBulkDB,
  bulkSyncComics,
  buildComicSearchText,
} from "../supabase/supabaseService";
import { isDuplicateTitle, isDuplicateLink } from "../utils/titleUtils";

export const useComics = (showNSFW = false, enabled = true) => {
  const [allComics, setAllComics] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const allComicsRef = useRef(allComics);
  allComicsRef.current = allComics;

  const requestSeqRef = useRef(0);

  const comics = useMemo(
    () => (showNSFW ? allComics : allComics.filter((c) => !c.isNSFW)),
    [allComics, showNSFW]
  );

  const loadComics = useCallback(async () => {
    if (!enabled) return;
    const seq = ++requestSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      const data = await getAllComics({ includeNSFW: showNSFW });
      if (seq !== requestSeqRef.current) return;
      setAllComics(data);
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      setError("Failed to load comic records from Supabase.");
      console.error(err);
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [enabled, showNSFW]);

  useEffect(() => {
    if (!enabled) {
      requestSeqRef.current++;
      setAllComics([]);
      setError(null);
      setLoading(false);
      return;
    }
    loadComics();
  }, [enabled, loadComics]);

  const addComic = useCallback(async (comicData) => {
    setLoading(true);
    setError(null);
    try {
      const snapshot = allComicsRef.current;
      if (isDuplicateTitle(comicData, snapshot)) {
        throw new Error("A comic with this title already exists.");
      }

      if (isDuplicateLink(comicData.link, snapshot)) {
        throw new Error("A comic with this reading link already exists.");
      }

      const newComic = await addComicDB(comicData);
      setAllComics((prev) => [newComic, ...prev]);

      return { success: true, message: "Comic added to catalog." };
    } catch (err) {
      setError(err.message || "Failed to add comic.");
      return { success: false, message: err.message };
    } finally {
      setLoading(false);
    }
  }, []);

  const updateComic = useCallback(async (comicId, comicData) => {
    setLoading(true);
    setError(null);
    try {
      const snapshot = allComicsRef.current;
      if (isDuplicateTitle(comicData, snapshot, comicId)) {
        throw new Error("A comic with this title already exists.");
      }

      if (isDuplicateLink(comicData.link, snapshot, comicId)) {
        throw new Error("A comic with this reading link already exists.");
      }

      const updated = await updateComicDB(comicId, comicData);
      setAllComics((prev) =>
        prev.map((c) => (c.id === comicId ? updated : c))
      );

      return { success: true, message: "Comic updated." };
    } catch (err) {
      setError(err.message || "Failed to update comic.");
      return { success: false, message: err.message };
    } finally {
      setLoading(false);
    }
  }, []);

  const inlineUpdateComic = useCallback(async (comicId, partialData) => {
    const existing = allComicsRef.current.find((c) => c.id === comicId);
    if (!existing) {
      return { success: false, message: "Comic record not found." };
    }

    const nowIso = new Date().toISOString();
    const nowMs = Date.now();
    const nextTitle =
      partialData.title !== undefined ? partialData.title : existing.title;
    const nextAltTitles =
      partialData.alternativeTitles !== undefined
        ? partialData.alternativeTitles
        : existing.alternativeTitles;
    const nextLink =
      partialData.link !== undefined ? partialData.link : existing.link;

    const optimisticRecord = {
      ...existing,
      ...partialData,
      episode:
        partialData.episode !== undefined
          ? parseInt(partialData.episode, 10)
          : existing.episode,
      updatedAt: nowIso,
      updatedAtMs: nowMs,
      searchText:
        partialData.title !== undefined ||
        partialData.alternativeTitles !== undefined ||
        partialData.link !== undefined
          ? buildComicSearchText(nextTitle, nextAltTitles, nextLink)
          : existing.searchText,
    };

    // Optimistic UI update for zero-latency feedback
    setAllComics((prev) =>
      prev.map((c) => (c.id === comicId ? optimisticRecord : c))
    );

    try {
      const updated = await patchComicDB(comicId, partialData);
      setAllComics((prev) =>
        prev.map((c) => (c.id === comicId ? updated : c))
      );
      return { success: true, comic: updated, message: "Changes saved." };
    } catch (err) {
      // Roll back to previous record on failure
      setAllComics((prev) =>
        prev.map((c) => (c.id === comicId ? existing : c))
      );
      console.error("inlineUpdateComic error:", err);
      return {
        success: false,
        message: err.message || "Failed to save changes.",
      };
    }
  }, []);

  const deleteComic = useCallback(async (comicId) => {
    setLoading(true);
    setError(null);
    try {
      await deleteComicDB(comicId);
      setAllComics((prev) => prev.filter((c) => c.id !== comicId));
      return { success: true, message: "Comic deleted." };
    } catch (err) {
      setError(err.message || "Failed to delete comic.");
      return { success: false, message: err.message };
    } finally {
      setLoading(false);
    }
  }, []);

  const bulkDeleteComics = useCallback(async (comicIds) => {
    if (!comicIds || comicIds.length === 0) {
      return { success: false, message: "No comics selected." };
    }
    setLoading(true);
    setError(null);
    try {
      await deleteComicsBulkDB(comicIds);
      const idSet = new Set(comicIds);
      setAllComics((prev) => prev.filter((c) => !idSet.has(c.id)));
      return { success: true, message: `${comicIds.length} comics deleted.` };
    } catch (err) {
      setError(err.message || "Failed to delete selected comics.");
      return {
        success: false,
        message: err.message || "Failed to delete selected comics.",
      };
    } finally {
      setLoading(false);
    }
  }, []);

  const bulkUpdateNSFW = useCallback(async (comicIds, nextIsNSFW) => {
    if (!comicIds || comicIds.length === 0) {
      return { success: false, message: "No comics selected." };
    }
    setLoading(true);
    setError(null);
    try {
      const updatedRows = await updateComicsNSFWBulkDB(comicIds, nextIsNSFW);
      const updatedMap = new Map(updatedRows.map((row) => [row.id, row]));

      setAllComics((prev) =>
        prev.map((c) => updatedMap.get(c.id) || c)
      );

      return {
        success: true,
        message: `${updatedRows.length} comics marked as ${
          nextIsNSFW ? "18+" : "Safe"
        }.`,
      };
    } catch (err) {
      setError(err.message || "Failed to update comic status.");
      return {
        success: false,
        message: err.message || "Failed to update comic status.",
      };
    } finally {
      setLoading(false);
    }
  }, []);

  const bulkUpload = useCallback(async (comicsArray) => {
    setLoading(true);
    setError(null);
    try {
      const { inserted, updated } = await bulkSyncComics(comicsArray);
      const updatedMap = new Map(updated.map((row) => [row.id, row]));

      setAllComics((prev) => {
        const seenIds = new Set();
        const merged = prev.map((c) => {
          const next = updatedMap.get(c.id);
          if (next) {
            seenIds.add(c.id);
            return next;
          }
          return c;
        });
        const newUpdated = updated.filter((u) => !seenIds.has(u.id));
        return [...inserted, ...newUpdated, ...merged];
      });

      return {
        success: true,
        message: `${comicsArray.length} comics imported.`,
      };
    } catch (err) {
      setError(err.message || "Failed to import comics.");
      return { success: false, message: err.message };
    } finally {
      setLoading(false);
    }
  }, []);

  return useMemo(
    () => ({
      comics,
      loading,
      error,
      loadComics,
      addComic,
      updateComic,
      inlineUpdateComic,
      deleteComic,
      bulkDeleteComics,
      bulkUpdateNSFW,
      bulkUpload,
    }),
    [
      comics,
      loading,
      error,
      loadComics,
      addComic,
      updateComic,
      inlineUpdateComic,
      deleteComic,
      bulkDeleteComics,
      bulkUpdateNSFW,
      bulkUpload,
    ]
  );
};
