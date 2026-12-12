"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { test } = require("node:test");
const source = fs.readFileSync(require.resolve("../workspace-sync.js"), "utf8");
const original = { sections: [{ id:"a", name:"A" }] };
const edit = { sections: [{ id:"a", name:"A" }, { id:"b", name:"B" }] };
const later = { sections: [{ id:"a", name:"A" }, { id:"b", name:"Other" }] };
function client(request, storage = new Map()) {
  let counter = 0;
  const context = vm.createContext({
    driveState: { connected:true, accessToken:"synthetic" },
    driveSettings: { backendUrl:"https://example.invalid" }, importedLocalOnly:false,
    automaticSync:{}, document:{querySelector:()=>null}, scheduleAutomaticSync(){},
    uid:()=>String(++counter), requireEditorLease(){}, canEditNotebook:()=>true,
    withWorkspaceLock:(_,action)=>action(), handleDriveError(){}, backendConnectionRequest:request,
    NotebookPersistence:require("../persistence.js"),
    localStorage:{getItem:key=>storage.get(key), setItem:(key,value)=>storage.set(key,value)}
  });
  const api=vm.runInContext(source + "\nNotebookSync", context);
  return { api, sync:(revision,data)=>api.reconcile({configWriteProtocol:1, configRevision:revision},data), storage };
}
test("a stale settings save survives reload without overwriting a concurrent edit", async () => {
  const first=client(async()=>{throw Object.assign(new Error("conflict"),{status:409})});
  first.sync("base",original);
  first.api.stage(edit);
  await first.api.flush();
  const other=client(()=>assert.fail("cannot upload a stale change"),first.storage);
  assert.equal(JSON.stringify(other.sync("new",later)),JSON.stringify(edit));
  assert.equal(other.api.pending(),true);
  assert.equal(other.api.eligible(),false);
  await other.api.flush();
});
test("a lost settings acknowledgement can advance only its matching next edit", async () => {
  const first=client(async()=>{throw new Error("lost response")});
  first.sync("base",original);
  first.api.stage(edit);
  await first.api.flush();
  first.api.stage(later);
  const requests=[];
  const second=client(async (path,options)=>{
    requests.push([path,JSON.parse(options.body)]);
    return {revision:"r3"};
  },first.storage);
  second.sync("r2",edit);
  await second.api.flush();
  assert.deepEqual(requests,[["/config",{taxonomy:later,baseRevision:"r2"}]]);
  assert.equal(second.api.pending(),false);
});
test("offline settings without a baseline remain local until reviewed",async()=>{
  const first=client(()=>assert.fail("unversioned save"));
  first.api.stage(edit);
  first.sync("r1",original);
  await first.api.flush();
  assert.equal(first.api.pending(),true);
  assert.equal(first.api.eligible(),false);
});
