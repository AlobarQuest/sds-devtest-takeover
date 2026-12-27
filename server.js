const http = require("node:http");
const ms = require("ms");
const { Client } = require("pg");

const COMMIT = /^[0-9a-f]{40}$/;
const commit = process.env.SOURCE_COMMIT || "";
const started = Date.now();
const ROWS =
  "SELECT count(*)::int AS rows, md5(string_agg(id || body, ',' ORDER BY id)) AS digest FROM notes";

// A new connection each time: one kept open could hide a database the app can no longer reach.
async function ask(sql) {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 2000,
    query_timeout: 2000,
  });
  client.on("error", () => {});
  try {
    await client.connect();
    return (await client.query(sql)).rows[0];
  } finally {
    client.end().catch(() => {});
  }
}

const pages = {
  "/running-commit": async () => {
    if (!COMMIT.test(commit)) throw new Error("the build gave no commit");
    return ["application/json", JSON.stringify({ revision: commit })];
  },
  "/health": async () => {
    await ask("SELECT 1");
    return ["text/plain", `up ${ms(Date.now() - started)}\n`];
  },
  "/rows": async () => ["application/json", JSON.stringify(await ask(ROWS))],
};

http
  .createServer(async (request, response) => {
    const page = request.method === "GET" && Object.hasOwn(pages, request.url) && pages[request.url];
    if (!page) {
      response.writeHead(404);
      return response.end();
    }
    try {
      const [type, body] = await page();
      response.writeHead(200, { "Content-Type": type });
      response.end(body);
    } catch {
      response.writeHead(503);
      response.end();
    }
  })
  .listen(3000);
