import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { createApp } from "../server.js";

// Every test uses a separate file, even when it restarts the server.
async function setup(t) {
  const dir = await mkdtemp(join(tmpdir(), "job-board-"));
  const file = join(dir, "saved.json");
  let server;
  let url;

  async function start() {
    if (server) await stop();
    server = createApp(file);
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    url = `http://127.0.0.1:${server.address().port}/api/saved`;
  }

  function stop() {
    return new Promise((resolve) => server.close(resolve));
  }

  t.after(async () => {
    await stop();
    await rm(dir, { recursive: true, force: true });
  });
  await start();

  return {
    get: async () => (await fetch(url)).json(),
    save: (jobId) => fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId }),
    }),
    remove: (id) => fetch(`${url}/${id}`, { method: "DELETE" }),
    restart: start,
    url,
  };
}

test("the list starts empty and returns full job details after saving", async (t) => {
  const api = await setup(t);
  assert.deepEqual(await api.get(), []);
  const response = await api.save("j2");
  assert.equal(response.status, 201);
  const jobs = await api.get();
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].title, "Frontend Developer Intern");
  assert.equal(jobs[0].company, "Kite Learning");
  assert.deepEqual(await response.json(), jobs);
});

test("saving the same job twice keeps one copy", async (t) => {
  const api = await setup(t);
  await api.save("j1");
  const duplicate = await api.save("j1");
  assert.equal(duplicate.status, 200);
  assert.deepEqual((await api.get()).map((job) => job.id), ["j1"]);
});

test("two saves sent together keep both jobs", async (t) => {
  const api = await setup(t);
  await Promise.all([api.save("j1"), api.save("j2")]);
  const ids = (await api.get()).map((job) => job.id);
  assert.deepEqual(ids.sort(), ["j1", "j2"]);
});

test("removing a job leaves the other saved jobs in place", async (t) => {
  const api = await setup(t);
  await api.save("j1");
  await api.save("j3");
  const response = await api.remove("j1");
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).map((job) => job.id), ["j3"]);
  assert.deepEqual((await api.get()).map((job) => job.id), ["j3"]);
  assert.equal((await api.remove("j1")).status, 404);
});

test("unknown job IDs return a clear error and leave the list unchanged", async (t) => {
  const api = await setup(t);
  await api.save("j5");
  for (const response of [await api.save("unknown"), await api.remove("unknown")]) {
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { error: "Job not found" });
  }
  assert.deepEqual((await api.get()).map((job) => job.id), ["j5"]);
});

test("invalid JSON and missing or invalid job IDs return 400", async (t) => {
  const api = await setup(t);
  const invalid = await fetch(api.url, { method: "POST", body: "{" });
  assert.equal(invalid.status, 400);
  for (const id of [undefined, null, " ", 123]) {
    assert.equal((await api.save(id)).status, 400);
  }
  assert.deepEqual(await api.get(), []);
});

test("saves and removals survive a server restart", async (t) => {
  const api = await setup(t);
  await api.save("j4");
  await api.restart();
  assert.equal((await api.get())[0].id, "j4");
  await api.remove("j4");
  await api.restart();
  assert.deepEqual(await api.get(), []);
});
