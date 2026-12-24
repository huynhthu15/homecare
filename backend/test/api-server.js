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
  const remove = (path, token) => call(path, { token, method: "DELETE" });
  const put = (path, token, body) => call(path, { token, method: "PUT", body });
  const login = async (email) => (await post("/auth/login", undefined, { email, password: "123456" })).data.token;
  const technicianLogin = async (code = "TECH-088") =>
    (await post("/technician/login", undefined, { code, password: "123456" })).data.token;
  const register = async (name) => {
    const email = `${crypto.randomUUID()}@example.com`;
    return (await post("/auth/register", undefined, { name, email, password: "123456" })).data.token;
  };

  const pay = (token, booking, gateway = "VNPay", amount = booking.amount) =>
    post("/payments", token, { bookingId: booking.id, gateway, amount });
  const tracking = async (token, booking) => (await call(`/bookings/${booking.id}/tracking`, { token })).data;
  const jobOf = async (technician, booking) =>
    (await call("/technician/jobs", { token: technician })).data.findLast((job) => job.bookingId === booking.id);
  const move = (technician, job, status) => put(`/technician/jobs/${job.id}/status`, technician, { status });
  const report = (technician, job) => post(`/technician/jobs/${job.id}/report`, technician, { beforePhoto: "a", afterPhoto: "b", note: "" });
  const finish = async (technician, booking) => {
    const job = await jobOf(technician, booking);
    for (const status of ["Đã nhận", "Đang di chuyển", "Đang thực hiện"]) await move(technician, job, status);
    return report(technician, job);
  };

  return { call, post, put, remove, login, technicianLogin, register, pay, tracking, jobOf, move, report, finish };
}

/** A Vietnamese clock time some days from today; the sample data keeps technicians free from day 20 on. */
export const dayAt = (days, clock = "09:00") => {
  const day = new Date(Date.now() + 7 * 3_600_000 + days * 86_400_000).toISOString().slice(0, 10);
  return new Date(`${day}T${clock}:00+07:00`).toISOString();
};

export const bookingBody = (scheduledAt, extra = {}) => ({
  service: "Vệ sinh máy lạnh",
  serviceId: "cleaning-aircon",
  domain: "Cleaning",
  time: "lịch thử",
  scheduledAt,
  technician: "Phạm Quốc Việt",
  amount: 200000,
  address: "12 Nguyễn Văn Linh",
  ...extra
});
