// Record published script/style bytes in the worker. No build step is required on GitHub Pages.
const {createHash}=require("node:crypto");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const target=path.join(root,"sw.js");
const worker=fs.readFileSync(target,"utf8");
const files=JSON.parse(worker.match(/^const files=(\[[^\n]+\]);$/m)[1]);
const digests=Object.fromEntries(files.map(file=>[file,
 createHash("sha256").update(fs.readFileSync(path.join(root,file))).digest("hex")]));
const line="const assetDigests="+JSON.stringify(digests)+";";
const pattern=/^const assetDigests=.*;$/m;
if(!pattern.test(worker))throw Error("Missing worker digest table.");
const next=worker.replace(pattern,line);
if(process.argv.includes("--check")){
 if(next!==worker)throw Error("Offline digests changed. Run node scripts/update-offline-digests.cjs.");
}else fs.writeFileSync(target,next);
