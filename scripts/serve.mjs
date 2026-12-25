// Shows dist/ on this computer: http://localhost:4000
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".csv": "text/csv", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const port = Number(process.env.PORT ?? 4000);
createServer(async (request, response) => {
  const path = normalize(decodeURIComponent(new URL(request.url, "http://x").pathname));
  const file = join("dist", path.endsWith("/") ? `${path}index.html` : path);
  const type = types[extname(file)] ?? "text/plain";
  try {
    const body = await readFile(file);
    response.writeHead(200, { "content-type": `${type}${/^(font|image\/png)/.test(type) ? "" : "; charset=utf-8"}` }).end(body);
  } catch {
    response.writeHead(404).end("Not found");
  }
}).listen(port, () => console.log(`http://localhost:${port}`));
