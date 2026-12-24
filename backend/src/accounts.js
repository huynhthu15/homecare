// Who is asking: sign-in tokens, password hashes and what may be shown of an account.
const toHex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

export async function hashPassword(password, salt = toHex(crypto.getRandomValues(new Uint8Array(16)))) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${password}`));
  return `${salt}:${toHex(new Uint8Array(hash))}`;
}

export async function verifyPassword(password, passwordHash) {
  const [salt] = passwordHash.split(":");
  return (await hashPassword(password, salt)) === passwordHash;
}

const encodeToken = (value) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value))))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

function decodeToken(token) {
  const binary = atob(token.replace(/-/g, "+").replace(/_/g, "/"));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, (letter) => letter.charCodeAt(0))));
}

export const createToken = (user) => encodeToken({ userId: user.id, email: user.email, issuedAt: Date.now() });
export const createTechnicianToken = ({ id, code }) => encodeToken({ technicianId: id, code, issuedAt: Date.now() });

function readToken(authorization = "") {
  const [scheme, token] = authorization.split(" ");
  if (scheme !== "Bearer" || !token) return null;
  try {
    return decodeToken(token);
  } catch {
    return null;
  }
}

/** Finds the customer, administrator or technician behind a request. */
export function identify(db, authorization) {
  const payload = readToken(authorization);
  if (!payload) return {};
  if (payload.userId) {
    const user = db.users.find((item) => item.id === payload.userId && item.email === payload.email);
    return user ? { user, role: user.role || "customer" } : {};
  }
  const technician = db.technicians.find((item) => item.id === payload.technicianId && item.code === payload.code);
  return technician ? { technician, role: "technician" } : {};
}

export const publicUser = ({ id, name, email, role = "customer" }) => ({ id, name, email, role });

/** What anyone may see of a technician. */
export const technicianCard = (item) => ({
  id: item.id, name: item.name, role: item.role, specialty: item.specialty, domains: item.domains || [], area: item.area,
  experience: item.experience, certificates: item.certificates || [], rating: item.rating, ratingCount: item.ratingCount || 0,
  distance: item.distance, jobs: item.completedJobs || 0
});

export const technicianAccount = (item) => ({
  ...technicianCard(item), code: item.code, phone: item.phone, email: item.email, daysOff: item.daysOff || [], active: item.active !== false
});
