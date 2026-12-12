"use strict";

const assert = require("node:assert/strict");
const { Writable } = require("node:stream");
const { test } = require("node:test");
const { createServer } = require("./helpers/server");
const { createFakeDrive } = require("./helpers/fake-drive");

const folder = "application/vnd.google-apps.folder";
const imageLink = "https://lh3.googleusercontent.com/thumbnail=s220";

function streamed(body, type = "image/jpeg", status = 200) {
  const response = new Response(body, { status, headers: { "Content-Type": type } });
  response.arrayBuffer = () => { throw new Error("Asset responses must be streamed."); };
  return response;
}

function fixture() {
  const drive = createFakeDrive();
  drive.addFile("flat", "photo.jpg", "assets", {}, "image/jpeg");
  drive.addFile("record-folder", "a", "assets", {}, folder);
  drive.addFile("image", "picture.jpg", "record-folder", {}, "image/jpeg", { thumbnailLink: imageLink });
  const { server, routes } = createServer();
  const direct = drive.fetchFor("assets");
  const thumbnailRequests = [];
  const media = [];
  server.fetch = async (url, options) => {
    const parsed = new URL(url);
    if (parsed.hostname !== "www.googleapis.com") {
      thumbnailRequests.push({ url, options });
      return drive.hooks.preview?.() || streamed("thumbnail");
    }
    if (parsed.searchParams.get("alt") === "media") {
      media.push(parsed.pathname.split("/").at(-1));
      return drive.hooks.original?.() || streamed("original");
    }
    return direct(url, options);
  };
  async function download(id, thumbnail = false) {
    const handler = routes.get(thumbnail ? "GET /assets/:id/thumbnail" : "GET /assets/:id");
    const chunks = [];
    const headers = {};
    const res = new Writable({ write(chunk, encoding, callback) { chunks.push(chunk); callback(); } });
    res.setHeader = (key, value) => { headers[key] = value; };
    res.vary = key => { headers.Vary = key; };
    await handler({ params: { id } }, res, error => { throw error; });
    return { body: Buffer.concat(chunks).toString("utf8"), headers };
  }
  return { drive, thumbnailRequests, media, download };
}

test("download streams supported asset locations, preserves types and varies private caching by user", async () => {
  const { drive, media, download, thumbnailRequests } = fixture();
  const [flat, nested] = await Promise.all([download("flat"), download("image")]);
  for (const result of [flat, nested]) {
    assert.equal(result.body, "original");
    assert.equal(result.headers["Content-Type"], "image/jpeg");
    assert.equal(result.headers["X-Content-Type-Options"], "nosniff");
    assert.match(result.headers["Cache-Control"], /private/);
    assert.equal(result.headers.Vary, "Authorization");
  }
  assert.equal(drive.requests.filter(req => req.path === "/drive/v3/files").length, 1);
  assert.deepEqual(media.sort(), ["flat", "image"]);
  assert.equal(thumbnailRequests.length, 0);
  drive.hooks.original = () => streamed("slide", "application/pdf");
  const other = await download("flat");
  assert.equal(other.headers["Content-Disposition"], "attachment");
  assert.equal(other.headers["Content-Type"], "application/pdf");
});

test("thumbnail link is used only for verified assets, without downloading the full image", async () => {
  const { media, download, thumbnailRequests } = fixture();
  const result = await download("image", true);
  assert.equal(result.body, "thumbnail");
  assert.equal(thumbnailRequests.length, 1);
  assert.equal(thumbnailRequests[0].options.redirect, "error");
  assert.equal(thumbnailRequests[0].url, imageLink);
  assert.equal(media.length, 0);
});

test("missing, unsafe, expired and non-image thumbnails fall back to the original", async () => {
  const { drive, download, thumbnailRequests } = fixture();
  assert.equal((await download("flat", true)).body, "original");
  for (const link of ["http://lh3.googleusercontent.com/x", "https://lh3.googleusercontent.com.example.invalid/x",
    "https://lh3.googleusercontent.com:8888/x", "https://untrusted@lh3.googleusercontent.com/x", "not a URL"]) {
    drive.files.get("image").metadata.thumbnailLink = link;
    assert.equal((await download("image", true)).body, "original");
  }
  assert.equal(thumbnailRequests.length, 0);
  drive.files.get("image").metadata.thumbnailLink = imageLink;
  for (const preview of [() => streamed("expired", "image/jpeg", 403), () => streamed("html", "text/html"),
    () => { throw new Error("Unavailable preview"); }]) {
    drive.hooks.preview = preview;
    assert.equal((await download("image", true)).body, "original");
  }
  assert.equal(thumbnailRequests.length, 3);
});

test("files outside the active assets tree, shortcuts and deleted folders are rejected before serving bytes", async () => {
  const { drive, media, download, thumbnailRequests } = fixture();
  drive.addFile("unrelated", "photo.jpg", "records", {}, "image/jpeg", { thumbnailLink: imageLink });
  drive.addFile("shortcut", "link", "assets", {}, "application/vnd.google-apps.shortcut");
  drive.addFile("deleted", "old.jpg", "assets", {}, "image/jpeg", { trashed: true });
  drive.files.get("record-folder").metadata.trashed = true;
  for (const id of ["image", "deleted", "config", "registry", "shortcut", "record-folder", "unrelated", "invalid/id"]) {
    for (const thumbnail of [false, true]) {
      await assert.rejects(download(id, thumbnail), error => error.status === 404);
    }
  }
  drive.files.get("assets").metadata.parents = [{ id: "different-workspace" }];
  await assert.rejects(download("flat"), error => error.status === 404);
  assert.equal(thumbnailRequests.length, 0);
  assert.equal(media.length, 0);
  assert.ok(drive.requests.every(req => req.method === "GET"));
});
