// A small job board: a JSON API and one page. Run with `npm start`.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { findJob, loadJobs, searchJobs } from "./lib/jobs.js";
import { readSavedIds, writeSavedIds } from "./lib/saved.js";

const PORT = Number(process.env.PORT ?? 3000);
const savedPath = fileURLToPath(new URL("./saved.json", import.meta.url));

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

async function handleSaved(req, res, file, jobId) {
  if (req.method === "POST") {
    let body = "";
    req.setEncoding("utf8");
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 4096) return sendJson(res, 413, { error: "Request too large" });
    }
    try {
      jobId = JSON.parse(body)?.jobId;
    } catch {
      return sendJson(res, 400, { error: "Invalid JSON" });
    }
    if (typeof jobId !== "string" || !jobId.trim()) {
      return sendJson(res, 400, { error: "Provide a jobId string" });
    }
  }

  const jobs = await loadJobs();
  if (req.method !== "GET" && !findJob(jobs, jobId)) {
    return sendJson(res, 404, { error: "Job not found" });
  }

  // Keep the small read and write together so two saves can't overwrite each other.
  const ids = readSavedIds(file);
  let status = 200;
  if (req.method === "POST" && !ids.includes(jobId)) {
    ids.push(jobId);
    writeSavedIds(file, ids);
    status = 201;
  }
  if (req.method === "DELETE") {
    const index = ids.indexOf(jobId);
    if (index === -1) return sendJson(res, 404, { error: "Job is not saved" });
    ids.splice(index, 1);
    writeSavedIds(file, ids);
  }

  const saved = ids.map((id) => findJob(jobs, id)).filter(Boolean);
  return sendJson(res, status, saved);
}

export function createApp(savedFile = savedPath) {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (req.method === "GET" && url.pathname === "/api/jobs") {
        const jobs = await loadJobs();
        return sendJson(res, 200, searchJobs(jobs, url.searchParams.get("q")));
      }
      if (url.pathname === "/api/saved" && (req.method === "GET" || req.method === "POST")) {
        return await handleSaved(req, res, savedFile);
      }
      if (req.method === "DELETE" && url.pathname.startsWith("/api/saved/")) {
        const jobId = url.pathname.slice("/api/saved/".length);
        return await handleSaved(req, res, savedFile, jobId);
      }
      if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/app.js")) {
        const file = url.pathname === "/" ? "index.html" : "app.js";
        const type = file.endsWith(".html") ? "text/html" : "text/javascript";
        const body = await readFile(new URL(`./public/${file}`, import.meta.url));
        res.writeHead(200, { "content-type": `${type}; charset=utf-8` });
        return res.end(body);
      }
      sendJson(res, 404, { error: "Not found" });
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { error: "Something went wrong" });
    }
  });
}

// Started directly (npm start), not imported by a test.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApp().listen(PORT, () => console.log(`Job board on http://localhost:${PORT}`));
}
