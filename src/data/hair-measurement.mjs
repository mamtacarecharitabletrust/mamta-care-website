export const MIN_INCHES=14;
export const MIN_CM=35.56;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const showLength=n=>Number(n.toFixed(3)).toString();
export function evaluateManualLength(value,unit){
 const n=Number(value);
 if(!Number.isFinite(n)||n<=0||n>(unit==="cm"?300:118.1103))return null;
 const cm=unit==="cm"?n:n*2.54,inches=cm/2.54,eligible=cm>=MIN_CM-1e-9;
 return {cm,inches,eligible,shortfallCm:Math.max(0,MIN_CM-cm),shortfallIn:Math.max(0,MIN_INCHES-inches)};
}
// Connected-component analysis on a bounded, downsampled local image.
function components(w,h,test){
 const seen=new Uint8Array(w*h),queue=new Int32Array(w*h),out=[];
 for(let i=0;i<seen.length;i++)seen[i]=test(i)?1:0;
 for(let i=0;i<seen.length;i++){
  if(!seen[i])continue;let size=1,x0=w,y0=h,x1=0,y1=0,sx=0,sy=0;queue[0]=i;seen[i]=0;
  for(let j=0;j<size;j++){
   const v=queue[j],x=v%w,y=(v/w)|0;x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);sx+=x;sy+=y;
   for(const p of [x>0?v-1:-1,x<w-1?v+1:-1,y>0?v-w:-1,y<h-1?v+w:-1])if(p>=0&&seen[p]){seen[p]=0;queue[size++]=p}
  }
  if(size>=4)out.push({x0,x1,y0,y1,w:x1-x0+1,h:y1-y0+1,size,x:sx/size,y:sy/size});
 }
 return out;
}
export function detectPaper(image){
 const {data,width:w,height:h}=image;
 const choices=components(w,h,i=>{const j=i*4,r=data[j],g=data[j+1],b=data[j+2];return Math.min(r,g,b)>175&&Math.max(r,g,b)-Math.min(r,g,b)<38})
 .filter(a=>a.x0>2&&a.x1<w-3&&a.y0>2&&a.y1<h-3&&a.h>h*.16&&a.h<h*.92&&a.w/a.h>.57&&a.w/a.h<.85&&a.size/(a.w*a.h)>.80)
 .sort((a,b)=>Math.abs(a.w/a.h-210/297)-Math.abs(b.w/b.h-210/297)||b.size-a.size);
 // Never silently use a second plausible white rectangle as a scale.
 if(!choices.length||choices.length>1&&choices[1].size>choices[0].size*.55)return null;
 const r=choices[0];return {start:{x:(r.x0+r.x1)/2/w,y:r.y0/h},end:{x:(r.x0+r.x1)/2/w,y:r.y1/h},bounds:r};
}
export function detectPinkTie(image,paper){
 const {data,width:w,height:h}=image;
 const ties=components(w,h,i=>{const j=i*4,r=data[j],g=data[j+1],b=data[j+2];return r>118&&r-g>38&&b-g>15&&b>65})
 .filter(t=>t.w>=Math.max(4,w*.01)&&t.w<w*.30&&t.h<h*.075&&t.w/t.h>1.05&&t.size>=7&&t.y>h*.025&&t.y<h*.80&&(!paper||t.x<paper.bounds.x0||t.x>paper.bounds.x1))
 .sort((a,b)=>b.size-a.size);
 if(!ties.length||ties.length>1&&ties[1].size>ties[0].size*.75)return null;
 const r=ties[0];return {x:r.x/w,y:r.y/h,width:r.w/w};
}
export function detectHairMask(mask,tie){
 const {data,width:w,height:h}=mask;
 const minY=tie?Math.max(0,Math.floor(tie.y*h)):0;
 const componentsFound=components(w,h,i=>data[i]===1&&Math.floor(i/w)>=minY).filter(r=>r.size>=w*h*.002&&r.h>=h*.07).sort((a,b)=>b.size-a.size);
 const r=tie?componentsFound.find(c=>tie.x*w>=c.x0-w*.09&&tie.x*w<=c.x1+w*.09&&c.y0<minY+h*.12):componentsFound[0];
 if(!r||r.y1>=h*.975)return null;
 // Find robust endpoints near the centre, ignoring isolated mask speckles.
 const counts=[],centres=[];
 for(let y=r.y0;y<=r.y1;y++){let count=0,s=0;for(let x=r.x0;x<=r.x1;x++)if(data[y*w+x]===1){count++;s+=x}if(count>=Math.max(2,r.w*.025)){counts.push(y);centres.push(s/count)}}
 if(counts.length<r.h*.73)return null;
 const last=counts[Math.floor((counts.length-1)*.98)],first=counts[0],idx=counts.indexOf(last);
 return {start:{x:(tie?.x??centres[0]/w),y:tie?.y??first/h},end:{x:centres[idx]/w,y:last/h}};
}
// Offline high-contrast bundle fallback if the AI cannot initialise. Only use a
// detected pink tie and a clearly separated dark bundle; otherwise request marker correction.
export function trackContrastBundle(image,tie,paper){
 if(!tie||!paper)return null;
 const {data,width:w,height:h}=image,y0=Math.round(tie.y*h),cx=Math.round(tie.x*w),rad=Math.max(5,Math.round(Math.max(tie.width*.85,.022)*w));
 const lum=(x,y)=>{const j=(y*w+clamp(x,0,w-1))*4;return .2126*data[j]+.7152*data[j+1]+.0722*data[j+2]};
 let last=null,gap=0,found=0;
 for(let y=y0+Math.max(3,Math.floor(h*.012));y<h-2;y++){
  const side=[lum(cx-rad*2,y),lum(cx-rad*3,y),lum(cx+rad*2,y),lum(cx+rad*3,y)].sort((a,b)=>a-b);
  const background=(side[1]+side[2])/2;
  let count=0,sum=0;for(let x=Math.max(1,cx-rad);x<=Math.min(w-2,cx+rad);x++)if(lum(x,y)<background-28&&lum(x,y)<155){count++;sum+=x;}
  if(count>=Math.max(2,rad*.35)&&Math.abs(sum/count-cx)<rad*.75){last={x:sum/count/w,y:y/h};gap=0;found++}
  else if(++gap>Math.max(4,h*.025)){if(found>0)break;if(y-y0>h*.045)return null}
 }
 if(!last||last.y-tie.y<.08||last.y>.96||found<(last.y*h-y0)*.72)return null;
 return {start:{x:tie.x,y:tie.y},end:last};
}
export function calibratedLength(points,refCm,width,height){
 if(!Array.isArray(points)||points.length!==4||points.some(p=>!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1)||!Number.isFinite(refCm)||refCm<=0||refCm>200||!(width>0&&height>0))return null;
 const distance=(a,b)=>Math.hypot((a.x-b.x)*width,(a.y-b.y)*height);
 const ref=distance(points[0],points[1]),hair=distance(points[2],points[3]);
 if(ref<Math.min(width,height)*.07||hair<Math.min(width,height)*.025)return null;
 const cm=hair/ref*refCm;if(cm<1||cm>200)return null;
 return {cm,inches:cm/2.54};
}
export function analysePhoto(image,mask){
 const paper=detectPaper(image),tie=detectPinkTie(image,paper);
 const ai=mask?detectHairMask(mask,tie):null;
 const contrast=tie&&paper?trackContrastBundle(image,tie,paper):null;
 const line=ai||contrast;
 const points=[paper?.start??null,paper?.end??null,tie?{x:tie.x,y:tie.y}:null,line?.end??null];
 const estimate=paper&&tie&&line?calibratedLength(points,29.7,image.width,image.height):null;
 return {points,estimate,method:estimate?(ai?"ai":"contrast"):null,hairDetected:!!ai||!!contrast,referenceDetected:!!paper,tieDetected:!!tie};
}
