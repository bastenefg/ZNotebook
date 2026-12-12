"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { createServer } = require("./helpers/server");
const { createFakeDrive, clone, rendezvous, response } = require("./helpers/fake-drive");

function client(drive, name = "client") {
  const { routes, server } = createServer({ env: { RECORD_ID_REGISTRY_FILE_ID: "registry" } });
  server.fetch = drive.fetchFor(name);
  return (route, body) => new Promise((resolve, reject) => {
    const res = {
      statusCode: 200,
      status(code) { this.statusCode = code; return this; },
      json(value) {
        if (this.statusCode >= 400) reject(Object.assign(new Error(value.error), { status: this.statusCode }));
        else resolve(clone(value));
      },
    };
    routes.get(route)({ body }, res, reject);
  });
}

const conflict = (error) => error.status === 409;
const taxonomy = (name) => ({ sections: [{ id: "experiments", name }] });
const manifest = (recordMeta) => ({ recordMeta });
const record = (id) => ({ id, title: id });
const synthetic = (...ids) => createFakeDrive({ records: ids.map(id => ({ fileId: `file-${id}`, record: record(id) })) });

test("health and workspace advertise protected settings, incremental reads and thumbnails", async () => {
  const drive = synthetic("a");
  const request = client(drive);
  const health = await request("GET /health");
  assert.equal(drive.requests.length, 0);
  assert.equal(health.recordCreationConfigured, true);
  assert.equal(health.recordRevisionFormat, 3);
  const workspace = await request("GET /workspace");
  for (const info of [health, workspace]) {
    assert.equal(info.recordWriteProtocol, 2);
    assert.equal(info.configWriteProtocol, 1);
    assert.equal(info.syncProtocol, 1);
    assert.equal(info.assetThumbnails, true);
  }
  assert.equal(workspace.recordMeta.a.version, "1");
  assert.ok(workspace.configRevision.startsWith("d3."));
  assert.equal(workspace.incremental, undefined);
});

test("simultaneous settings changes on independent servers commit exactly one revision", async () => {
  const drive = synthetic("a");
  const before = drive.snapshot().filter(file => file.id !== "config");
  const a = client(drive, "A");
  const b = client(drive, "B");
  const { configRevision } = await a("GET /workspace");
  const changes = [taxonomy("First"), taxonomy("Second")];
  drive.hooks.beforeCommit = rendezvous(2, event => event.fileId === "config");
  const results = await Promise.allSettled([a, b].map((send, index) =>
    send("PUT /config", { baseRevision: configRevision, taxonomy: changes[index] })));
  const winner = results.findIndex(result => result.status === "fulfilled");
  assert.ok(winner >= 0);
  assert.equal(results[1 - winner].reason.status, 409);
  assert.equal(drive.commits.length, 1);
  assert.equal(drive.sessions.size, 2);
  assert.equal(results[winner].value.ok, true);
  assert.ok(results[winner].value.modifiedTime);
  const after = await b("GET /workspace");
  assert.equal(after.configRevision, results[winner].value.revision);
  assert.notEqual(after.configRevision, configRevision);
  assert.deepEqual(after.taxonomy, changes[winner]);
  assert.deepEqual(drive.snapshot().filter(file => file.id !== "config"), before);
  assert.ok(drive.requests.filter(req => req.method === "PUT").every(req => req.headers["if-match"] === '"config-1"'));
  assert.ok(!drive.requests.some(req => req.method === "PATCH"));
});

test("config body and token are pinned together, including when an edit lands during the read", async () => {
  const drive = synthetic();
  const request = client(drive);
  const original = clone(drive.files.get("config").data);
  drive.hooks.afterMetadataRead = ({ fileId }) => {
    if (fileId !== "config") return;
    delete drive.hooks.afterMetadataRead;
    drive.externalUpdate("config", { taxonomy: taxonomy("External") });
  };
  const old = await request("GET /workspace");
  assert.deepEqual(old.taxonomy, original.taxonomy);
  const current = await request("POST /workspace/changes", manifest({}));
  assert.notEqual(current.configRevision, old.configRevision);
  assert.deepEqual(current.taxonomy, taxonomy("External"));
  await assert.rejects(request("PUT /config", { baseRevision: old.configRevision, taxonomy: taxonomy("Stale") }), conflict);
  assert.equal(drive.commits.length, 0);
  assert.deepEqual(drive.files.get("config").data.taxonomy, taxonomy("External"));
});

test("config never accepts unversioned, forced, malformed or wrong-file writes and never recreates missing settings", async () => {
  const drive = synthetic("a");
  const request = client(drive);
  const settings = taxonomy("Ignored");
  for (const payload of [{}, { baseRevision: "" }, { baseRevision: "d2.old" }, { baseRevision: "d3.fake", force: true }]) {
    await assert.rejects(request("PUT /config", { ...payload, taxonomy: settings }), conflict);
  }
  await assert.rejects(request("PUT /config", { baseRevision: "d3.fake", taxonomy: [] }), error => error.status === 400);
  assert.equal(drive.requests.length, 0);
  const { configRevision, recordMeta } = await request("GET /workspace");
  await assert.rejects(request("PUT /config", { baseRevision: recordMeta.a.revision, taxonomy: settings }), conflict);
  drive.files.delete("config");
  await assert.rejects(request("PUT /config", { baseRevision: configRevision, taxonomy: settings }), conflict);
  assert.ok(drive.requests.every(req => req.method === "GET"));
});

test("incremental reads skip cold-cache unchanged files and include edits, new records, soft deletes and removals", async () => {
  const drive = synthetic("a", "b", "c", "d");
  const original = await client(drive)("GET /workspace");
  const beforeChanges = drive.requests.length;
  drive.externalUpdate("file-b", { id: "b", title: "Edited" });
  drive.externalUpdate("file-c", { id: "c", deletedAt: "2026-12-12" });
  drive.files.delete("file-d");
  drive.addFile("file-e", "e.json", "records", record("e"));
  const delta = await client(drive, "cold")("POST /workspace/changes", manifest(original.recordMeta));
  assert.equal(delta.incremental, true);
  assert.deepEqual(delta.records, [{ id: "b", title: "Edited" }, { id: "c", deletedAt: "2026-12-12" }, record("e")]);
  assert.deepEqual(Object.keys(delta.recordMeta), ["b", "c", "e"]);
  assert.deepEqual(delta.removedRecordIds, ["d"]);
  assert.equal(delta.configRevision, original.configRevision);
  const requests = drive.requests.slice(beforeChanges);
  assert.ok(!requests.some(req => req.path.endsWith("/file-a")));
  assert.ok(requests.every(req => req.method === "GET"));
  const full = await client(drive)("GET /workspace");
  assert.deepEqual(full.records, [record("a"), ...delta.records]);
  const unchanged = await client(drive, "another-cold")("POST /workspace/changes", manifest(full.recordMeta));
  assert.deepEqual(unchanged.records, []);
  assert.deepEqual(unchanged.recordMeta, {});
  assert.deepEqual(unchanged.removedRecordIds, []);
});

test("missing, incomplete or inconsistent manifest entries always return fresh records", async () => {
  const drive = synthetic("a", "b", "c", "d", "e", "f", "__proto__");
  const request = client(drive);
  const { recordMeta } = await request("GET /workspace");
  delete recordMeta.a;
  recordMeta.b = null;
  delete recordMeta.c.version;
  recordMeta.d.revision = recordMeta.e.revision;
  recordMeta.e.revision = "d3.invalid";
  drive.files.get("file-f").metadata.headRevisionId = "newer-head";
  drive.files.get("file-f").history.set("newer-head", { id: "f", title: "New head" });
  recordMeta.missing = null;
  const changes = await request("POST /workspace/changes", manifest(recordMeta));
  assert.deepEqual(changes.records.map(item => item.id), ["a", "b", "c", "d", "e", "f"]);
  assert.equal(changes.records.at(-1).title, "New head");
  assert.deepEqual(changes.removedRecordIds, ["missing"]);
  await assert.rejects(request("POST /workspace/changes", manifest([])), error => error.status === 400);
});

test("a cold sync never initializes missing folders or config, or treats them as mass removals", async () => {
  for (const missing of ["config", "records"]) {
    const drive = synthetic("a");
    const original = await client(drive)("GET /workspace");
    drive.files.delete(missing);
    await assert.rejects(client(drive, "cold")("POST /workspace/changes", manifest(original.recordMeta)), conflict);
    assert.ok(drive.requests.every(req => req.method === "GET"));
    assert.ok(!drive.files.has(missing));
  }
});

test("incremental reads detect duplicate IDs, conflicting filenames and incomplete listings", async () => {
  const drive = synthetic("a");
  const request = client(drive);
  const { recordMeta } = await request("GET /workspace");
  const changes = () => request("POST /workspace/changes", manifest(recordMeta));
  drive.addFile("duplicate", "other.json", "records", record("a"));
  await assert.rejects(changes(), conflict);
  drive.files.get("duplicate").metadata.title = "a.json";
  await assert.rejects(changes(), conflict);
  drive.files.delete("duplicate");
  for (const bad of [{ incompleteSearch: true, files: [] }, { files: [], nextPageToken: "repeat" }, {}]) {
    drive.hooks.beforeRequest = ({ path }) => path === "/drive/v3/files" ? response(200, bad) : undefined;
    await assert.rejects(changes(), /incomplete listing/);
  }
});

test("full scans over the cache limit keep all 1,000 existing hits, incremental sync skips every unchanged body", async () => {
  const drive = synthetic(...Array.from({ length: 1200 }, (_, index) => String(index)));
  const request = client(drive);
  const downloads = () => drive.requests.filter(req => req.path.includes("/file-") && req.url.includes("alt=media")).length;
  const first = await request("GET /workspace");
  assert.equal(downloads(), 1200);
  const second = await request("GET /workspace");
  assert.equal(downloads(), 1400);
  assert.deepEqual(second, first);
  const delta = await request("POST /workspace/changes", manifest(second.recordMeta));
  assert.equal(downloads(), 1400);
  assert.deepEqual(delta.records, []);
  assert.deepEqual(delta.removedRecordIds, []);
});
