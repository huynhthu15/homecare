import { createTechnicianToken, createToken, hashPassword, publicUser, technicianAccount, verifyPassword } from "../accounts.js";
import { createId } from "../booking-jobs.js";
import { refuse } from "../refusal.js";
import { created, get, post, put, text } from "./route.js";

const MIN_PASSWORD = 6;

export const authRoutes = [
  get("/auth/me", ["customer", "admin"], ({ user }) => ({ user: publicUser(user) })),

  post("/auth/register", undefined, async ({ db, body }) => {
    const name = text(body.name);
    const email = text(body.email).toLowerCase();
    const password = String(body.password || "");
    if (!name || !/^\S+@\S+$/.test(email) || password.length < MIN_PASSWORD) refuse(400, "Tên, email và mật khẩu từ 6 ký tự là bắt buộc");
    if (db.users.some((item) => item.email === email)) refuse(409, "Email đã được đăng ký");

    const now = new Date().toISOString();
    const user = { id: createId("USR"), name, email, role: "customer", passwordHash: await hashPassword(password), createdAt: now };
    db.users.push(user);
    db.profiles.push({ id: user.id, name, phone: "", email, address: "", updatedAt: now });
    return created({ token: createToken(user), user: publicUser(user) });
  }),

  post("/auth/login", undefined, async ({ db, body }) => {
    const email = text(body.email).toLowerCase();
    const user = db.users.find((item) => item.email === email);
    if (!user || !(await verifyPassword(String(body.password || ""), user.passwordHash))) refuse(401, "Email hoặc mật khẩu không đúng");
    return { token: createToken(user), user: publicUser(user) };
  }),

  put("/auth/password", ["customer", "admin", "technician"], async ({ user, technician, body }) => {
    const [current, next] = [String(body.current || ""), String(body.next || "")];
    const correct = user ? await verifyPassword(current, user.passwordHash) : technician.password === current;
    if (!correct) refuse(400, "Mật khẩu hiện tại không đúng");
    if (next.length < MIN_PASSWORD) refuse(400, `Mật khẩu mới cần ít nhất ${MIN_PASSWORD} ký tự`);
    if (next === current) refuse(400, "Mật khẩu mới phải khác mật khẩu hiện tại");
    if (user) user.passwordHash = await hashPassword(next);
    else technician.password = next;
    return { ok: true };
  }),

  post("/technician/login", undefined, ({ db, body }) => {
    const code = text(body.code).toUpperCase();
    const technician = db.technicians.find((item) => item.code === code);
    if (!technician || technician.password !== String(body.password || "")) refuse(401, "Mã kỹ thuật viên hoặc mật khẩu không đúng");
    return { token: createTechnicianToken(technician), technician: technicianAccount(technician) };
  })
];
