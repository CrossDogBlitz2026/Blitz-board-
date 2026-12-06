import { createReadStream } from "node:fs";
import { realpath, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = await realpath(fileURLToPath(new URL("../dist/", import.meta.url)));
const host = "127.0.0.1";
const port = Number(process.env.BLITZ_BOARD_PORT ?? 4173);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error("BLITZ_BOARD_PORT must be an integer from 0 to 65535.");

const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".gz": "application/gzip",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml"
};

const server = createServer(async (request, response) => {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  let path;
  try {
    path = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  } catch {
    response.writeHead(400).end("Invalid URL");
    return;
  }
  try {
    const requested = resolve(root, "." + (path === "/" ? "/index.html" : path));
    const filename = await realpath(requested);
    if (!filename.startsWith(root + sep)) throw new Error("Outside static directory");
    const file = await stat(filename);
    if (!file.isFile()) throw new Error("Not a file");
    const contentType = mime[extname(filename)];
    if (!contentType) throw new Error("Unsupported asset");
    response.writeHead(200, { "Content-Type": contentType, "Content-Length": file.size });
    if (request.method === "HEAD") response.end();
    else createReadStream(filename).on("error", () => response.destroy()).pipe(response);
  } catch {
    response.writeHead(404).end("Not found");
  }
});

server.listen(port, host, () => process.stdout.write("Blitz Board http://" + host + ":" + server.address().port + "/\n"));
