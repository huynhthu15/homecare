// The whole API, free of Node.js APIs: server.js puts it behind HTTP, the demo build runs it in the browser.
import { identify } from "./accounts.js";
import { upgradeRecords } from "./legacy-records.js";
import { Refusal } from "./refusal.js";
import { adminRoutes } from "./routes/admin.js";
import { authRoutes } from "./routes/auth.js";
import { conversationRoutes } from "./routes/conversations.js";
import { homeRoutes } from "./routes/home.js";
import { paymentRoutes } from "./routes/payments.js";
import { publicRoutes } from "./routes/public.js";
import { technicianRoutes } from "./routes/technician.js";
import { visitRoutes } from "./routes/visits.js";

let readDb;
let writeDb;

/** The store decides where the data lives. */
export function connectStore(store) {
  ({ readDb, writeDb } = store);
}

/**
 * Every route is `{ method, path, role, handle }`. `role` is undefined for public routes, otherwise one role or a list.
 * `handle` gets `{ db, user, technician, role, body, query, params, save }` and returns the payload, or `reply(status, payload)`.
 */
const routes = [
  ...publicRoutes, ...authRoutes, ...homeRoutes, ...visitRoutes, ...paymentRoutes, ...conversationRoutes, ...technicianRoutes, ...adminRoutes
].map((route) => ({ ...route, pattern: new RegExp(`^${route.path.replace(/:(\w+)/g, "(?<$1>[^/]+)")}$`) }));

function findRoute(method, pathname) {
  for (const route of routes) {
    const match = route.method === method && route.pattern.exec(pathname);
    if (match) return { route, params: Object.fromEntries(Object.entries(match.groups || {}).map(([key, value]) => [key, decodeURIComponent(value)])) };
  }
  return null;
}

async function answer({ method, url, headers, body }) {
  const { pathname, searchParams } = new URL(url || "/", "http://localhost");
  const db = upgradeRecords(await readDb());
  const caller = identify(db, headers.authorization);
  const found = findRoute(method, pathname);

  if (!found) return { status: 404, payload: { message: "Không tìm thấy endpoint" } };
  const { route, params } = found;
  if (route.role) {
    if (!caller.role) return { status: 401, payload: { message: "Vui lòng đăng nhập để tiếp tục" } };
    if (![route.role].flat().includes(caller.role)) return { status: 403, payload: { message: "Tài khoản này không dùng được chức năng vừa chọn" } };
  }

  let changed = method !== "GET";
  const save = () => {
    changed = true;
  };
  const result = await route.handle({ db, ...caller, body, params, query: searchParams, save });
  if (changed) await writeDb(db);
  return result?.isReply ? { status: result.status, payload: result.payload } : { status: 200, payload: result };
}

async function safely(request) {
  try {
    return await answer(request);
  } catch (error) {
    if (error instanceof Refusal) return { status: error.status, payload: { message: error.message } };
    if (error instanceof URIError) return { status: 400, payload: { message: "Địa chỉ không hợp lệ" } };
    return { status: 500, payload: { message: error.message || "Lỗi server" } };
  }
}

// Every handler reads, changes and rewrites all the data. Running them one at a time
// stops overlapping requests (for example GPS updates and payments) from losing each other's data.
let queue = Promise.resolve();

/** Takes `{ method, url, headers, body }` with a parsed body, resolves to `{ status, payload }`. */
export function handleRequest(request) {
  const result = queue.then(() => safely(request));
  queue = result;
  return result;
}
