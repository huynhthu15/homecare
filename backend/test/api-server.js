import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before } from "node:test";

/** Runs the real API with a throwaway database. Each test file needs its own port. */
export function useApiServer(port) {
  let server;
  let folder;

  before(async () => {
    folder = await mkdtemp(join(tmpdir(), "homecare-"));
    server = spawn(process.execPath, ["backend/src/server.js"], {
      env: { ...process.env, PORT: String(port), DB_PATH: join(folder, "db.json") },
      stdio: ["ignore", "pipe", "inherit"]
    });
    await new Promise((resolve) => server.stdout.once("data", resolve));
  });

  after(async () => {
    server.kill();
    await rm(folder, { recursive: true, force: true });
  });

  /** A string body is sent as it is, to test malformed input. */
  async function call(path, { token, method = "GET", body } = {}) {
    const response = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
      body: typeof body === "string" ? body : body && JSON.stringify(body)
    });
    return { status: response.status, data: await response.json() };
  }

  const post = (path, token, body) => call(path, { token, method: "POST", body });
  const put = (path, token, body) => call(path, { token, method: "PUT", body });
  const login = async (email) => (await post("/auth/login", undefined, { email, password: "123456" })).data.token;
  const technicianLogin = async () =>
    (await post("/technician/login", undefined, { code: "TECH-088", password: "123456" })).data.token;
  const register = async (name) => {
    const email = `${crypto.randomUUID()}@example.com`;
    return (await post("/auth/register", undefined, { name, email, password: "123456" })).data.token;
  };

  return { call, post, put, login, technicianLogin, register };
}

export const bookingBody = (scheduledAt, extra = {}) => ({
  service: "Vệ sinh máy lạnh",
  domain: "Cleaning",
  time: "lịch thử",
  scheduledAt,
  technician: "Phạm Quốc Việt",
  amount: 200000,
  address: "12 Nguyễn Văn Linh",
  ...extra
});
