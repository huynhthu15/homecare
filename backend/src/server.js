import http from "node:http";
import { connectStore, handleRequest } from "./api.js";
import * as store from "./store.js";

const port = Number(process.env.PORT || 4000);
const allowedOrigin = process.env.CORS_ORIGIN || "*";

connectStore(store);

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Content-Type": "application/json; charset=utf-8"
  });
  response.end(JSON.stringify(payload));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    // Without this, a letter split across two chunks is corrupted.
    request.setEncoding("utf8");

    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 5_000_000) {
        request.destroy();
        reject(new Error("Payload quá lớn"));
      }
    });

    request.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        const value = JSON.parse(body);
        if (value === null || typeof value !== "object" || Array.isArray(value)) throw new Error();
        resolve(value);
      } catch {
        reject(new Error("JSON không hợp lệ"));
      }
    });
  });
}

const server = http.createServer(async (request, response) => {
  if (request.method === "OPTIONS") {
    sendJson(response, 204, {});
    return;
  }

  try {
    // The body is read before a request is queued, so a slow upload never blocks other requests.
    const body = await readBody(request);
    const { method, url, headers } = request;
    const result = await handleRequest({ method, url, headers, body });
    sendJson(response, result.status, result.payload);
  } catch (error) {
    sendJson(response, 400, { message: error.message });
  }
});

server.listen(port, () => {
  console.log(`Homecare backend is running at http://localhost:${port}`);
});
