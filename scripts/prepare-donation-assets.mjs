import {mkdirSync,readdirSync,readFileSync,writeFileSync,copyFileSync,existsSync,renameSync,rmSync} from "node:fs";
import {join} from "node:path";
import {gunzipSync} from "node:zlib";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const root = new URL("..", import.meta.url).pathname;
const source = join(root,"data/postal-directory");
const packed = Buffer.concat(readdirSync(source).filter(name=>/^part-\d\d$/.test(name)).sort().map(name=>readFileSync(join(source,name))));
const directory = gunzipSync(packed);
if(digest(directory)!=="a551437066b4e050bee5585c9cda600b3c897d7b6f75b5236e7c106825888908") throw Error("Nationwide postal directory checksum mismatch");
writeFileSync(join(root,"public/areas.txt"),directory);
const output=join(root,"public/hair-scan-assets");
mkdirSync(output,{recursive:true});
const wasm=join(root,"node_modules/@mediapipe/tasks-vision/wasm");
for(const name of ["vision_wasm_internal.js","vision_wasm_internal.wasm","vision_wasm_nosimd_internal.js","vision_wasm_nosimd_internal.wasm"]) copyFileSync(join(wasm,name),join(output,name));
const target=join(output,"selfie_multiclass_256x256.tflite");
const modelSHA="c6748b1253a99067ef71f7e26ca71096cd449baefa8f101900ea23016507e0e0";
if(!existsSync(target)||digest(readFileSync(target))!==modelSHA){
 const url="https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite";
 const tmp=target+".download";
 try{
  execFileSync("curl",["--fail","--silent","--show-error","--location","--retry","2","--max-time","90",url,"-o",tmp],{stdio:"inherit"});
  if(digest(readFileSync(tmp))!==modelSHA)throw Error("Pinned hair-segmentation model checksum mismatch");
  renameSync(tmp,target);
 }finally{rmSync(tmp,{force:true})}
}
console.log("Prepared the recovered postal directory and verified, same-origin hair segmentation assets.");
