import { supabase } from "./supabase";

// Helper: Map Supabase PostgreSQL row to frontend model
const mapSupabaseToFrontend = (item) => {
  if (!item) return null;
  return {
    id: item.id,
    title: item.title || "",
    alternativeTitles: item.alternative_titles || [],
    episode: item.episode,
    link: item.link,
    isNSFW: item.is_nsfw,
    thumbnail: item.thumbnail || "",
    updatedAt: item.updated_at,
  };
};

// Get all comics from Supabase
export const getAllComics = async () => {
  try {
    let allData = [];
    let from = 0;
    const limit = 1000;
    let hasMore = true;

    while (hasMore) {
      const { data, error } = await supabase
        .from("comics")
        .select("*")
        .order("title", { ascending: true })
        .range(from, from + limit - 1);

      if (error) throw error;

      allData = [...allData, ...(data || [])];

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
          episode: parseInt(comicData.episode),
          link: comicData.link,
          is_nsfw: comicData.isNSFW || false,
          thumbnail: comicData.thumbnail || "",
        },
      ])
      .select();

    if (error) throw error;
    return mapSupabaseToFrontend(data[0]);
  } catch (error) {
    console.error("Error adding comic:", error);
    throw error;
  }
};

// Update comic
export const updateComic = async (comicId, comicData) => {
  try {
    const { data, error } = await supabase
      .from("comics")
      .update({
        title: (comicData.title || "").trim(),
        alternative_titles: comicData.alternativeTitles || [],
        episode: parseInt(comicData.episode),
        link: comicData.link,
        is_nsfw: comicData.isNSFW || false,
        thumbnail: comicData.thumbnail || "",
        updated_at: new Date().toISOString(),
      })
      .eq("id", comicId)
      .select();

    if (error) throw error;
    return mapSupabaseToFrontend(data[0]);
  } catch (error) {
    console.error("Error updating comic:", error);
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
    const { error } = await supabase
      .from("comics")
      .delete()
      .in("id", comicIds);

    if (error) throw error;
    return comicIds;
  } catch (error) {
    console.error("Error bulk deleting comics:", error);
    throw error;
  }
};

// Bulk upload
export const bulkUploadComics = async (comicsArray) => {
  try {
    const toInsert = [];
    const toUpdate = [];

    comicsArray.forEach((comic) => {
      const data = {
        title: (comic.title || "").trim(),
        alternative_titles: comic.alternativeTitles || [],
        episode: parseInt(comic.episode),
        link: comic.link,
        is_nsfw: comic.isNSFW || false,
        thumbnail: comic.thumbnail || "",
      };
      if (comic.id) {
        data.id = comic.id;
        data.updated_at = new Date().toISOString();
        toUpdate.push(data);
      } else {
        toInsert.push(data);
      }
    });

    let insertedCount = 0;
    let updatedCount = 0;

    if (toInsert.length > 0) {
      const { data: insertRes, error: insertError } = await supabase
        .from("comics")
        .insert(toInsert)
        .select();
      if (insertError) throw insertError;
      insertedCount = insertRes.length;
    }

    if (toUpdate.length > 0) {
      const { data: updateRes, error: updateError } = await supabase
        .from("comics")
        .upsert(toUpdate)
        .select();
      if (updateError) throw updateError;
      updatedCount = updateRes.length;
    }

    return insertedCount + updatedCount;
  } catch (error) {
    console.error("Error bulk uploading comics:", error);
    throw error;
  }
};
