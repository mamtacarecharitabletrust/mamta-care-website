import { checkDonorDetails, donorFields } from "./donorDetails.mjs";
import TrustNotice from "./TrustNotice";
import PhotoGuidance, { PHOTO_GUIDES_AI } from "./PhotoGuidance";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";
import officialLogo from "./assets/mamta-care-logo.jpeg";




import "./styles/hair-registration.css";

const PHOTO_GUIDES = { haircut: "/registration-guides/haircut-approved.webp", head_shave: "/registration-guides/headshave.webp", front: "/registration-guides/front.webp", back: "/registration-guides/back.webp" };
const LENGTHS = ["14-16INCHES", "18-20INCHES", "21-26INCHES"];
const FILE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const MAX_SOURCE_PHOTO_BYTES = 20 * 1024 * 1024;
/* Resize large phone photos locally before upload. No external photo services. */
async function optimizeHairPhoto(file){
  if(file.size<=650*1024)return file;
  let image=null,objectURL="";
  try{
    if("createImageBitmap" in window)image=await createImageBitmap(file);
    else {
      objectURL=URL.createObjectURL(file);
      image=await new Promise((resolve,reject)=>{const el=new Image();el.onload=()=>resolve(el);el.onerror=reject;el.src=objectURL;});
    }
    const scale=Math.min(1,1600/Math.max(image.width,image.height));
    const canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(image.width*scale));
    canvas.height=Math.max(1,Math.round(image.height*scale));
    const ctx=canvas.getContext("2d");
    if(!ctx)throw Error("Cannot prepare the photo on this device");
    ctx.fillStyle="#ffffff";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    let compressed=null;
    for(const quality of [0.82,0.72,0.62]){
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",quality));
      if(!blob)break;
      compressed=blob;
      if(blob.size<=900*1024)break;
    }
    if(!compressed||compressed.size>=file.size)return file;
    return new File([compressed],file.name.replace(/\.[^.]+$/,"")+".jpg",{type:"image/jpeg",lastModified:file.lastModified});
  }finally{
    if(objectURL)URL.revokeObjectURL(objectURL);
    if(image&&typeof image.close==="function")image.close();
  }
}


const FRONT_PHOTO_API = "https://mamta-website-hair-registration.bharathairseva-in.workers.dev/api/front-photo-check";
async function inspectFrontPhoto(file){
  const controller=new AbortController(),timer=window.setTimeout(()=>controller.abort(),18000);
  try{
    const body=new FormData();body.append("front",file);
    const res=await fetch(FRONT_PHOTO_API,{method:"POST",body,signal:controller.signal,credentials:"omit",cache:"no-store"});
    const j=await res.json().catch(()=>null);
    if(!res.ok||!j?.ok)return {verdict:"UNAVAILABLE",proof:""};
    const verdict=["ACCEPT","REJECT","UNCERTAIN","UNAVAILABLE"].includes(j.verdict)?j.verdict:"UNAVAILABLE";
    return {verdict,proof:verdict==="ACCEPT"&&typeof j.proof==="string"?j.proof:""};
  }catch{return {verdict:"UNAVAILABLE",proof:""}}finally{window.clearTimeout(timer)}
}

function GuidePhoto({ src, alt }) { const [missing, setMissing] = React.useState(false); return missing ? <div className="mchr-photo-unavailable">Corrected photograph will appear after image upload</div> : <img src={src} alt={alt} onError={() => setMissing(true)} />; }

function StepTitle({ number, title, help }) {
  return <header className="mchr-step-heading"><span>{number}</span><div><h2>{title}</h2><p>{help}</p></div></header>;
}

function FormField({ title, required = true, children }) {
  return <label className="mchr-field"><span>{title}{required ? " *" : ""}</span>{children}</label>;
}

const WEBSITE_REGISTRATION_ENABLED = true; // Server still checks Cloudflare registration and integration gates.
const TURNSTILE_SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const SECURITY_WAIT_MS = 20000;

// Share a single script across visits and retries. Never remove a live API script on navigation.
function ensureTurnstileScript(retry = false) {
  if (window.turnstile?.render) return;
  const existing = Array.from(document.scripts).find(el => el.src === TURNSTILE_SCRIPT);
  if (existing && !retry) return;
  if (existing) existing.remove();
  const script = document.createElement("script");
  script.src = TURNSTILE_SCRIPT;
  script.async = true;
  script.defer = true;
  script.addEventListener("error", () => script.remove(), {once:true});
  document.head.appendChild(script);
}

export default function HairDonationRegistration() {
  const driveId = new URLSearchParams(window.location.search).get("drive");
  const [schoolBatch,setSchoolBatch] = React.useState("");
  const [driveInfo, setDriveInfo] = React.useState(null);
  React.useEffect(() => {
    if (driveId === null) return;
    let active = true;
    fetch("/api/hair-registration-status?school_drive=" + encodeURIComponent(driveId), {cache:"no-store"})
      .then(async response => {
        if (!response.ok) throw new Error(response.status === 404 ? "This student enrollment link is invalid. Ask the drive coordinator for its drive link." : "Unable to check the institution drive. Refresh this page to retry.");
        return response.json();
      })
      .then(info => { if (active) setDriveInfo(info); })
      .catch(error => { if (active) setDriveInfo({error:error.message}); });
    return () => { active = false; };
  }, [driveId]);
  const [driveConsent, setDriveConsent] = React.useState(false);
  useEffect(() => {
    if (!WEBSITE_REGISTRATION_ENABLED) return;
    ensureTurnstileScript();
  }, []);
  const [step, setStep] = useState(1);
  const securityRef = useRef(null);
  const widgetId = useRef(null);
  const tokenIssuedAt = useRef(0);
  const submitLock = useRef(false);
  const [securityNotice, setSecurityNotice] = useState("");
  const [securityGeneration, setSecurityGeneration] = useState(0);
  const restartSecurityWatch = useRef(null);
  useEffect(() => {
    if (step !== 4 || !WEBSITE_REGISTRATION_ENABLED) return;
    let disposed = false, stopped = false, retries = 0, timer = 0, poll = 0, recoveryTimer = 0;
    const deadline = Date.now() + SECURITY_WAIT_MS;
    const help = "Verification could not finish. Select Retry security check. Your details and photos are retained. If it persists, use Safari or Chrome directly.";
    tokenIssuedAt.current = 0;
    setSecurityNotice("Preparing secure verification…");
    function clearTimers() {
      window.clearTimeout(timer);
      window.clearTimeout(poll);
      window.clearTimeout(recoveryTimer);
    }
    function removeWidget() {
      const id = widgetId.current;
      widgetId.current = null;
      if (id !== null) { try { window.turnstile?.remove(id); } catch {} }
    }
    function stop(message = help) {
      if (disposed || stopped) return;
      stopped = true;
      clearTimers();
      tokenIssuedAt.current = 0;
      removeWidget();
      setSecurityNotice(message);
    }
    function watch() {
      if (disposed || stopped) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(recover, SECURITY_WAIT_MS);
    }
    function recover() {
      if (disposed || stopped) return;
      window.clearTimeout(timer);
      if (recoveryTimer) return;
      tokenIssuedAt.current = 0;
      if (submitLock.current) {
        // The submit path has its own finite wait. Do not replace its active widget.
        stop();
        return;
      }
      if (retries >= 1 || widgetId.current === null) { stop(); return; }
      retries += 1;
      setSecurityNotice("Verification interrupted. Retrying once automatically…");
      recoveryTimer = window.setTimeout(() => {
        recoveryTimer = 0;
        if (disposed || stopped) return;
        try { window.turnstile.reset(widgetId.current); watch(); }
        catch { stop(); }
      }, 700);
    }
    restartSecurityWatch.current = watch;
    function mount() {
      if (disposed || stopped) return;
      if (window.turnstile?.render && securityRef.current) {
        try {
          widgetId.current = window.turnstile.render(securityRef.current, {
            sitekey: "0x4AAAAAAFg4La53uj9Wuu94", theme: "light",
            retry: "never", "refresh-expired": "auto", "refresh-timeout": "never",
            callback: () => {
              if (disposed || stopped) return;
              clearTimers(); recoveryTimer = 0; retries = 0;
              tokenIssuedAt.current = Date.now(); setSecurityNotice("Security verification complete.");
            },
            "expired-callback": () => {
              if (disposed || stopped) return;
              tokenIssuedAt.current = 0; retries = 0;
              setSecurityNotice("Refreshing secure verification…"); watch();
            },
            "timeout-callback": recover,
            "error-callback": () => { recover(); return true; },
            "before-interactive-callback": () => {
              if (disposed || stopped) return;
              window.clearTimeout(timer);
              setSecurityNotice("Please complete the Cloudflare security check below.");
            },
            "after-interactive-callback": () => {
              if (!disposed && !stopped && !tokenIssuedAt.current) watch();
            },
            "unsupported-callback": () => stop("This browser cannot complete verification. Open the form directly in an updated Safari or Chrome browser.")
          });
          if (!stopped) watch();
        } catch { stop("Unable to start verification. Select Retry security check; your details and photos are retained."); }
      } else if (Date.now() < deadline) {
        poll = window.setTimeout(mount, 150);
      } else { stop(); }
    }
    ensureTurnstileScript();
    mount();
    return () => {
      disposed = true;
      clearTimers();
      restartSecurityWatch.current = null;
      removeWidget();
    };
  }, [step, securityGeneration]);
  const [method, setMethod] = useState(() => new URLSearchParams(window.location.search).get("method") === "head_shave" ? "head_shave" : "haircut");
  const [values, setValues] = useState({
    hair_length: LENGTHS[0], full_name: "", phone: "", email: "", gender: "", city: "",
    hair_type: "", guidance: "", readiness: "", referral_source: "",
    voluntary: false, private_photos: false, terms_accepted: false, awareness: false,
  });
  const detailsForm = useRef(null);
  const [showDetailsErrors, setShowDetailsErrors] = useState(false);
  const detailErrors = showDetailsErrors ? checkDonorDetails(values).errors : {};
  const invalidFields = donorFields.filter(field => detailErrors[field.name]);
  const focusDetail = name => {
    const input = detailsForm.current?.elements.namedItem(name);
    input?.focus({ preventScroll: true });
    input?.scrollIntoView({ block: "center" });
  };
  const [files, setFiles] = useState({ front: null, back: null });
  const [photoBusy, setPhotoBusy] = useState({front:false,back:false});
  const [frontPhotoCheck,setFrontPhotoCheck]=useState({verdict:"NONE",proof:""});
  const photoSequence = useRef({front:0,back:0});
  const frontPreview = useMemo(() => files.front ? URL.createObjectURL(files.front) : null, [files.front]);
  const backPreview = useMemo(() => files.back ? URL.createObjectURL(files.back) : null, [files.back]);
  useEffect(() => () => { if (frontPreview) URL.revokeObjectURL(frontPreview); }, [frontPreview]);
  useEffect(() => () => { if (backPreview) URL.revokeObjectURL(backPreview); }, [backPreview]);
  const [error, setError] = useState("");
  const [finished, setFinished] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const attempted = useRef(false);
  const [uploadState, setUploadState] = useState("idle");
  const [syncPending, setSyncPending] = useState(false);
  const [receiptConfirmed, setReceiptConfirmed] = useState(false);
  const statusInFlight = useRef(false);
  const [canRetry, setCanRetry] = useState(false);
  const [statusChecking, setStatusChecking] = useState(false);
  const [autoCheckEnded, setAutoCheckEnded] = useState(false);
  const [receiptNotFound, setReceiptNotFound] = useState(false);
  const frontGallery = useRef(null), frontCamera = useRef(null);
  const backGallery = useRef(null), backCamera = useRef(null);
  const refs = useMemo(() => ({ front: { gallery: frontGallery, camera: frontCamera }, back: { gallery: backGallery, camera: backCamera } }), []);
  const set = (key, value) => { setValues(old => ({ ...old, [key]: value })); setError(""); };
  const handleFile = async (which, file) => {
    if(!file)return;
    const seq=++photoSequence.current[which];
    if(which==="front"){setFrontPhotoCheck({verdict:"NONE",proof:""});setFiles(old=>({...old,front:null}));}
    if(!FILE_TYPES.includes(file.type)||!file.size||file.size>MAX_SOURCE_PHOTO_BYTES){
      setError("Choose a JPG, PNG or WebP photo smaller than 20 MB."); return;
    }
    setPhotoBusy(old=>({...old,[which]:true}));
    setError("");
    if(which==="front")setFrontPhotoCheck({verdict:"CHECKING",proof:""});
    try{
      let ready;
      try{ready=await optimizeHairPhoto(file)}catch{if(file.size<=MAX_PHOTO_BYTES)ready=file;else throw Error("Unable to prepare this large photo on your device. Please choose a smaller image.")}
      if(seq!==photoSequence.current[which])return;
      if(!ready.size||ready.size>MAX_PHOTO_BYTES)throw Error("This photo is still too large. Choose a smaller image (under 4 MB).");
      setFiles(old=>({...old,[which]:ready}));
      if(which==="front"){
        const verdict=await inspectFrontPhoto(ready);
        if(seq!==photoSequence.current.front)return;
        setFrontPhotoCheck(verdict);
      }
    }catch(e){
      if(seq!==photoSequence.current[which])return;
      if(which==="front"){setFrontPhotoCheck({verdict:"NONE",proof:""});setFiles(old=>({...old,front:null}));}
      setError(String(e?.message||"Unable to prepare this photo. Please select another."));
    }finally{
      if(seq===photoSequence.current[which])setPhotoBusy(old=>({...old,[which]:false}));
    }
  };
  const validate = (current) => {
    if (driveInfo?.batches?.length && !driveInfo.batches.includes(schoolBatch)) return "Select your class or session batch.";
    if (driveId !== null && !driveInfo?.school) return driveInfo?.error || "Checking your institution drive…";
    if ((current === 3 || current === 4) && (photoBusy.front || photoBusy.back)) return "Your photographs are being checked securely. Please try again.";
    if ((current === 3 || current === 4) && frontPhotoCheck.verdict === "REJECT") return "Please upload a front photograph showing your eyes, nose and mouth clearly.";
    if (current === 3 || current === 4) {
      if (!files.front && !files.back) return "Add a front photograph and a back photograph.";
      if (!files.front) return "Add your front photograph.";
      if (!files.back) return "Add your back photograph.";
    }
    if (current === 4) {
      const missing = [];
      if (driveId && !driveConsent) missing.push("adult or guardian confirmation for this drive");
      if (!values.voluntary) missing.push("voluntary hair donation");
      if (!values.private_photos) missing.push("permission to use your photos and details for registration");
      if (!values.terms_accepted) missing.push("acceptance of the hair donation registration terms");
      if (missing.length) return "Please confirm " + missing.join(", ") + " before submitting.";
    }
    return "";
  };
  const next = () => {
    const issue = validate(step);
    if (issue) { setError(issue); return; }
    if (step === 2) {
      // Some mobile autofill tools update the visible inputs without firing a change event.
      const visible = Object.fromEntries(new FormData(detailsForm.current));
      const { details, errors } = checkDonorDetails(visible);
      const firstInvalid = Object.keys(errors)[0];
      setValues(old => ({ ...old, ...(firstInvalid ? visible : details) }));
      setShowDetailsErrors(Boolean(firstInvalid));
      if (firstInvalid) {
        setError("");
        requestAnimationFrame(() => focusDetail(firstInvalid));
        return;
      }
    }
    setError(""); if (step < 4) { setStep(step + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }
    else submitTest();
  };
  // Donors use the custom secure app. Official IDs and confirmation emails
  // remain issued by the existing private registration bridge, never this browser.
  // Server-side Cloudflare feature/security gates remain authoritative.
  const requestId = useRef(null);
  // Only the opaque receipt reference is retained in this browser tab, never donor details or photos.
  const receiptKey = "mc.registration.receipt.v1." + (driveId || "public");
  const saveReceipt = () => {
    try { if (requestId.current) sessionStorage.setItem(receiptKey, JSON.stringify({id:requestId.current, at:Date.now()})); } catch {}
  };
  const clearReceipt = () => { try { sessionStorage.removeItem(receiptKey); } catch {} };
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(receiptKey) || "null");
      if (!saved || !/^[0-9a-f-]{36}$/i.test(saved.id) || !Number.isFinite(saved.at) || Date.now()-saved.at > 3600000) { clearReceipt(); return; }
      requestId.current = saved.id;
      setSyncPending(true);
      setUploadState("Recovering your original registration confirmation securely.");
    } catch { clearReceipt(); }
  }, [receiptKey]);
  const startAnotherRegistration = () => { clearReceipt(); window.location.reload(); };
  // The official Worker is the primary route, avoiding an unnecessary upload proxy.
  const directRegistration = useRef(true);
  const checkRegistrationStatus = async () => {
    if (!requestId.current || statusInFlight.current) return false;
    statusInFlight.current=true;
    setStatusChecking(true);
    try {
      const query = "?submission_uuid=" + encodeURIComponent(requestId.current);
      const getStatus = async (url) => {
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 10000);
        try { return await fetch(url,{cache:"no-store",credentials:"omit",signal:controller.signal}); }
        finally { window.clearTimeout(timeout); }
      };
      let response, result;
      try {
        response = await getStatus("https://mamta-website-hair-registration.bharathairseva-in.workers.dev/api/registration-status" + query);
        result = await response.json().catch(() => null);
        if (response.status >= 500 || !result || (response.ok && result.ok !== true)) throw new Error("Direct status unavailable");
      } catch {
        response = await getStatus("/api/hair-registration-status" + query);
        result = await response.json().catch(() => null);
      }
      setReceiptNotFound(response.status === 404 && result?.error === "Submission reference not found");
      if (response.ok && result?.ok === true && result?.registered && result?.registration_id) {
        setTestResult({registration_id:result.registration_id});
        setFinished(true); setSyncPending(false); setError("");
        setUploadState("Official registration confirmed");
        return true;
      }
      if (response.ok && result?.ok === true && result?.photos_received === true) setReceiptConfirmed(true);
      if (response.status === 404) {
        setUploadState("Checking the original registration reference. Please do not create a second application.");
      }
    } catch {
      setUploadState("Registration status is temporarily unavailable; automatic checking will continue.");
    } finally {
      statusInFlight.current=false;
      setStatusChecking(false);
    }
    return false;
  };
  useEffect(() => {
    if (!syncPending || finished || !requestId.current) return;
    let active = true;
    let count = 0;
    setAutoCheckEnded(false);
    const poll = async () => {
      if (!active) return;
      if (count >= 120) { setAutoCheckEnded(true); return; }
      count++;
      await checkRegistrationStatus();
    };
    poll();
    const interval = window.setInterval(poll, 5000);
    const onReturn = () => { if (document.visibilityState === "visible") poll(); };
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("online", onReturn);
    const retry = window.setTimeout(() => { if (active) setCanRetry(true); }, 90000);
    return () => { active = false; window.clearInterval(interval); window.clearTimeout(retry); document.removeEventListener("visibilitychange", onReturn); window.removeEventListener("online", onReturn); };
  }, [syncPending, finished]);

  const retryOriginalSubmission = () => {
    // The same submission UUID is reused: no second Google Form registration.
    if (receiptConfirmed) return;
    attempted.current = false;
    setSyncPending(false); setCanRetry(false); setError("");
    setUploadState("Retrying the original registration reference securely. Your details and photos are retained.");
    tokenIssuedAt.current = 0;
    try { if (widgetId.current !== null) window.turnstile?.reset?.(widgetId.current); } catch {}
  };
  const retrySecurityCheck = () => {
    tokenIssuedAt.current = 0;
    setError("");
    ensureTurnstileScript(true);
    setSecurityGeneration(n => n + 1);
  };
  const freshSecurityToken = async (forceRefresh = false) => {
    const widget = widgetId.current;
    const api = window.turnstile;
    if (!api || widget === null) throw new Error("Security check is still loading. Select Retry security check if needed. Your details and photographs are retained.");
    let token = api.getResponse(widget);
    if (forceRefresh || (token && (!tokenIssuedAt.current || Date.now() - tokenIssuedAt.current > 180000 || api.isExpired?.(widget)))) {
      tokenIssuedAt.current = 0;
      api.reset(widget);
      restartSecurityWatch.current?.();
      token = "";
    }
    if (token) return token;
    setSecurityNotice("Completing secure verification. Please keep this page open…");
    const deadline = Date.now() + 20000;
    while (Date.now() < deadline) {
      await new Promise(resolve => window.setTimeout(resolve, 250));
      if (widgetId.current !== widget) break;
      token = api.getResponse(widget);
      if (token && tokenIssuedAt.current && !api.isExpired?.(widget)) return token;
    }
    throw new Error("Security verification has not completed. Retry the security check and submit again. Your details and photographs are retained.");
  };
  const submitTest = async () => {
    if (!WEBSITE_REGISTRATION_ENABLED) {
      setError("Preview only: no information or photographs have been submitted.");
      return;
    }
    if (attempted.current || submitting || submitLock.current) return;
    submitLock.current = true;
    setSubmitting(true); setError(""); setUploadState("Sending secure registration");
    try {
      const token = await freshSecurityToken();
      if (!requestId.current) requestId.current = crypto.randomUUID();
      const body = new FormData();
      if (driveId !== null) { body.set("school_drive_id", driveId); body.set("school_batch",schoolBatch); body.set("drive_adult_confirmation", driveConsent ? "yes" : "no"); }
      const fields = {
        ...values,
        submission_uuid: requestId.current,
        hair_length: method === "head_shave" ? "BALD(FULL LENGTH)" : values.hair_length,
        method, voluntary: values.voluntary ? "yes" : "no",
        private_photos: values.private_photos ? "yes" : "no", terms_accepted: values.terms_accepted ? "yes" : "no",
        awareness: values.awareness ? "yes" : "no", turnstile: token
      };
      Object.entries(fields).forEach(([key,value]) => body.append(key,String(value)));
      body.append("front",files.front); body.append("back",files.back);
      if(frontPhotoCheck.proof)body.append("front_photo_proof",frontPhotoCheck.proof);
      attempted.current = true;
      saveReceipt();
      const postRegistration = async (retried = false) => {
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 45000);
        try {
          return directRegistration.current
            ? await fetch("https://mamta-website-hair-registration.bharathairseva-in.workers.dev/api/register", {method:"POST",body,credentials:"omit",signal:controller.signal})
            : await fetch("/api/hair-registration", {method:"POST",body,signal:controller.signal});
        } catch (error) {
          // Confirm the original reference before retrying. Both routes use the
          // same authoritative Worker, same UUID and a fresh single-use security token.
          directRegistration.current = !directRegistration.current;
          const statusController = new AbortController();
          const statusTimeout = window.setTimeout(() => statusController.abort(), 10000);
          try {
            const status = await fetch("https://mamta-website-hair-registration.bharathairseva-in.workers.dev/api/registration-status?submission_uuid=" + encodeURIComponent(requestId.current), {cache:"no-store",credentials:"omit",signal:statusController.signal});
            if (status.ok) return status;
            if (status.status === 404 && !retried) {
              body.set("turnstile", await freshSecurityToken(true));
              return await postRegistration(true);
            }
          } catch {} finally { window.clearTimeout(statusTimeout); }
          setReceiptConfirmed(false); setCanRetry(false); setSyncPending(true); setError("");
          setUploadState("We are automatically finalizing your original registration.");
          return null;
        } finally {
          window.clearTimeout(timeout);
        }
      };
      let res = await postRegistration();
      if (!res) return;
      let result = await res.json().catch(() => null);
      // Retry only the backend's explicit pre-intake security rejection, never an ambiguous upload failure.
      if ((res.status === 403 && (result?.error === "Security check rejected" || result?.code === "SECURITY_TOKEN_RETRY")) ||
          (res.status === 503 && result?.error === "Security check temporarily unavailable")) {
        setUploadState("Refreshing security verification and retrying the original submission");
        body.set("turnstile", await freshSecurityToken(true));
        res = await postRegistration();
        if (!res) return;
        result = await res.json().catch(() => null);
      }
      if (res.ok && result?.ok === true && (res.status === 202 || result?.pending === true) && !result?.registration_id) {
        setReceiptConfirmed(result?.photos_received === true);
        setUploadState("We are confirming your original submission. Please do not register again.");
        setSyncPending(true); setCanRetry(false); setError("");
        try { window.turnstile?.reset?.(widgetId.current); } catch {}
        return;
      }
      if (res.status >= 500 && (result?.retryable || !result)) {
        setReceiptConfirmed(false); setCanRetry(false); setSyncPending(true); setError("");
        setUploadState("We are automatically checking your original registration.");
        return;
      }
      if(result?.code==="FRONT_PHOTO_REJECTED"){
        setFrontPhotoCheck({verdict:"REJECT",proof:""});setStep(3);window.scrollTo({top:0,behavior:"smooth"});throw new Error(result.error||"Please choose a front photograph showing your face.");
      }
      if (!res.ok || result?.ok !== true || !result?.registration_id) {
        throw new Error(result?.error || "Registration not confirmed. Contact Mamta Care before retrying.");
      }
      saveReceipt();
      setTestResult({registration_id:result.registration_id});
      setUploadState("Registration received");
      setFinished(true);
    } catch (e) {
      attempted.current = false;
      setError(String(e?.message || "Registration status could not be confirmed. Retry this same submission reference."));
      tokenIssuedAt.current = 0;
      // Do not restart an endless challenge after a failed submission.
      // A donor can explicitly retry verification without losing their form.
      setSecurityGeneration(n => n + 1);
    } finally { submitLock.current = false; setSubmitting(false); }
  };
  const photoNames = { front: "Front photograph", back: "Back photograph" };

  return <div className="mchr">
    <div className="mchr-container">
      <div className="mchr-top"><img src={officialLogo} alt="Official Mamta Care Charitable Trust logo" /><div>
        <p className="mchr-overline">MAMTA CARE CHARITABLE TRUST</p>
        <h1>{driveId ? "Student drive enrollment" : "Donate Hair. Give Hope."}</h1>
        {driveInfo?.batches?.length > 0 && <label>Class or session batch <select required value={schoolBatch} onChange={e=>setSchoolBatch(e.target.value)}><option value="">Select your batch</option>{driveInfo.batches.map(g=><option key={g}>{g}</option>)}</select></label>}
        {driveId !== null && <p aria-live="polite">{driveInfo?.school ? <strong>{driveInfo.school} · {driveInfo.drive_date}</strong> : (driveInfo?.error || "Checking your institution drive…")}</p>}
        {driveId && <p>Register one student at a time. If the student is under 18, a parent or guardian should complete the form with them.</p>}
        <p>Secure hair donation registration · Designed for mobile and desktop</p>
      </div></div>
      <TrustNotice />
      {!WEBSITE_REGISTRATION_ENABLED && <div className="mchr-preview-warning" role="status">
        <strong>Registration page preview — not accepting applications yet.</strong>
        You can explore all four steps and choose photos without sending any details. This page will submit the existing Google Form automatically when the secure integration has been verified.
        <span className="mchr-preview-note">This is a test preview only. No donor information, photographs, or email is submitted from this page.</span>
      </div>}
      {finished ? <section className="mchr-panel mchr-success" aria-live="polite">
        <span className="mchr-success-icon" aria-hidden="true">✓</span>
        <h2>Registration Successful!</h2>
        <p><strong>Thank you for choosing Mamta Care Charitable Trust.</strong></p>
        <p>You are not just donating hair — you are gifting confidence, dignity and hope to someone undergoing cancer treatment.</p>
        <p className="mchr-registration-label">Your official hair donation registration number</p>
        <div className="mchr-registration-number"><strong>{testResult?.registration_id}</strong></div>
        <p>Your two photographs were received privately, without administrator photo approval. Your confirmation email follows Mamta Care’s existing email process, and your record will synchronize with Donor Desk.</p>
        <div className="mchr-contact-instruction">
          <strong>Kindly contact Mamta Care Charitable Trust with your registration number</strong> if you need assistance or want to arrange the next steps of your hair donation.
          <a href="tel:+918500012190">Call Mamta Care: 8500012190</a>
        </div>
        {method === "head_shave" && <div className="mchr-contact-instruction"><strong>After your head shave</strong><p>Explore the Mamta Care Hair Growth Program for women with a freshly shaved head. The program is optional and independent of your hair donation.</p><a href="/hair-growth?after=head-shave">Discover the Hair Growth Program</a></div>}
        <a className="mchr-secondary" href="/courier-my-hair">Courier my hair</a>
        <Link className="mchr-secondary" to="/track">Track my donation</Link>
        <Link className="mchr-secondary" to="/">Return to website</Link>
        <button type="button" className="mchr-secondary" onClick={startAnotherRegistration}>Register another donor</button>
        {driveId === null && testResult?.registration_id && <RegistrationMeasurement receipt={requestId.current} />}
      </section> : syncPending ? <section className="mchr-panel mchr-pending" role="status" aria-live="polite">
        <div className="mchr-submitting-progress" role="status" aria-live="polite" aria-busy={!autoCheckEnded}>
          {!autoCheckEnded && <span className="mchr-loading-ring mchr-loading-ring-small" aria-hidden="true" />}
          <div><strong>{autoCheckEnded ? "Registration confirmation pending" : "Finalizing your registration…"}</strong><span>{autoCheckEnded ? "Automatic checks have paused. Check the same reference manually or contact Mamta Care; do not submit a new application." : "Your official registration number will appear automatically once confirmed. You can refresh this tab without losing the confirmation."}</span></div>
        </div>
        {receiptConfirmed ? <p>Your details and both photographs have been received securely. No administrator photo approval is required. Your official registration number is being generated. Please do not register again.</p> : <p>We are securely confirming your original application. Please do not start a second registration.</p>}
          <button type="button" className="mchr-secondary" disabled={statusChecking} onClick={checkRegistrationStatus}>{statusChecking ? "Checking…" : "Check registration number now"}</button>
        {canRetry && <>
          <p>Registration is taking longer than usual. Your official registration number has not yet been confirmed.</p>
          <div className="mchr-contact-instruction"><strong>Need assistance?</strong><a href="tel:+918500012190">Call Mamta Care: +91 85000 12190</a></div>
          {!receiptConfirmed && (receiptNotFound || (files.front && files.back)) && <button type="button" className="mchr-primary" disabled={statusChecking} onClick={retryOriginalSubmission}>Retry registration securely</button>}
          <details className="mchr-note"><summary>Technical reference for support only</summary><p>{requestId.current}</p></details>
        </>}
      </section> : <>
        <nav aria-label="Hair donation registration steps" className="mchr-steps">
          {["Donation type", "Your details", "Two photos", "Consent"].map((label, index) =>
            <div key={label} className={step === index + 1 ? "current" : step > index + 1 ? "done" : ""}><b>{index + 1}</b><span>{label}</span></div>)}
        </nav>
        <AnimatePresence mode="wait">
          <motion.section className="mchr-panel" key={step} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: .23 }}>
            {step === 1 && <>
              <StepTitle number="01" title="Tell us about your hair donation" help="Choose how you would like to donate. Both options are entirely voluntary." />
              <div className="mchr-choices">
                <button type="button" className={"mchr-method " + (method === "haircut" ? "selected" : "")} aria-pressed={method === "haircut"} onClick={() => setMethod("haircut")}>
                  <div className="mchr-method-image"><GuidePhoto src={PHOTO_GUIDES.haircut} alt="Illustrative Indian woman smiling while a woman stylist cuts her tied braid" /><div className="mchr-falling-hair" aria-hidden="true"><i/><i/><i/><i/></div><span className="mchr-method-icon">✂</span></div>
                  <div className="mchr-method-body"><strong>Haircut Donation</strong><span>Minimum 14 usable inches, excluding split ends and uneven hair.</span></div>
                </button>
                <button type="button" className={"mchr-method " + (method === "head_shave" ? "selected" : "")} aria-pressed={method === "head_shave"} onClick={() => setMethod("head_shave")}>
                  <div className="mchr-method-image"><GuidePhoto src={PHOTO_GUIDES.head_shave} alt="Illustrative Indian woman receiving complete head shave with a razor guided by a woman barber" /><span className="mchr-razor" aria-hidden="true">⌁</span></div>
                  <div className="mchr-method-body"><strong>Complete Head Shave <small>Recommended</small></strong><span>A meaningful option when chosen freely. A woman barber may guide the process.</span></div>
                </button>
              </div>
              <p className="mchr-image-note">These are generated guidance illustrations, not photographs of actual Mamta Care donors. Animation is symbolic and the donation choice is voluntary.</p>
              {method === "haircut" ? <FormField title="Approximate usable hair length, excluding split ends (original Google Form choices)"><select value={values.hair_length} onChange={e => set("hair_length", e.target.value)}>{LENGTHS.map(x => <option key={x}>{x}</option>)}</select><small className="mchr-image-note">The original Google Form has 14–16, 18–20 and 21–26 inches; it does not currently offer 17 inches. We will not record an inaccurate range.</small></FormField> : <div className="mchr-note">Complete head shave selected. The existing Google Form records this as <strong>BALD(FULL LENGTH)</strong>.</div>}
            </>}
            {step === 2 && <>
              <StepTitle number="02" title="About you" help="Tell us about yourself once. We will complete the official Google Form in the background." />
              <form id="mchr-donor-details" className="mchr-form-grid" ref={detailsForm} noValidate
                onSubmit={event => { event.preventDefault(); next(); }}>
                {donorFields.map(({ name, label, options, optionLabels, placeholder, type, autoComplete }) => {
                  const id = "mchr-detail-" + name;
                  const message = detailErrors[name];
                  const control = {
                    id, name, required: true, defaultValue: values[name],
                    onChange: event => set(name, event.target.value),
                    "aria-invalid": message ? true : undefined,
                    "aria-describedby": message ? id + "-error" : undefined,
                  };
                  return <div key={name} className="mchr-field">
                    <label htmlFor={id}>{label} *</label>
                    {options ? <select {...control}>
                      <option value="">{placeholder || "Select"}</option>
                      {options.map(value => <option key={value} value={value}>{optionLabels?.[value] || value}</option>)}
                    </select> : <input {...control} type={type || "text"} autoComplete={autoComplete} placeholder={placeholder} />}
                    {message && <span id={id + "-error"} className="mchr-field-error">{message}</span>}
                  </div>;
                })}
              </form>
              {invalidFields.length > 0 && <div className="mchr-error mchr-details-errors">
                <strong role="status">Please check {invalidFields.length === 1 ? "this field" : "these " + invalidFields.length + " fields"}.</strong>
                <ul>{invalidFields.map(({ name, label }) => <li key={name}>
                  <button type="button" onClick={() => focusDetail(name)}>{label}</button>
                </li>)}</ul>
              </div>}
            </>}
            {step === 3 && <>
              <StepTitle number="03" title="Two simple photos" help="Please take one picture with your hair in front, and one picture with your hair at the back." />
              <PhotoGuidance />
              <div className="mchr-photo-grid">
                {["front", "back"].map(which => <div className="mchr-photo-card" key={which}>
                  <div className={"mchr-photo-sample " + which}>
                    {(which === "front" ? frontPreview : backPreview)
                      ? <img src={which === "front" ? frontPreview : backPreview} alt={"Your selected " + which + " hair photograph"} />
                      : <GuidePhoto src={PHOTO_GUIDES_AI[which] || PHOTO_GUIDES[which]} alt={which === "front" ? "Sample front view: face visible and long hair brought forward over both shoulders" : "Sample back view: hair hanging down the back with full length visible"} />}
                    <span>{files[which] ? "Your photo · on this device" : which === "front" ? "Example · hair in front" : "Example · hair at back"}</span>
                  </div>
                  <strong>{photoNames[which]}</strong>
                  <p>{which === "front" ? "Keep your eyes, nose and mouth visible, with the full hair length in front." : "Show the complete length of your hair from behind."}</p>
                  <div className="mchr-upload-actions">
                    <button type="button" disabled={photoBusy[which]} onClick={() => refs[which].camera.current?.click()}>Take photo</button>
                    <button type="button" disabled={photoBusy[which]} onClick={() => refs[which].gallery.current?.click()}>Choose file</button>
                  </div>
                  <input aria-label={"Camera " + photoNames[which]} className="mchr-hidden-file" ref={refs[which].camera} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={e => handleFile(which, e.target.files?.[0])}/>
                  <input aria-label={"Gallery " + photoNames[which]} className="mchr-hidden-file" ref={refs[which].gallery} type="file" accept="image/jpeg,image/png,image/webp" onChange={e => handleFile(which, e.target.files?.[0])}/>
                  {which==="front"&&frontPhotoCheck.verdict!=="NONE" ? <div className={"mc-ai-result "+(frontPhotoCheck.verdict==="ACCEPT"?"pass":frontPhotoCheck.verdict==="REJECT"?"reject":"")} role="status" aria-live="polite" data-verdict={frontPhotoCheck.verdict}>{({CHECKING:"Checking your photograph…",ACCEPT:"✓ Photo accepted",REJECT:"✕ Please upload a photograph showing your eyes, nose and mouth.",UNCERTAIN:"Photo could not be confirmed. Please choose a clearer photo, or continue if it shows your face.",UNAVAILABLE:"Photo check temporarily unavailable. You may continue; your photograph may be checked again when you submit."})[frontPhotoCheck.verdict]}</div> : <small>{photoBusy[which] ? "Preparing photo for faster secure upload…" : files[which] ? "✓ Photo ready for secure upload" : "No photo selected yet"}</small>}
                </div>)}
              </div>
              <div className="mchr-note">Exactly two clear pictures. Large phone photos are resized privately on your device to upload faster.  When registration is enabled, they will be stored privately for your assigned Mamta Care team — never posted publicly.</div>
            </>}
            {step === 4 && <>
              <StepTitle number="04" title="Review and consent" help="Please read each declaration before submitting your registration." />
              <div className="mchr-summary"><div>Method: <strong>{method === "haircut" ? "Haircut · " + values.hair_length : "Complete Head Shave · BALD(FULL LENGTH)"}</strong></div><div>Front and back photos: <strong>{files.front && files.back ? "Selected" : "Missing"}</strong></div></div>
              {driveId && <label className="mchr-check"><input type="checkbox" checked={driveConsent} onChange={e => setDriveConsent(e.target.checked)} /><span>I am the adult donor or the student’s parent or guardian, and I agree to enroll this student in this institution drive.</span></label>}
              <label className="mchr-check"><input type="checkbox" checked={values.voluntary} onChange={e => set("voluntary", e.target.checked)}/><span>I voluntarily wish to donate my hair to help make wigs for cancer patients through Mamta Care Charitable Trust. I confirm that no one has pressured me and that I have read the donation conditions. <b>Required</b></span></label>
              <label className="mchr-check"><input type="checkbox" checked={values.private_photos} onChange={e => set("private_photos", e.target.checked)}/><span>I permit the Trust to securely collect and use my submitted photographs and donor details for registration and coordination under its privacy notice, including automated facial-visibility checks of my front photograph. <b>Required</b></span></label>
              <div className="mchr-note" style={{margin:"14px 0"}}>
                <strong>Hair donation terms</strong>
                <p>For haircut donations, Mamta Care requires at least 14 inches of usable hair, excluding split ends and uneven ends. A full head shave is optional and must be entirely your choice. Submit accurate contact details and clear front/back photographs so our team can coordinate the donation. Submitted photos are stored privately for donation coordination and will not be published without separate permission. A donation does not guarantee a particular wig recipient.</p>
              </div>
              <label className="mchr-check"><input type="checkbox" checked={values.terms_accepted} onChange={e => set("terms_accepted", e.target.checked)}/><span>I have read and agree to the hair donation registration terms above. <b>Required</b></span></label>
              <label className="mchr-check"><input type="checkbox" checked={values.awareness} onChange={e => set("awareness", e.target.checked)}/><span>I optionally authorize the Trust to use specific photographs or videos I approve for educational and awareness communications. This choice is not required to donate. <b>Optional</b></span></label>
              <p className="mchr-image-note">Publicity permission is optional and separate from registration. Your photos are used privately for donor registration and coordination. To ask about your data or request withdrawal, contact Mamta Care through our Contact page. Requests are reviewed under the Trust's applicable procedures.</p>
            </>}
            {step === 4 && WEBSITE_REGISTRATION_ENABLED && <>
              <div ref={securityRef} aria-label="Security verification" />
              {securityNotice && <p role="status" className="mchr-note">{securityNotice}</p>}
              {!submitting && !attempted.current && <button type="button" className="mchr-secondary" onClick={retrySecurityCheck}>Retry security check</button>}
            </>}
            {step === 4 && submitting && <div className="mchr-submitting-progress" role="status" aria-live="polite" aria-busy="true">
              <span className="mchr-loading-ring mchr-loading-ring-small" aria-hidden="true" />
              <div><strong>Submitting your hair donation registration…</strong><span>Please keep this page open. Your photos and details are being processed securely.</span></div>
            </div>}
            {uploadState !== "idle" && !submitting && <p role="status" className="mchr-note">{uploadState}</p>}
            {error && <p role="alert" className="mchr-error">{error}</p>}
            <div className="mchr-footer-actions">
              <button type="button" className="mchr-secondary" onClick={() => step === 1 ? null : (setStep(step - 1), setShowDetailsErrors(false), setError(""))} disabled={step === 1}>Back</button>
              <button type={step === 2 ? "submit" : "button"} form={step === 2 ? "mchr-donor-details" : undefined} className="mchr-primary" onClick={step === 2 ? undefined : next} disabled={submitting || attempted.current || ((step===3||step===4)&&(photoBusy.front||photoBusy.back||frontPhotoCheck.verdict==="REJECT")) || (step === 4 && !WEBSITE_REGISTRATION_ENABLED)}>{submitting ? "Submitting securely…" : step === 4 ? (WEBSITE_REGISTRATION_ENABLED ? "Submit my donation" : "Preview only — submissions disabled") : "Continue →"}</button>
            </div>
          </motion.section>
        </AnimatePresence>
      </>}
      <p className="mchr-footnote">By submitting, you register your hair donation with Mamta Care Charitable Trust. Your official registration number is generated automatically by Mamta Care after a successful submission. <Link to="/">Return to Mamta Care website</Link>.</p>
    </div>
  </div>;
}

// Keep the optional measurement decision separate from registration and recovery.
function registrationSource() {
  try {
    const source = new URLSearchParams(window.location.search).get('utm_source');
    if (['instagram','google','facebook','whatsapp'].includes(source)) return source;
    const ref = new URL(document.referrer);
    if (ref.origin === window.location.origin) {
      if (ref.pathname === '/hair-donation/hyderabad') return 'hyderabad_en';
      if (ref.pathname === '/te/hair-donation/hyderabad') return 'hyderabad_te';
    }
    if (['www.google.com','google.com','www.google.co.in'].includes(ref.hostname)) return 'google';
    if (['instagram.com','www.instagram.com','l.instagram.com'].includes(ref.hostname)) return 'instagram';
    if (['facebook.com','www.facebook.com','l.facebook.com'].includes(ref.hostname)) return 'facebook';
  } catch {}
  return 'unknown';
}

function RegistrationMeasurement({receipt}) {
  const [choice,setChoice] = useState(() => {
    try {
      if (!receipt || window.location.origin !== 'https://mamta-care-website.vercel.app' ||
          localStorage.getItem('mc_public_analytics_v1') === 'no' ||
          sessionStorage.getItem('mc.registration.choice') === receipt) return 'hide';
      return 'ask';
    } catch { return 'hide'; }
  });
  function decide(value) {
    try {
      // Local deduplication only. Never copy this reference into the measurement frame.
      sessionStorage.setItem('mc.registration.choice',receipt);
      setChoice(value);
    } catch { setChoice('hide'); }
  }
  if (choice === 'hide') return null;
  if (choice === 'allow') return <iframe hidden title="Optional registration measurement"
    referrerPolicy="no-referrer" src="/mc-registration-measurement.html"
    onLoad={e => e.currentTarget.contentWindow?.postMessage(registrationSource(),window.location.origin)} />;
  return <aside>
    <p>May we count this completed registration and its traffic source in Google Analytics? Google may use cookies and device information. Your choice has no effect on your registration. <a href="/privacy-policy.html">Privacy policy</a></p>
    <button type="button" className="mchr-secondary" onClick={() => decide('allow')}>Allow this measurement</button>
    <button type="button" className="mchr-secondary" onClick={() => decide('hide')}>No thanks</button>
  </aside>;
}
