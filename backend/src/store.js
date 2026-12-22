import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { initialData } from "./seed-data.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = process.env.DB_PATH || resolve(__dirname, "../data/db.json");

export async function readDb() {
  try {
    const content = await readFile(dbPath, "utf8");
    const data = JSON.parse(content);
    let updated = false;

    if (!Array.isArray(data.paymentGateways)) {
      data.paymentGateways = structuredClone(initialData.paymentGateways);
      updated = true;
    }

    if (!data.bookingOptions) {
      data.bookingOptions = structuredClone(initialData.bookingOptions);
      updated = true;
    } else {
      for (const key of ["cleaningPlatformFee", "bookingPlatformFee", "paymentProtectionRate"]) {
        if (data.bookingOptions[key] === undefined) {
          data.bookingOptions[key] = initialData.bookingOptions[key];
          updated = true;
        }
      }
    }

    if (!data.profileOptions) {
      data.profileOptions = structuredClone(initialData.profileOptions);
      updated = true;
    }

    if (!data.repairOptions) {
      data.repairOptions = structuredClone(initialData.repairOptions);
      updated = true;
    }

    if (!Array.isArray(data.services)) {
      data.services = structuredClone(initialData.services);
      updated = true;
    } else {
      const serviceIds = new Set(data.services.map((service) => service.id));
      const missingServices = initialData.services.filter((service) => !serviceIds.has(service.id));
      if (missingServices.length > 0) {
        data.services.push(...structuredClone(missingServices));
        updated = true;
      }
    }

    if (updated) {
      await writeDb(data);
    }

    return data;
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }

    await writeDb(initialData);
    return structuredClone(initialData);
  }
}

export async function writeDb(data) {
  await mkdir(dirname(dbPath), { recursive: true });
  await writeFile(dbPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}
