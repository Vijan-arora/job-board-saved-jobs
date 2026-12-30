import { readFileSync, renameSync, writeFileSync } from "node:fs";

export function readSavedIds(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

export function writeSavedIds(file, ids) {
  // Replace the old list only after the new file is complete.
  writeFileSync(file + ".tmp", JSON.stringify(ids));
  renameSync(file + ".tmp", file);
}
