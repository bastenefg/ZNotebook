"use strict";
// Only synthetic records and intercepted requests. No Drive credentials.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, "..");
const origin = "http://127.0.0.1:47051";
const backend = "https://media-fixture.invalid";
const timestamp = "2026-11-04T12:00:00Z";
const pixel = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jrZkAAAAASUVORK5CYII=", "base64");
const pdf = Buffer.from("%PDF-1.4\nsynthetic slide bytes\n%%EOF");
const token = `fake.${Buffer.from(JSON.stringify({exp: Math.floor(Date.now()/1000)+3600})).toString("base64url")}.synthetic`;
const file = { name: "synthetic.png", mimeType: "image/png", buffer: pixel };
function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}
async function fixture(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: "block" });
  const records = ["a","b"].map(id => ({id, title: id.toUpperCase(), content:`<p>${id}bcd</p>`, sectionId:"experiments",
    recordType:"notebook", createdAt:timestamp, updatedAt:timestamp, startDate:"2026-01-02", summary:"", labels:[], customFields:{} }));
  records.push({id:"external",recordType:"notebook",title:"External",sectionId:"experiments",
    content:'<img alt="Reference" src="https://external.invalid/path/figure.png?version=1&amp;variant=2">',createdAt:timestamp,updatedAt:timestamp});
  for (let i=0;i<30;i++) {
    const id = `s${String(i).padStart(2,"0")}`;
    records.push({id, title:id, recordType:"surgery", surgeryDate:"2026-10-01", terminationDate:i===0?"2026-10-04":"", createdAt:timestamp, updatedAt:timestamp,
      surgeryPhotos:[{ id:`p${i}`, name:"pixel.png", driveFileId:`img-${Math.floor(i/2)}`, mimeType:"image/png" }],
      histologySlides:i===0 ? [{id:"slide-1",name:"slide.pdf",driveFileId:"pdf",size:pdf.length,mimeType:"application/pdf"}]:[] });
  }
  const data = new Map(records.map(row => [row.id,row]));
  const revisions = new Map(records.map(row => [row.id,"v1"]));
  const state = { records:data, captions:[], errors:[], unexpected:[], requests:[], puts:[], uploads:[], downloads:[],
    thumbnails:[], pending:0, maxPending:0 };
  await context.addInitScript(({token,origin}) => {
    if (location.origin === origin && !localStorage.getItem("labbook-import-local-only")) {
      localStorage.setItem("definitely-not-notion-backend-credential-v1", token);
    }
    window.google = { accounts:{ id:{ initialize(){}, renderButton(){} } } };
  }, {token,origin});
  await context.route("**/*", async route => {
    const request = route.request(), url = new URL(request.url()), method = request.method();
    if (url.origin===origin) {
      const name = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
      if (name==="config.js") return route.fulfill({contentType:"application/javascript",
        body:`window.DEFINITELY_NOT_NOTION_CONFIG=${JSON.stringify({googleClientId:"fake",backendUrl:backend})}` });
      if (name==="favicon.ico") return route.fulfill({status:204});
      if (name === "index.html" || /^[a-z-]+\.(css|js)$/.test(name)) return route.fulfill({
        contentType: name.endsWith(".js") ? "application/javascript" : name.endsWith(".css") ? "text/css" : "text/html",
        body:fs.readFileSync(path.join(root,name),"utf8").replace(/<link rel="preconnect"[^>]*>/g,"") });
    }
    if (url.origin===backend) {
      state.requests.push(`${method} ${url.pathname}`);
      if (url.pathname==="/health") return route.fulfill({json:{ok:true}});
      assert.equal(request.headers().authorization, `Bearer ${token}`);
      if (url.pathname==="/workspace") return route.fulfill({json:{
        assetThumbnails:true, recordWriteProtocol:2, records:[...data.values()],
        taxonomy:{sections:[{id:"experiments",name:"Test section",columns:[]}]},
        recordMeta:Object.fromEntries([...revisions].map(([id,revision])=>[id,{modifiedTime:revision,revision}]))
      }});
      if (/^\/records\/[^/]+\/assets$/.test(url.pathname)&&method==="POST") {
        const id = `upload-${state.uploads.length}`;
        state.uploads.push({id,recordId:url.pathname.split("/")[2],bytes:request.postDataBuffer()});
        if(state.uploadGate) await state.uploadGate.promise;
        return route.fulfill({json:{id,mimeType:"image/png"}});
      }
      if (method==="PUT" && url.pathname.startsWith("/records/")) {
        const payload = request.postDataJSON();
        const {record} = payload;
        assert.equal(payload.baseRevision, revisions.get(record.id));
        const revision = `r${state.puts.push(record)}`;
        data.set(record.id,record);
        revisions.set(record.id,revision);
        return route.fulfill({json:{modifiedTime:revision,revision}});
      }
      if (method==="GET" && url.pathname.startsWith("/assets/")) {
        const id=url.pathname.split("/")[2];
        if (url.pathname.endsWith("/thumbnail")) {
          state.thumbnails.push(id);
          state.maxPending = Math.max(++state.pending,state.maxPending);
          if(state.thumbnailGate) await state.thumbnailGate.promise;
          state.pending--;
        } else state.downloads.push(id);
        if (state.missing===id) return route.fulfill({status:404,json:{error:"Original missing."}});
        const original = id === "img-0" && !url.pathname.endsWith("/thumbnail") ? state.tallPhoto : pixel;
        return route.fulfill({contentType:id==="pdf"?"application/pdf":"image/png",body:id==="pdf"?pdf:original});
      }
    }
    state.unexpected.push(`${method} ${url.href}`);
    return route.abort();
  });
  const page=await context.newPage();
  // Keep the synthetic thumbnail tiny so the test exercises the original on open.
  state.tallPhoto = Buffer.from(await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 3200;
    const paint = canvas.getContext("2d");
    paint.fillStyle = "#f2f2f2";
    paint.fillRect(0, 0, canvas.width, canvas.height);
    paint.fillStyle = "#17201c";
    paint.fillRect(0, 0, canvas.width, 32);
    paint.fillRect(0, canvas.height - 32, canvas.width, 32);
    return canvas.toDataURL("image/png").split(",")[1];
  }), "base64");
  page.on("pageerror", error=>state.errors.push(error.message));
  page.on("dialog", async dialog=>{state.captions.push(dialog.message());await dialog.accept();});
  await page.goto(`${origin}/#/`);
  await page.waitForFunction(()=>driveState.connected && !driveState.connecting);
  await page.evaluate(()=>{location.hash="#/record/a";});
  await page.waitForFunction(()=>driveState.connected && !driveState.connecting && activeExperiment?.id==="a");
  return {context,page,state};
}

async function drained(page) {
  await page.waitForFunction(()=>!pendingDrafts.length && !recordSaveQueues.size && !localSaveOperations.size && !surgeryUploadOperations.size);
}
async function download(page, action) {
  const result = page.waitForEvent("download");
  await action();
  const file = await result;
  return { name:file.suggestedFilename(), mimeType:"application/octet-stream", buffer:fs.readFileSync(await file.path()) };
}

async function checkTallPhotoViewer(page) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 800, height: 420 });
  const trigger = page.locator("[data-view-surgery-photo]").first();
  const viewer = page.locator(".photo-lightbox-scroll");
  const close = page.locator(".photo-lightbox [data-dialog-close]");
  const nextPaint = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  await trigger.evaluate(button => button.scrollIntoView({ block: "center" }));
  const start = await page.evaluate(() => window.scrollY);
  assert.ok(start > 0, "start partway down a scrollable surgery page");
  const checkPage = async () => {
    await nextPaint();
    assert.equal(await page.evaluate(() => window.scrollY), start, "the surgery page must keep its scroll position");
  };

  await trigger.click();
  await page.waitForFunction(() => document.querySelector(".photo-lightbox img")?.naturalHeight === 3200);
  assert.equal(await viewer.count(), 1, "the tall original needs its own scroll area");
  const pointer = await viewer.evaluate(area => {
    const image = area.querySelector("img");
    const box = area.getBoundingClientRect();
    const top = image.getBoundingClientRect().top;
    const x = box.left + box.width / 2, y = box.top + box.height / 2;
    return { x, y, topVisible: top >= box.top - 1 && top <= y,
      onImage: document.elementFromPoint(x, y) === image, hasOverflow: area.scrollHeight > area.clientHeight };
  });
  assert.ok(pointer.hasOverflow && pointer.topVisible && pointer.onImage, "the original starts at its top and extends below the viewer");
  await page.mouse.move(pointer.x, pointer.y);
  await page.mouse.wheel(0, 240);
  await page.waitForFunction(() => document.querySelector(".photo-lightbox-scroll").scrollTop > 0);
  await checkPage();
  await page.mouse.wheel(0, 5000);
  await page.waitForFunction(() => {
    const area = document.querySelector(".photo-lightbox-scroll");
    return area.scrollTop + area.clientHeight >= area.scrollHeight - 1;
  });
  assert.ok(await viewer.evaluate(area => area.querySelector("img").getBoundingClientRect().bottom <=
    Math.min(innerHeight, area.getBoundingClientRect().bottom) + 1), "the lower edge of the photo is reachable");
  await page.mouse.wheel(0, 240); // Scroll chaining is most visible at the lower boundary.
  await checkPage();
  assert.ok(await close.evaluate(button => {
    const box = button.getBoundingClientRect();
    return button.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
  }), "the close button stays visible at the end of a tall photo");
  await close.click();
  await viewer.waitFor({ state: "detached" });
  await checkPage();
  await trigger.click();
  await viewer.waitFor();
  await page.keyboard.press("Escape");
  await viewer.waitFor({ state: "detached" });
  await checkPage();
  await page.mouse.move(8, 200);
  await page.mouse.wheel(0, 160);
  await page.waitForFunction(previous => window.scrollY > previous, start);
  await page.setViewportSize(viewport);
  await page.evaluate(() => window.scrollTo(0, 0));
}

async function run() {
  const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
  try {
    const {page,state,context}=await fixture(browser);
    state.uploadGate=deferred();
    await page.evaluate(()=>{
      const editor=document.querySelector("[data-editor]");
      editor.focus();
      window.getSelection().setPosition(editor.firstChild.firstChild,2);
    });
    const request = page.waitForRequest(request=>request.url().endsWith("/records/a/assets"));
    await page.locator("[data-media-input=image]").setInputFiles(file);
    await request;
    const guarded = await page.evaluate(()=>{
      location.hash="#/record/b";
      const event = new Event("beforeunload",{cancelable:true});
      window.dispatchEvent(event);
      return event.defaultPrevented;
    });
    assert.ok(guarded);
    state.uploadGate.resolve();
    await page.waitForFunction(()=>activeExperiment?.id==="b");
    await drained(page);
    assert.match(state.records.get("a").content,/ab<img[^>]+drive-asset:upload-0[^>]*>cd/);
    assert.equal(state.records.get("b").content,"<p>bbcd</p>");
    assert.ok(state.uploads[0].bytes.includes(pixel));
    console.log("PASS delayed upload preserves the source record, selection and navigation guard");

    state.uploadGate=deferred();
    const uploading=page.waitForRequest(req=>req.url().endsWith("/records/b/assets"));
    await page.evaluate(data=>{
      const editor=document.querySelector("[data-editor]");
      editor.innerHTML=`<p>Before<img src="${data}"><img src="${data}"></p>`;
      editor.dispatchEvent(new Event("input"));
    },`data:image/png;base64,${pixel.toString("base64")}`);
    await uploading;
    await page.evaluate(()=>{
      const editor=document.querySelector("[data-editor]");
      editor.append("Later typing");
      editor.dispatchEvent(new Event("input"));
    });
    state.uploadGate.resolve();
    await drained(page);
    assert.equal(state.uploads.length,2);
    assert.equal((state.records.get("b").content.match(/drive-asset:upload-1/g)||[]).length,2);
    assert.match(state.records.get("b").content,/Later typing/);
    assert.doesNotMatch(JSON.stringify(state.puts),/data:image|blob:/);
    assert.ok(state.uploads[1].bytes.includes(pixel));
    console.log("PASS pasted originals are uploaded once and later typing survives the draft conversion");

    await page.evaluate(async()=>{
      driveState.connected=false;
      const input=document.querySelector("[data-media-input=image]");
      const dt=new DataTransfer();
      dt.items.add(new File([new Uint8Array([1,2,3])],"local.png",{type:"image/png"}));
      input.files=dt.files;
      await insertMedia(input);
      await waitForLocalSaves();
    });
    assert.match(await page.evaluate(async()=>(await getExperiment("b")).content),/data:image\/png;base64,AQID/);
    await page.evaluate(async()=>{driveState.connected=true;await flushPendingWrites();});
    await drained(page);
    assert.equal(state.uploads.length,3);
    assert.ok(state.uploads[2].bytes.includes(Buffer.from([1,2,3])));
    assert.doesNotMatch(JSON.stringify(state.puts),/data:image|blob:/);
    console.log("PASS offline original stays local until upload and never appears inline in record PUTs");

    state.thumbnailGate=deferred();
    await page.evaluate(()=>{location.hash="#/surgeries";});
    await page.waitForFunction(()=>[...document.querySelectorAll(".surgery-thumbnail-image")].length>1);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    assert.ok(state.thumbnails.length<15);
    state.thumbnailGate.resolve();
    await page.waitForFunction(()=>document.querySelector(".surgery-thumbnail-image")?.naturalWidth>0);
    assert.equal(new Set(state.thumbnails).size,state.thumbnails.length);
    assert.ok(state.maxPending<=4);
    assert.equal(state.downloads.length,0);
    await page.evaluate(()=>{location.hash="#/surgery/s00";});
    await page.locator("[data-view-surgery-photo]").first().click();
    await page.waitForFunction(()=>document.querySelector(".photo-lightbox img")?.naturalWidth>0);
    assert.deepEqual(state.downloads,["img-0"]);
    await page.locator(".photo-lightbox [data-dialog-close]").click();
    console.log("PASS lazy and deduplicated list previews, original on demand");
    await checkTallPhotoViewer(page);
    console.log("PASS tall photo scrolls independently, with a reachable close button and Escape restoring the page");

    await page.evaluate(()=>{location.hash="#/record/a";});
    await page.waitForFunction(()=>document.querySelector("[data-editor] img")?.naturalWidth>0);
    const reportReady=await page.evaluate(async()=>{
      const open=window.open;
      let popup;
      let printed=false;
      window.open=()=>{
        popup=open.call(window,"","_blank");
        popup.print=()=>{printed=popup.document.images[0]?.naturalWidth>0;};
        return popup;
      };
      try {
        await exportActiveExperiment(sections()[0]);
        return printed;
      } finally {
        window.open=open;
        popup?.close();
      }
    });
    assert.ok(reportReady,"report waits for original image decode");
    await page.evaluate(()=>{location.hash="#/surgery/s00";});
    await page.locator("[data-download-histology]").first().waitFor();
    console.log("PASS report waits for its original image before printing");

    await page.locator("[data-action=backup]").click();
    state.missing="pdf";
    await page.locator("[data-action=export-full-backup]").click();
    await page.waitForFunction(()=>/unreadable/.test(document.querySelector("[data-backup-progress]").textContent));
    state.missing=null;
    state.downloads.length=0;
    const archive=await download(page,()=>page.locator("[data-action=export-full-backup]").click());
    assert.match(archive.name,/-external-links\.znb$/);
    assert.ok(state.captions.some(text=>text.includes("Drive backup with external links")));
    assert.ok(archive.buffer.includes(Buffer.from('"externalMediaCount":1')));
    assert.ok(archive.buffer.includes(pdf));
    assert.equal(new Set(state.downloads).size,state.downloads.length);
    assert.equal(state.downloads.length,19);
    assert.ok(!archive.buffer.includes(Buffer.from(token)));
    const damaged = Buffer.from(archive.buffer);
    damaged[damaged.length-1]^=1;
    const picker=page.locator("[data-full-backup-import]");
    await picker.setInputFiles({...archive,buffer:damaged});
    await page.waitForFunction(()=>/unsuccessful/.test(document.querySelector("[data-backup-progress]").textContent));
    assert.ok(state.captions.some(text=>/checksum/.test(text)));
    assert.equal(await page.evaluate(()=>importedLocalOnly),false);
    const before=state.requests.length;
    await picker.setInputFiles(archive);
    await page.waitForFunction(()=>importedLocalOnly && !document.querySelector("[data-full-backup-import]"));
    assert.equal(await page.evaluate(async()=>(await getAllExperiments()).length),state.records.size);
    await page.reload();
    await page.waitForFunction(()=>importedLocalOnly && document.querySelector(".surgery-photo-image")?.naturalWidth>0);
    const slide=await download(page,()=>page.locator("[data-download-histology]").first().click());
    assert.deepEqual(slide.buffer,pdf);
    await page.evaluate(()=>{location.hash="#/record/a";});
    await page.waitForFunction(()=>document.querySelector("[data-editor] img")?.naturalWidth>0);
    assert.ok(state.captions.some(text=>text.includes("external media link(s) require internet access")));
    await page.evaluate(()=>{location.hash="#/record/external";});
    await page.locator("[data-editor] a[data-original-media]").waitFor();
    assert.equal(await page.locator("[data-editor] a").getAttribute("href"),"https://external.invalid/path/figure.png?version=1&variant=2");
    const edited=await page.evaluate(async()=>{
      const editor=document.querySelector("[data-editor]");
      editor.append("Updated");
      editor.dispatchEvent(new Event("input"));
      await waitForLocalSaves();
      return (await getExperiment("external")).content;
    });
    assert.equal(edited,state.records.get("external").content+"Updated");
    assert.deepEqual(state.requests.slice(before).filter(req=>!req.endsWith("/health")),[]);
    assert.deepEqual(state.errors,[]);
    assert.deepEqual(state.unexpected,[]);
    console.log("PASS full export refuses missing bytes, detects checksum corruption and restores images and slides offline");
    await context.close();
  } finally {
    await browser.close();
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
