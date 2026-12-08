import { useState, useEffect } from "react";
import {
  getAllComics,
  addComic as addComicDB,
  updateComic as updateComicDB,
  deleteComic as deleteComicDB,
  deleteComicsBulk as deleteComicsBulkDB,
  bulkUploadComics as bulkUploadDB,
} from "../supabase/supabaseService";
import { isDuplicateTitle, isDuplicateLink } from "../utils/titleUtils";

export const useComics = (showNSFW = false) => {
  const [allComics, setAllComics] = useState([]);
  const [comics, setComics] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadComics = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAllComics();
      setAllComics(data);
      const filtered = showNSFW ? data : data.filter((c) => !c.isNSFW);
      setComics(filtered);
    } catch (err) {
      setError("Failed to load comic records from Supabase.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (allComics.length > 0) {
      const filtered = showNSFW
        ? allComics
        : allComics.filter((c) => !c.isNSFW);
      setComics(filtered);
    }
  }, [showNSFW, allComics]);

  const addComic = async (comicData) => {
    setLoading(true);
    setError(null);
    try {
      if (isDuplicateTitle(comicData, allComics)) {
        throw new Error("A comic with this title already exists.");
      }

      if (isDuplicateLink(comicData.link, allComics)) {
        throw new Error("A comic with this reading link already exists.");
      }

      const newComic = await addComicDB(comicData);
      const updatedAll = [...allComics, newComic].sort((a, b) =>
        a.title.localeCompare(b.title)
      );
      setAllComics(updatedAll);
      setComics(showNSFW ? updatedAll : updatedAll.filter((c) => !c.isNSFW));

      return { success: true, message: "Comic added to catalog." };
    } catch (err) {
      setError(err.message || "Failed to add comic.");
      return { success: false, message: err.message };
    } finally {
      setLoading(false);
    }
  };

  const updateComic = async (comicId, comicData) => {
    setLoading(true);
    setError(null);
    try {
      if (isDuplicateTitle(comicData, allComics, comicId)) {
        throw new Error("A comic with this title already exists.");
      }

      if (isDuplicateLink(comicData.link, allComics, comicId)) {
        throw new Error("A comic with this reading link already exists.");
      }

      const updated = await updateComicDB(comicId, comicData);
      const updatedAll = allComics
        .map((c) => (c.id === comicId ? updated : c))
        .sort((a, b) => a.title.localeCompare(b.title));
      setAllComics(updatedAll);
      setComics(showNSFW ? updatedAll : updatedAll.filter((c) => !c.isNSFW));

      return { success: true, message: "Comic updated." };
    } catch (err) {
      setError(err.message || "Failed to update comic.");
      return { success: false, message: err.message };
    } finally {
      setLoading(false);
    }
  };

  const inlineUpdateComic = async (comicId, partialData) => {
    const existing = allComics.find((c) => c.id === comicId);
    if (!existing) {
      return { success: false, message: "Comic record not found." };
    }

    const merged = {
      title: partialData.title ?? existing.title,
      alternativeTitles: partialData.alternativeTitles ?? existing.alternativeTitles ?? [],
      episode:
        partialData.episode !== undefined
          ? parseInt(partialData.episode, 10)
          : existing.episode,
      link: partialData.link ?? existing.link,
      isNSFW: partialData.isNSFW !== undefined ? partialData.isNSFW : existing.isNSFW,
      thumbnail: partialData.thumbnail ?? existing.thumbnail ?? "",
    };

    try {
      const updated = await updateComicDB(comicId, merged);
      const updatedAll = allComics
        .map((c) => (c.id === comicId ? updated : c))
        .sort((a, b) => a.title.localeCompare(b.title));
      setAllComics(updatedAll);
      setComics(showNSFW ? updatedAll : updatedAll.filter((c) => !c.isNSFW));
      return { success: true, comic: updated, message: "Changes saved." };
    } catch (err) {
      console.error("inlineUpdateComic error:", err);
      return { success: false, message: err.message || "Failed to save changes." };
    }
  };

  const deleteComic = async (comicId) => {
    setLoading(true);
    setError(null);
    try {
      await deleteComicDB(comicId);
      const updatedAll = allComics.filter((c) => c.id !== comicId);
      setAllComics(updatedAll);
      setComics(updatedAll.filter((c) => showNSFW || !c.isNSFW));
      return { success: true, message: "Comic deleted." };
    } catch (err) {
      setError(err.message || "Failed to delete comic.");
      return { success: false, message: err.message };
    } finally {
      setLoading(false);
    }
  };

  const bulkDeleteComics = async (comicIds) => {
    if (!comicIds || comicIds.length === 0) {
      return { success: false, message: "No comics selected." };
    }
    setLoading(true);
    setError(null);
    try {
      await deleteComicsBulkDB(comicIds);
      const idSet = new Set(comicIds);
      const updatedAll = allComics.filter((c) => !idSet.has(c.id));
      setAllComics(updatedAll);
      setComics(updatedAll.filter((c) => showNSFW || !c.isNSFW));
      return { success: true, message: `${comicIds.length} comics deleted.` };
    } catch (err) {
      setError(err.message || "Failed to delete selected comics.");
      return { success: false, message: err.message || "Failed to delete selected comics." };
    } finally {
      setLoading(false);
    }
  };

  const bulkUpdateNSFW = async (comicIds, nextIsNSFW) => {
    if (!comicIds || comicIds.length === 0) {
      return { success: false, message: "No comics selected." };
    }
    setLoading(true);
    setError(null);
    try {
      const idSet = new Set(comicIds);
      const targets = allComics
        .filter((c) => idSet.has(c.id))
        .map((c) => ({ ...c, isNSFW: nextIsNSFW }));

      await bulkUploadDB(targets);
      await loadComics();
      return {
        success: true,
        message: `${targets.length} comics marked as ${nextIsNSFW ? "18+" : "Safe"}.`,
      };
    } catch (err) {
      setError(err.message || "Failed to update comic status.");
      return { success: false, message: err.message || "Failed to update comic status." };
    } finally {
      setLoading(false);
    }
  };

  const bulkUpload = async (comicsArray) => {
    setLoading(true);
    setError(null);
    try {
      await bulkUploadDB(comicsArray);
      await loadComics();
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
  };

  useEffect(() => {
    loadComics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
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
  };
};
