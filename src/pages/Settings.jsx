import { useState, useRef } from "react";
import {
  AlertTriangle,
  Download,
  FileJson,
  FileSpreadsheet,
  Play,
  ShieldCheck,
  Terminal,
  Trash2,
  Upload,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getTitlesList } from "../utils/titleUtils";

export const Settings = ({ comics, bulkUpload, showNotification }) => {
  const { canEdit } = useAuth();
  const jsonInputRef = useRef(null);
  const csvInputRef = useRef(null);

  const [logs, setLogs] = useState([
    {
      time: new Date().toLocaleTimeString("en-US"),
      type: "info",
      message: "System ready for duplicate checks, imports, and exports.",
    },
  ]);
  const [duplicateMode, setDuplicateMode] = useState("skip");

  const addLog = (type, message) => {
    setLogs((prev) => [
      ...prev,
      {
        time: new Date().toLocaleTimeString("en-US"),
        type,
        message,
      },
    ]);
  };

  const clearLogs = () => {
    setLogs([
      {
        time: new Date().toLocaleTimeString("en-US"),
        type: "info",
        message: "Activity log cleared.",
      },
    ]);
  };

  const parseCSVLine = (line) => {
    const result = [];
    let insideQuote = false;
    let entry = "";
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (insideQuote && line[i + 1] === '"') {
          entry += '"';
          i++;
        } else {
          insideQuote = !insideQuote;
        }
      } else if (char === "," && !insideQuote) {
        result.push(entry);
        entry = "";
      } else {
        entry += char;
      }
    }
    result.push(entry);
    return result;
  };

  const parseCSV = (text) => {
    const lines = text.split(/\r?\n/);
    if (lines.length <= 1) return [];

    const firstLine = lines[0].trim();
    if (!firstLine) return [];
    const headers = parseCSVLine(firstLine).map((h) => h.trim().toLowerCase());
    const results = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const matches = parseCSVLine(line);
      const row = {};
      headers.forEach((header, index) => {
        row[header] = matches[index] !== undefined ? matches[index].trim() : "";
      });
      results.push(row);
    }
    return results;
  };

  const processImport = async (rawData, formatName) => {
    if (!canEdit) {
      addLog("error", "Access denied: Guest mode cannot import comics.");
      showNotification("Guest mode cannot import comics.", "error");
      return;
    }

    addLog("info", `Analyzing ${rawData.length} rows from ${formatName} file...`);

    let hasPipeSeparator = false;
    for (let i = 0; i < rawData.length; i++) {
      const item = rawData[i];
      const title = item.title || item.Title || "";
      if (title.includes("|")) {
        hasPipeSeparator = true;
        break;
      }

      const altVal =
        item.alternativeTitles ||
        item.alternative_titles ||
        item.altTitles ||
        item.alt_titles ||
        item.alternativetitles ||
        "";
      if (Array.isArray(altVal)) {
        if (altVal.some((t) => typeof t === "string" && t.includes("|"))) {
          hasPipeSeparator = true;
          break;
        }
      } else if (typeof altVal === "string" && altVal.includes("|")) {
        hasPipeSeparator = true;
        break;
      }
    }

    if (hasPipeSeparator) {
      addLog("error", "Import aborted: title contains the forbidden '|' character.");
      showNotification("File contains forbidden '|' separator in title.", "error");
      return;
    }

    const validComics = [];
    let duplicateCount = 0;
    let newCount = 0;
    let updateCount = 0;

    const importedTitlesInSession = new Set();
    const importedLinksInSession = new Set();

    const isThumbnailBrokenOrEmpty = (url) => {
      if (!url || url.trim() === "") return true;
      const u = url.trim().toLowerCase();
      return !u.startsWith("http://") && !u.startsWith("https://");
    };

    rawData.forEach((item, index) => {
      const title = (item.title || item.Title || "").trim();
      const rawEps = item.episode ?? item.Episode ?? item.eps;
      const parsedEps =
        rawEps !== undefined && rawEps !== null && rawEps !== "" ? parseInt(rawEps, 10) : 1;
      const episode = isNaN(parsedEps) ? 1 : parsedEps;
      const link = (item.link || item.Link || item.url || "").trim();
      const isNSFW =
        item.isNSFW === true ||
        item.isNSFW === "true" ||
        item.is_nsfw === true ||
        item.is_nsfw === "true" ||
        item.nsfw === "true" ||
        item.nsfw === true;
      const thumbnail = (item.thumbnail || item.Thumbnail || item.cover || "").trim();

      if (!title || !link) {
        addLog("warning", `Row #${index + 2}: Skipped due to missing title or link.`);
        return;
      }

      let alternativeTitles = [];
      const altVal =
        item.alternativeTitles ||
        item.alternative_titles ||
        item.altTitles ||
        item.alt_titles ||
        item.alternativetitles;
      if (Array.isArray(altVal)) {
        alternativeTitles = altVal.map((t) => (t || "").trim()).filter(Boolean);
      } else if (typeof altVal === "string") {
        alternativeTitles = altVal.split(";").map((t) => t.trim()).filter(Boolean);
      }

      const cleanLink = link.toLowerCase();
      const itemTitlesLower = [title, ...alternativeTitles]
        .map((t) => t.toLowerCase())
        .filter(Boolean);

      const isSessionDuplicateTitle = itemTitlesLower.some((t) =>
        importedTitlesInSession.has(t)
      );
      const isSessionDuplicateLink = cleanLink && importedLinksInSession.has(cleanLink);

      if (isSessionDuplicateTitle || isSessionDuplicateLink) {
        duplicateCount++;
        addLog("warning", `Row #${index + 2}: Skipped duplicate entry within uploaded file.`);
        return;
      }

      const matchedComic = comics.find((c) => {
        const existingTitles = getTitlesList(c);
        if (itemTitlesLower.some((t) => existingTitles.includes(t))) return true;
        if (cleanLink && c.link && c.link.trim().toLowerCase() === cleanLink) return true;
        return false;
      });

      if (matchedComic) {
        let needsUpdate = false;
        const updateLogMsg = [];
        const updatedFields = {
          id: matchedComic.id,
          title: matchedComic.title,
          episode: matchedComic.episode,
          link: matchedComic.link,
          isNSFW: matchedComic.isNSFW,
          thumbnail: matchedComic.thumbnail || "",
          alternativeTitles: matchedComic.alternativeTitles || [],
        };

        if (duplicateMode === "overwrite") {
          if (episode !== matchedComic.episode) {
            updatedFields.episode = episode;
            needsUpdate = true;
            updateLogMsg.push(`episode updated to ${episode}`);
          }
          if (link !== matchedComic.link) {
            updatedFields.link = link;
            needsUpdate = true;
            updateLogMsg.push("link updated");
          }
          if (!isThumbnailBrokenOrEmpty(thumbnail) && thumbnail !== matchedComic.thumbnail) {
            updatedFields.thumbnail = thumbnail;
            needsUpdate = true;
            updateLogMsg.push("cover updated");
          }
        } else if (
          isThumbnailBrokenOrEmpty(matchedComic.thumbnail) &&
          !isThumbnailBrokenOrEmpty(thumbnail)
        ) {
          updatedFields.thumbnail = thumbnail;
          needsUpdate = true;
          updateLogMsg.push("missing cover filled");
        }

        const existingTitlesLower = getTitlesList(matchedComic);
        const newAlternativeTitlesToAdd = [];
        [title, ...alternativeTitles].forEach((cand) => {
          if (cand && !existingTitlesLower.includes(cand.toLowerCase())) {
            newAlternativeTitlesToAdd.push(cand);
          }
        });

        if (newAlternativeTitlesToAdd.length > 0) {
          updatedFields.alternativeTitles = [
            ...(matchedComic.alternativeTitles || []),
            ...newAlternativeTitlesToAdd,
          ];
          needsUpdate = true;
          updateLogMsg.push(`added alternative titles (${newAlternativeTitlesToAdd.join(", ")})`);
        }

        if (needsUpdate) {
          updateCount++;
          validComics.push(updatedFields);
          addLog(
            "info",
            `Row #${index + 2}: Update queued for "${matchedComic.title}" (${updateLogMsg.join(", ")}).`
          );
        } else {
          duplicateCount++;
          addLog(
            "warning",
            `Duplicate: "${title}" already exists with no new changes. Skipped.`
          );
        }
      } else {
        newCount++;
        validComics.push({
          title,
          alternativeTitles,
          episode,
          link,
          isNSFW,
          thumbnail,
        });
      }

      itemTitlesLower.forEach((t) => importedTitlesInSession.add(t));
      if (cleanLink) importedLinksInSession.add(cleanLink);
    });

    if (validComics.length === 0) {
      addLog(
        "warning",
        `Import stopped: 0 new or updated rows out of ${rawData.length} (${duplicateCount} duplicates).`
      );
      showNotification("No new or updated comics to import.", "error");
      return;
    }

    addLog(
      "info",
      `Syncing ${validComics.length} comics (${newCount} new, ${updateCount} updated)...`
    );
    const result = await bulkUpload(validComics);

    if (result.success) {
      addLog(
        "success",
        `Import finished: ${newCount} comics added and ${updateCount} comics updated.`
      );
      showNotification(`Processed ${validComics.length} comic records.`, "success");
    } else {
      addLog("error", `Failed to save imported comics: ${result.message}`);
      showNotification("Import failed.", "error");
    }
  };

  const handleJSONImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    addLog("info", `Reading file: ${file.name}`);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const jsonData = JSON.parse(event.target.result);
        const dataArr = Array.isArray(jsonData) ? jsonData : [jsonData];
        processImport(dataArr, "JSON");
      } catch {
        addLog("error", "Invalid JSON file format.");
        showNotification("Invalid JSON format.", "error");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleCSVImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    addLog("info", `Reading file: ${file.name}`);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const csvData = parseCSV(event.target.result);
        processImport(csvData, "CSV");
      } catch {
        addLog("error", "Invalid CSV file format.");
        showNotification("Invalid CSV format.", "error");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleJSONExport = () => {
    addLog("info", "Starting JSON export...");
    try {
      const cleanData = comics.map((c) => ({
        title: c.title,
        alternativeTitles: c.alternativeTitles || [],
        episode: c.episode,
        link: c.link,
        isNSFW: c.isNSFW,
        thumbnail: c.thumbnail,
      }));

      const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
        JSON.stringify(cleanData, null, 2)
      )}`;

      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", jsonString);
      downloadAnchor.setAttribute(
        "download",
        `comics_export_${new Date().toISOString().split("T")[0]}.json`
      );
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      addLog("success", `Exported ${cleanData.length} comics to JSON.`);
      showNotification("JSON export complete.", "success");
    } catch (err) {
      addLog("error", `JSON export failed: ${err.message}`);
    }
  };

  const handleCSVExport = () => {
    addLog("info", "Starting CSV export...");
    try {
      const csvRows = ["Title,AlternativeTitles,Episode,Link,isNSFW,Thumbnail"];

      comics.forEach((c) => {
        const escapedTitle = `"${(c.title || "").replace(/"/g, '""')}"`;
        const altTitlesStr = (c.alternativeTitles || []).join("; ");
        const escapedAltTitles = `"${altTitlesStr.replace(/"/g, '""')}"`;
        const escapedLink = `"${(c.link || "").replace(/"/g, '""')}"`;
        const escapedCover = `"${(c.thumbnail || "").replace(/"/g, '""')}"`;
        csvRows.push(
          `${escapedTitle},${escapedAltTitles},${c.episode},${escapedLink},${c.isNSFW},${escapedCover}`
        );
      });

      const csvString = `data:text/csv;charset=utf-8,${encodeURIComponent(csvRows.join("\n"))}`;

      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", csvString);
      downloadAnchor.setAttribute(
        "download",
        `comics_export_${new Date().toISOString().split("T")[0]}.csv`
      );
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      addLog("success", `Exported ${comics.length} comics to CSV.`);
      showNotification("CSV export complete.", "success");
    } catch (err) {
      addLog("error", `CSV export failed: ${err.message}`);
    }
  };

  const runLocalDuplicateCheck = () => {
    addLog("info", `Checking integrity across ${comics.length} comic records...`);

    let duplicateLinksCount = 0;
    let duplicateTitlesCount = 0;

    const linkGroups = {};
    comics.forEach((comic) => {
      const cleanLink = (comic.link || "").trim().toLowerCase();
      if (!cleanLink) return;
      if (!linkGroups[cleanLink]) linkGroups[cleanLink] = [];
      linkGroups[cleanLink].push(comic);
    });

    const duplicateLinks = Object.entries(linkGroups).filter(([, group]) => group.length > 1);
    if (duplicateLinks.length > 0) {
      addLog("warning", "Duplicate reading links found:");
      duplicateLinks.forEach(([link, group]) => {
        const info = group.map((c) => `"${c.title}" (${c.id.substring(0, 8)})`).join(" vs ");
        addLog("warning", `URL [${link}] is shared by: ${info}`);
        duplicateLinksCount += group.length - 1;
      });
    }

    const titleToComics = {};
    comics.forEach((comic) => {
      getTitlesList(comic).forEach((v) => {
        if (!titleToComics[v]) titleToComics[v] = [];
        titleToComics[v].push(comic);
      });
    });

    const duplicateTitles = Object.entries(titleToComics).filter(
      ([, group]) => group.length > 1
    );
    if (duplicateTitles.length > 0) {
      addLog("warning", "Duplicate titles or alternative titles found:");
      duplicateTitles.forEach(([variant, group]) => {
        const info = group.map((c) => `"${c.title}" (${c.id.substring(0, 8)})`).join(" vs ");
        addLog("warning", `Title [${variant}] appears in: ${info}`);
        duplicateTitlesCount += group.length - 1;
      });
    }

    if (duplicateLinksCount === 0 && duplicateTitlesCount === 0) {
      addLog("success", "Integrity check passed: no duplicate titles or links found.");
      showNotification("No duplicates found in catalog.", "success");
    } else {
      addLog(
        "error",
        `Found ${duplicateLinksCount} duplicate links and ${duplicateTitlesCount} duplicate titles.`
      );
      showNotification("Duplicates detected. Check activity log.", "error");
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="pb-5 border-b border-line-subtle">
        <h1 className="text-3xl font-extrabold tracking-tight text-ink-primary">
          Settings &amp; Backups
        </h1>
        <p className="text-sm text-ink-secondary mt-1.5 max-w-2xl">
          Scan your catalog for duplicates, batch import from JSON or CSV, or export offline backups.
        </p>
      </div>

      {/* Integrity Check Section */}
      <section
        aria-labelledby="integrity-heading"
        className="bg-surface/95 border border-line-subtle rounded-[14px] p-5 sm:p-6 shadow-[var(--shadow-sm)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <h2
            id="integrity-heading"
            className="text-lg font-bold text-ink-primary flex items-center gap-2"
          >
            <ShieldCheck className="w-5 h-5 text-accent" aria-hidden="true" />
            <span>Catalog Duplicate Check</span>
          </h2>
          <p className="text-sm text-ink-secondary max-w-xl leading-relaxed">
            Scan all {comics.length} visible records to detect overlapping main titles, alternative titles, or reading links.
          </p>
        </div>

        <button
          type="button"
          onClick={runLocalDuplicateCheck}
          className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-accent hover:bg-accent-hover text-accent-ink text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors duration-150 active:scale-[0.98] whitespace-nowrap self-start sm:self-center"
        >
          <Play className="w-4 h-4" aria-hidden="true" />
          <span>Run Integrity Check</span>
        </button>
      </section>

      {/* Import & Export Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section
          aria-labelledby="import-heading"
          className="bg-surface/95 border border-line-subtle rounded-[14px] p-5 sm:p-6 shadow-[var(--shadow-sm)] space-y-5"
        >
          <div className="space-y-1">
            <h2
              id="import-heading"
              className="text-lg font-bold text-ink-primary flex items-center gap-2"
            >
              <Upload className="w-5 h-5 text-accent" aria-hidden="true" />
              <span>Import Catalog</span>
            </h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Upload JSON or CSV files. Alternative titles and missing covers merge automatically when matched.
            </p>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-ink-muted">
              When matching records exist
            </span>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Import duplicate mode">
              <button
                type="button"
                role="radio"
                aria-checked={duplicateMode === "skip"}
                onClick={() => setDuplicateMode("skip")}
                className={`min-h-[44px] px-3 py-2 rounded-[10px] border text-xs font-bold transition-colors duration-150 ${
                  duplicateMode === "skip"
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-line-subtle bg-subtle text-ink-secondary hover:text-ink-primary"
                }`}
              >
                Skip duplicates
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={duplicateMode === "overwrite"}
                onClick={() => setDuplicateMode("overwrite")}
                className={`min-h-[44px] px-3 py-2 rounded-[10px] border text-xs font-bold transition-colors duration-150 ${
                  duplicateMode === "overwrite"
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-line-subtle bg-subtle text-ink-secondary hover:text-ink-primary"
                }`}
              >
                Update episode &amp; link
              </button>
            </div>
          </div>

          <input
            ref={jsonInputRef}
            type="file"
            accept=".json"
            onChange={handleJSONImport}
            disabled={!canEdit}
            className="sr-only"
            tabIndex={-1}
          />
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv"
            onChange={handleCSVImport}
            disabled={!canEdit}
            className="sr-only"
            tabIndex={-1}
          />

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              disabled={!canEdit}
              onClick={() => jsonInputRef.current?.click()}
              className="w-full min-h-[52px] px-4 py-3 rounded-[10px] border border-dashed border-line-strong bg-subtle hover:bg-canvas text-left flex items-center gap-3.5 transition-colors duration-150 disabled:opacity-50"
            >
              <FileJson className="w-5 h-5 text-accent flex-shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-sm font-bold text-ink-primary">Import JSON File</div>
                <div className="text-xs text-ink-muted">Batch upload a .json catalog array</div>
              </div>
            </button>

            <button
              type="button"
              disabled={!canEdit}
              onClick={() => csvInputRef.current?.click()}
              className="w-full min-h-[52px] px-4 py-3 rounded-[10px] border border-dashed border-line-strong bg-subtle hover:bg-canvas text-left flex items-center gap-3.5 transition-colors duration-150 disabled:opacity-50"
            >
              <FileSpreadsheet className="w-5 h-5 text-accent flex-shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-sm font-bold text-ink-primary">Import CSV File</div>
                <div className="text-xs text-ink-muted">Batch upload a comma-separated .csv sheet</div>
              </div>
            </button>
          </div>

          {!canEdit && (
            <div className="p-3 rounded-[10px] bg-warning-soft text-warning text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
              <span>Sign in as Admin to perform batch imports.</span>
            </div>
          )}
        </section>

        <section
          aria-labelledby="export-heading"
          className="bg-surface/95 border border-line-subtle rounded-[14px] p-5 sm:p-6 shadow-[var(--shadow-sm)] flex flex-col justify-between space-y-5"
        >
          <div className="space-y-1">
            <h2
              id="export-heading"
              className="text-lg font-bold text-ink-primary flex items-center gap-2"
            >
              <Download className="w-5 h-5 text-accent" aria-hidden="true" />
              <span>Export Backups</span>
            </h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              Download all {comics.length} visible comic records with episodes and links for offline backup.
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleJSONExport}
              className="w-full min-h-[52px] px-4 py-3 rounded-[10px] border border-line-subtle bg-subtle hover:bg-canvas text-left flex items-center gap-3.5 transition-colors duration-150"
            >
              <FileJson className="w-5 h-5 text-accent flex-shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-sm font-bold text-ink-primary">Download JSON Backup</div>
                <div className="text-xs text-ink-muted">Preserves full array structure</div>
              </div>
            </button>

            <button
              type="button"
              onClick={handleCSVExport}
              className="w-full min-h-[52px] px-4 py-3 rounded-[10px] border border-line-subtle bg-subtle hover:bg-canvas text-left flex items-center gap-3.5 transition-colors duration-150"
            >
              <FileSpreadsheet className="w-5 h-5 text-accent flex-shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-sm font-bold text-ink-primary">Download CSV Spreadsheet</div>
                <div className="text-xs text-ink-muted">Compatible with Excel and Google Sheets</div>
              </div>
            </button>
          </div>
        </section>
      </div>

      {/* Activity Log */}
      <section
        aria-labelledby="logs-heading"
        className="bg-surface/95 border border-line-subtle rounded-[14px] overflow-hidden shadow-[var(--shadow-sm)]"
      >
        <div className="px-5 py-3.5 border-b border-line-subtle flex items-center justify-between gap-4 bg-subtle">
          <h2 id="logs-heading" className="text-sm font-bold text-ink-primary flex items-center gap-2">
            <Terminal className="w-4 h-4 text-accent" aria-hidden="true" />
            <span>Activity Log</span>
          </h2>
          <button
            type="button"
            onClick={clearLogs}
            className="min-h-[44px] px-3 py-1.5 rounded-[8px] text-xs font-semibold text-ink-secondary hover:text-danger hover:bg-danger-soft inline-flex items-center gap-1.5 transition-colors duration-150"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear Log</span>
          </button>
        </div>

        <div className="h-[220px] overflow-y-auto p-4 font-mono text-xs space-y-2 bg-canvas text-ink-primary">
          {logs.map((log, index) => {
            let tagClass = "text-ink-secondary";
            let tagLabel = "[INFO]";

            if (log.type === "warning") {
              tagClass = "text-warning";
              tagLabel = "[WARN]";
            } else if (log.type === "error") {
              tagClass = "text-danger";
              tagLabel = "[ERROR]";
            } else if (log.type === "success") {
              tagClass = "text-accent";
              tagLabel = "[OK]";
            }

            return (
              <div key={index} className="flex flex-wrap sm:flex-nowrap gap-2 items-start leading-relaxed">
                <span className="text-ink-muted flex-shrink-0 tabular-nums">{log.time}</span>
                <span className={`${tagClass} font-bold flex-shrink-0`}>{tagLabel}</span>
                <span className="break-words min-w-0">{log.message}</span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
