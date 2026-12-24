// `npm run reset-data`: puts back the sample data, dated around today.
import { createSampleData } from "./sample-data.js";
import { dbPath, writeDb } from "./store.js";

await writeDb(createSampleData());
console.log(`Đã tạo lại dữ liệu mẫu tại ${dbPath}`);
