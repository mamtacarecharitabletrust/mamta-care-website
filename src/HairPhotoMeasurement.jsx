import React,{useEffect,useRef,useState} from "react";
import {ArrowUpRight,Camera,Ruler} from "lucide-react";
import {analysePhoto,calibratedLength,showLength,MIN_CM} from "./data/hair-measurement.mjs";
let modelPromise=null;
async function getModel(){
 if(!modelPromise)modelPromise=(async()=>{
  const {FilesetResolver,ImageSegmenter}=await import("@mediapipe/tasks-vision");
  const fileset=await FilesetResolver.forVisionTasks("/hair-scan-assets");
  return ImageSegmenter.createFromOptions(fileset,{baseOptions:{modelAssetPath:"/hair-scan-assets/selfie_multiclass_256x256.tflite",delegate:"CPU"},runningMode:"IMAGE",outputCategoryMask:true,outputConfidenceMasks:false});
 })().catch(error=>{modelPromise=null;throw error});
 return modelPromise;
}
const markerLabels=["Reference start","Reference end","Planned cut / tie","Healthy hair ends"];
const colours=["#ffe2a0","#ffe2a0","#8be5d3","#8be5d3"];
function decodePhoto(file){
 return new Promise(async(resolve,reject)=>{
  let bitmap=null,url="";
  try{
   if("createImageBitmap" in window)try{bitmap=await createImageBitmap(file)}catch{}
   if(!bitmap){
    url=URL.createObjectURL(file);bitmap=await new Promise((res,rej)=>{const img=new Image();img.onload=()=>res(img);img.onerror=rej;img.src=url});
   }
   const scale=Math.min(1,768/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement("canvas");
   canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
   if(canvas.width<80||canvas.height<80)throw Error("The image is too small");
   const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)throw Error("Image processing is unavailable");
   ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);resolve({canvas,image:ctx.getImageData(0,0,canvas.width,canvas.height),url:canvas.toDataURL("image/jpeg",.88)});
  }catch(error){reject(error)}finally{if(url)URL.revokeObjectURL(url);bitmap?.close?.()}
 })
}
const chat="https://wa.me/918500012190?text="+encodeURIComponent("Hello Mamta Care, I would like help checking my hair length before donation.");
function classify(cm){
 if(cm>=MIN_CM+3)return "Likely meets the 14-inch minimum by length. Confirm usable ends before cutting.";
 if(cm<=MIN_CM-3)return "Likely below the 14-inch haircut minimum. You can ask Mamta Care to review your options.";
 return "Close to the 14-inch threshold. Please confirm with a ruler before cutting.";
}
export default function HairPhotoMeasurement(){
 const [file,setFile]=useState(null),[scene,setScene]=useState(null),[result,setResult]=useState(null),[status,setStatus]=useState(""),[points,setPoints]=useState([null,null,null,null]),[editing,setEditing]=useState(false),[marker,setMarker]=useState(0),[refLength,setRefLength]=useState("29.7"),[problem,setProblem]=useState(""),[analysis,setAnalysis]=useState(null);
 const sequence=useRef(0),manual=useRef(false);
 useEffect(()=>{
  if(!file)return;const id=++sequence.current;let disposed=false,timeout,decoded;manual.current=false;
  const active=()=>!disposed&&id===sequence.current;
  const publish=(a,aiFinished)=>{
   if(!active()||manual.current)return;
   setAnalysis(a);setPoints(a.points);
   if(a.estimate){setResult({...a.estimate,method:a.method});setStatus(a.method==="ai"?"AI-assisted calibrated estimate ready.":"Calibrated photo estimate ready.")}
   else if(!a.referenceDetected)setStatus(aiFinished?(a.hairDetected?"Hair detected. A known-size reference was not detected. Add an A4 sheet or ruler, or mark a reference already visible in your photo.":"A known-size reference was not detected. Add an A4 sheet or ruler, or mark a reference already visible in your photo."):"Checking the photo for hair and a scale reference…");
   else if(!a.tieDetected)setStatus(aiFinished?"A reference was detected. Mark the planned cut point and hair ends to estimate usable length.":"Reference detected. Checking for the planned cut point…");
   else setStatus(aiFinished?"The photo’s hair ends are unclear. Adjust the points on the photo to calculate an estimate.":"Reference and tie detected. Checking the hair ends…");
  };
  (async()=>{
   try{
    decoded=await decodePhoto(file);if(!active())return;
    setScene(decoded);const baseline=analysePhoto(decoded.image,null);publish(baseline,false);
    // If initialisation takes too long, keep the local result or marker tool available.
    timeout=setTimeout(()=>{if(active()&&!manual.current){if(!baseline.estimate)publish(baseline,true);else setStatus("Calibrated photo estimate ready. You can adjust the marks.");}},22000);
    try{
     const model=await getModel();if(!active()||manual.current)return;
     await new Promise(resolve=>requestAnimationFrame(resolve));
     if(!active()||manual.current)return;
     const mask=await new Promise((resolve,reject)=>{try{model.segment(decoded.canvas,output=>{const m=output.categoryMask;if(!m){reject(Error("No hair category mask"));return;}resolve({width:m.width,height:m.height,data:m.getAsUint8Array().slice()})})}catch(e){reject(e)}});
     if(!active()||manual.current)return;clearTimeout(timeout);
     const enhanced=analysePhoto(decoded.image,mask);publish(enhanced,true);
    }catch{clearTimeout(timeout);if(active()&&!manual.current)publish(baseline,true)}
   }catch{if(active())setStatus("This photo could not be opened. Take another photo or choose a JPG, PNG or WebP image.")}
  })();
  return()=>{disposed=true;clearTimeout(timeout)};
 },[file]);
 function choose(e){
  const f=e.target.files?.[0];e.target.value="";if(!f)return;
  if(f.size>25*1024*1024||!(f.type.startsWith("image/")||/\.(jpe?g|webp|png|heic|heif)$/i.test(f.name))){setProblem("Choose a photo smaller than 25 MB.");return}
  setProblem("");setEditing(false);setResult(null);setScene(null);setAnalysis(null);setPoints([null,null,null,null]);setRefLength("29.7");setStatus("Opening your photo on this device…");setFile(f)
 }
 function reset(){++sequence.current;setFile(null);setScene(null);setResult(null);setStatus("");setAnalysis(null);setEditing(false);setPoints([null,null,null,null]);setProblem("")}
 function edit(){manual.current=true;setEditing(true);setResult(null);setProblem("");setMarker(points.findIndex(p=>!p)>=0?points.findIndex(p=>!p):0);setStatus("Mark the reference and usable hair length on your photo.")}
 function movePoint(event){if(!editing)return;const box=event.currentTarget.getBoundingClientRect();if(!box.width||!box.height)return;setPoints(old=>old.map((p,i)=>i===marker?{x:Math.max(0,Math.min(1,(event.clientX-box.left)/box.width)),y:Math.max(0,Math.min(1,(event.clientY-box.top)/box.height))}:p));setMarker(n=>Math.min(3,n+1));setProblem("")}
 function keyboard(event){if(!editing||!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key))return;event.preventDefault();const delta=event.shiftKey?.03:.005;setPoints(old=>old.map((p,i)=>{if(i!==marker)return p;const point=p||{x:.5,y:.5};return{x:Math.max(0,Math.min(1,point.x+(event.key==="ArrowRight"?delta:event.key==="ArrowLeft"?-delta:0))),y:Math.max(0,Math.min(1,point.y+(event.key==="ArrowDown"?delta:event.key==="ArrowUp"?-delta:0)))}}));setProblem("")}
 function calculate(){
  const measurement=calibratedLength(points,Number(refLength),scene.image.width,scene.image.height);
  if(!measurement){setProblem("Set all four points on a visible reference of known length and the hair. Check that the reference and hair endpoints are separated.");return}
  setResult({...measurement,method:"adjusted"});setEditing(false);setStatus("Your adjusted photo estimate is ready.");setProblem("")
 }
 return <section className="mc-plan-card mc-photo-card" aria-labelledby="mc-photo-title">
  <p className="mc-experience-eyebrow"><Camera size={17}/> Photo check</p><h3 id="mc-photo-title">Not sure of the length?</h3><p>Take a back photo with the hair straight and fully visible. Place a blank A4 sheet upright beside it at the same distance from the camera, and use a pink hair tie at the intended cut. An ordinary photo can identify hair, but a known-size reference is needed to estimate inches.</p>
  <div className="mc-experience-actions"><label className="mc-action mc-outline mc-photo-choice">Take photo<input type="file" accept="image/*" capture="environment" onChange={choose}/></label><label className="mc-action mc-outline mc-photo-choice">Choose photo<input type="file" accept="image/*" onChange={choose}/></label></div>
  <p role="status" aria-live="polite" className="mc-scan-status">{status||"AI analysis runs on your device. The photo is not uploaded to Mamta Care or another image service."}</p>
  {scene&&<><div className={"mc-photo-preview mc-calibration-image"+(editing?" is-editing":"")} tabIndex={editing?0:undefined} onClick={movePoint} onKeyDown={keyboard} aria-label={editing?"Set selected measurement marker on the photo. Arrow keys adjust the selected marker.":undefined}><img alt="Your selected photo for private, local length estimation" src={scene.url}/>{points.map((p,i)=>p&&<span key={i} className="mc-measure-point" style={{left:p.x*100+"%",top:p.y*100+"%","--marker-colour":colours[i]}} data-active={editing&&marker===i}>{i+1}<small>{markerLabels[i]}</small></span>)}</div>
   {result&&<div className="mc-length-result" role="status"><small>{result.method==="ai"?"AI-assisted calibrated estimate":result.method==="contrast"?"Calibrated image estimate":"Adjusted photo estimate"}</small><strong>{result.inches.toFixed(1)} in <span>≈ {result.cm.toFixed(1)} cm</span></strong><p>{classify(result.cm)} This is approximate, assumes the reference is beside the hair at the same depth, and cannot identify all split ends.</p></div>}
   {!editing&&<div className="mc-experience-actions"><button type="button" className="mc-action mc-outline" onClick={edit}><Ruler size={17}/>{result?"Adjust measurement":"Measure on photo"}</button><button type="button" className="mc-text-link" onClick={reset}>Remove photo</button></div>}
   {editing&&<div className="mc-calibration-controls"><p>Choose each point below, then tap it on the photo. Use the long edge of an A4 sheet (29.7 cm) or enter the known length of a ruler. The reference and hair must be at the same distance from the camera.</p><label>Known reference length (cm)<input type="number" min="1" max="200" step="any" value={refLength} onChange={e=>{setRefLength(e.target.value);setProblem("")}}/></label><div className="mc-marker-options">{markerLabels.map((label,i)=><button key={label} type="button" aria-pressed={marker===i} onClick={()=>setMarker(i)}>{i+1}. {label}{points[i]?" ✓":""}</button>)}</div><div className="mc-experience-actions"><button type="button" className="mc-action mc-primary" onClick={calculate}>Calculate estimate</button><button type="button" className="mc-text-link" onClick={reset}>Remove photo</button></div></div>}
  </>}
  {problem&&<p className="mc-experience-error" role="alert">{problem}</p>}
  <p className="mc-photo-help">No ruler or A4 sheet in your photo? Retake it with a reference or ask for guidance before cutting.</p><a className="mc-text-link" href={chat} target="_blank" rel="noopener noreferrer">Ask the team <ArrowUpRight size={16}/></a>
 </section>
}
