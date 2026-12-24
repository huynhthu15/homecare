import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createSampleData } from "./sample-data.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const dbPath = process.env.DB_PATH || resolve(__dirname, "../data/homecare.json");

/** A missing file is created with sample data dated around today. */
export async function readDb() {
  try {
    return JSON.parse(await readFile(dbPath, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    const data = createSampleData();
    await writeDb(data);
    return data;
  }
}

/** Written to a second file first, so stopping the server half-way never leaves broken data. */
export async function writeDb(data) {
  await mkdir(dirname(dbPath), { recursive: true });
  await writeFile(`${dbPath}.tmp`, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  await rename(`${dbPath}.tmp`, dbPath);
}
