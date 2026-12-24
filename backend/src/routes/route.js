const route = (method) => (path, role, handle) => ({ method, path, role, handle });

export const get = route("GET");
export const post = route("POST");
export const put = route("PUT");
export const remove = route("DELETE");

export const reply = (status, payload) => ({ isReply: true, status, payload });
export const created = (payload) => reply(201, payload);

/** Text from a request body, trimmed; `fallback` replaces a missing value, not an empty one. */
export const text = (value, fallback = "") => String(value ?? fallback).trim();
