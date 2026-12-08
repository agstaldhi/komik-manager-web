import { supabase } from "./supabase";

const COMIC_SELECT_COLUMNS =
  "id,title,alternative_titles,episode,link,is_nsfw,thumbnail,updated_at";
const BULK_CHUNK_SIZE = 200;

export const buildComicSearchText = (title, alternativeTitles, link) => {
  const parts = [title || "", ...(alternativeTitles || []), link || ""];
  return parts.join("\u0000").toLowerCase();
};

// Helper: Map Supabase PostgreSQL row to frontend model with pre-computed indexes
const mapSupabaseToFrontend = (item) => {
  if (!item) return null;
  const title = item.title || "";
  const alternativeTitles = item.alternative_titles || [];
  const link = item.link || "";
  const updatedAt = item.updated_at;
  const parsedTime = updatedAt ? Date.parse(updatedAt) : 0;

  return {
    id: item.id,
    title,
    alternativeTitles,
    episode: item.episode,
    link,
    isNSFW: Boolean(item.is_nsfw),
    thumbnail: item.thumbnail || "",
    updatedAt,
    updatedAtMs: Number.isNaN(parsedTime) ? 0 : parsedTime,
    searchText: buildComicSearchText(title, alternativeTitles, link),
  };
};

// Get all comics from Supabase (optionally excluding NSFW server-side for guests)
export const getAllComics = async ({ includeNSFW = true } = {}) => {
  try {
    const allData = [];
    let from = 0;
    const limit = 1000;
    let hasMore = true;

    while (hasMore) {
      let query = supabase
        .from("comics")
        .select(COMIC_SELECT_COLUMNS)
        .order("title", { ascending: true })
        .range(from, from + limit - 1);

      if (!includeNSFW) {
        query = query.eq("is_nsfw", false);
      }

      const { data, error } = await query;
      if (error) throw error;

      if (data && data.length > 0) {
        allData.push(...data);
      }

      if (!data || data.length < limit) {
        hasMore = false;
      } else {
        from += limit;
      }
    }

    return allData.map(mapSupabaseToFrontend);
  } catch (error) {
    console.error("Error getting all comics from Supabase:", error);
    throw error;
  }
};

// Add new comic
export const addComic = async (comicData) => {
  try {
    const { data, error } = await supabase
      .from("comics")
      .insert([
        {
          title: (comicData.title || "").trim(),
          alternative_titles: comicData.alternativeTitles || [],
          episode: parseInt(comicData.episode, 10),
          link: comicData.link,
          is_nsfw: comicData.isNSFW || false,
          thumbnail: comicData.thumbnail || "",
        },
      ])
      .select(COMIC_SELECT_COLUMNS)
      .single();

    if (error) throw error;
    return mapSupabaseToFrontend(data);
  } catch (error) {
    console.error("Error adding comic:", error);
    throw error;
  }
};

// Update full comic record
export const updateComic = async (comicId, comicData) => {
  try {
    const { data, error } = await supabase
      .from("comics")
      .update({
        title: (comicData.title || "").trim(),
        alternative_titles: comicData.alternativeTitles || [],
        episode: parseInt(comicData.episode, 10),
        link: comicData.link,
        is_nsfw: comicData.isNSFW || false,
        thumbnail: comicData.thumbnail || "",
        updated_at: new Date().toISOString(),
      })
      .eq("id", comicId)
      .select(COMIC_SELECT_COLUMNS)
      .single();

    if (error) throw error;
    return mapSupabaseToFrontend(data);
  } catch (error) {
    console.error("Error updating comic:", error);
    throw error;
  }
};

// Patch only changed columns for fast inline updates
export const patchComic = async (comicId, partialData) => {
  try {
    const payload = {
      updated_at: new Date().toISOString(),
    };

    if (partialData.title !== undefined) {
      payload.title = (partialData.title || "").trim();
    }
    if (partialData.alternativeTitles !== undefined) {
      payload.alternative_titles = partialData.alternativeTitles || [];
    }
    if (partialData.episode !== undefined) {
      payload.episode = parseInt(partialData.episode, 10);
    }
    if (partialData.link !== undefined) {
      payload.link = partialData.link;
    }
    if (partialData.isNSFW !== undefined) {
      payload.is_nsfw = Boolean(partialData.isNSFW);
    }
    if (partialData.thumbnail !== undefined) {
      payload.thumbnail = partialData.thumbnail || "";
    }

    const { data, error } = await supabase
      .from("comics")
      .update(payload)
      .eq("id", comicId)
      .select(COMIC_SELECT_COLUMNS)
      .single();

    if (error) throw error;
    return mapSupabaseToFrontend(data);
  } catch (error) {
    console.error("Error patching comic:", error);
    throw error;
  }
};

// Bulk update NSFW flag in a single round-trip without re-sending full rows
export const updateComicsNSFWBulk = async (comicIds, isNSFW) => {
  if (!Array.isArray(comicIds) || comicIds.length === 0) return [];
  try {
    const updatedRows = [];
    const now = new Date().toISOString();

    for (let i = 0; i < comicIds.length; i += BULK_CHUNK_SIZE) {
      const chunk = comicIds.slice(i, i + BULK_CHUNK_SIZE);
      const { data, error } = await supabase
        .from("comics")
        .update({
          is_nsfw: Boolean(isNSFW),
          updated_at: now,
        })
        .in("id", chunk)
        .select(COMIC_SELECT_COLUMNS);

      if (error) throw error;
      if (data) updatedRows.push(...data.map(mapSupabaseToFrontend));
    }

    return updatedRows;
  } catch (error) {
    console.error("Error bulk updating comic NSFW status:", error);
    throw error;
  }
};

// Delete comic
export const deleteComic = async (comicId) => {
  try {
    const { error } = await supabase
      .from("comics")
      .delete()
      .eq("id", comicId);

    if (error) throw error;
    return comicId;
  } catch (error) {
    console.error("Error deleting comic:", error);
    throw error;
  }
};

// Bulk delete comics
export const deleteComicsBulk = async (comicIds) => {
  if (!Array.isArray(comicIds) || comicIds.length === 0) return [];
  try {
    for (let i = 0; i < comicIds.length; i += BULK_CHUNK_SIZE) {
      const chunk = comicIds.slice(i, i + BULK_CHUNK_SIZE);
      const { error } = await supabase
        .from("comics")
        .delete()
        .in("id", chunk);

      if (error) throw error;
    }
    return comicIds;
  } catch (error) {
    console.error("Error bulk deleting comics:", error);
    throw error;
  }
};

// Chunked bulk sync returning mapped rows for direct local state merge
export const bulkSyncComics = async (comicsArray) => {
  try {
    const toInsert = [];
    const toUpdate = [];
    const now = new Date().toISOString();

    comicsArray.forEach((comic) => {
      const data = {
        title: (comic.title || "").trim(),
        alternative_titles: comic.alternativeTitles || [],
        episode: parseInt(comic.episode, 10),
        link: comic.link,
        is_nsfw: comic.isNSFW || false,
        thumbnail: comic.thumbnail || "",
      };
      if (comic.id) {
        data.id = comic.id;
        data.updated_at = now;
        toUpdate.push(data);
      } else {
        toInsert.push(data);
      }
    });

    const inserted = [];
    const updated = [];

    for (let i = 0; i < toInsert.length; i += BULK_CHUNK_SIZE) {
      const chunk = toInsert.slice(i, i + BULK_CHUNK_SIZE);
      const { data: insertRes, error: insertError } = await supabase
        .from("comics")
        .insert(chunk)
        .select(COMIC_SELECT_COLUMNS);
      if (insertError) throw insertError;
      if (insertRes) inserted.push(...insertRes.map(mapSupabaseToFrontend));
    }

    for (let i = 0; i < toUpdate.length; i += BULK_CHUNK_SIZE) {
      const chunk = toUpdate.slice(i, i + BULK_CHUNK_SIZE);
      const { data: updateRes, error: updateError } = await supabase
        .from("comics")
        .upsert(chunk)
        .select(COMIC_SELECT_COLUMNS);
      if (updateError) throw updateError;
      if (updateRes) updated.push(...updateRes.map(mapSupabaseToFrontend));
    }

    return {
      inserted,
      updated,
      totalCount: inserted.length + updated.length,
    };
  } catch (error) {
    console.error("Error bulk uploading comics:", error);
    throw error;
  }
};

// Preserved public interface returning total synced count
export const bulkUploadComics = async (comicsArray) => {
  const { totalCount } = await bulkSyncComics(comicsArray);
  return totalCount;
};
