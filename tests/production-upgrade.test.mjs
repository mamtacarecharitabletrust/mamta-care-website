import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,mkdirSync,copyFileSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {execFileSync} from "node:child_process";
import {languages,languagePath} from "../src/data/languages.mjs";

test("generated static language guides have reciprocal canonical alternates and exclude pending translations",()=>{
 const tmp=mkdtempSync(join(tmpdir(),"mc-seo-"));
 try{
  mkdirSync(join(tmp,"dist","regional-guides"),{recursive:true});
  copyFileSync("public/regional-guides/india.html",join(tmp,"dist","regional-guides","india.html"));
  copyFileSync("public/sitemap.xml",join(tmp,"dist","sitemap.xml"));
  execFileSync(process.execPath,[resolve("scripts/generate-language-guides.mjs")],{cwd:tmp});
  const base="https://mamta-care-website.vercel.app";
  const sitemap=readFileSync(join(tmp,"dist","sitemap.xml"),"utf8");
  assert.equal(languages.length,23);
  for(const locale of languages){
    const page=readFileSync(join(tmp,"dist",locale.code==="en"?"regional-guides/india.html":"language-guides/"+locale.code+".html"),"utf8");
    assert.ok(page.includes(`href="${base+languagePath(locale.code)}"`));
    assert.ok(page.includes("<h1>"));
    if(locale.review){
      assert.ok(page.includes('content="noindex,follow"'));
      assert.ok(!sitemap.includes(base+languagePath(locale.code)+"</loc>"));
      assert.ok(!page.includes("hreflang="));
    }else{
      assert.ok(sitemap.includes(base+languagePath(locale.code)+"</loc>"));
      for(const alt of languages.filter(x=>!x.review)){
        assert.ok(page.includes(`hreflang="${alt.code}" href="${base+languagePath(alt.code)}"`));
      }
      assert.ok(page.includes('hreflang="x-default"'));
    }
    if(locale.dir==="rtl") assert.ok(page.includes('dir="rtl"'));
  }
  assert.ok(sitemap.includes("/hair-donation/hyderabad</loc>"));
  assert.ok(sitemap.includes("/te/hair-donation/hyderabad</loc>"));
 }finally{rmSync(tmp,{recursive:true,force:true});}
});

test("unchanged core integration rewrites take precedence over SPA catch-all",()=>{
 const {rewrites,redirects}=JSON.parse(readFileSync("vercel.json","utf8"));
 assert.equal(rewrites.at(-1).source,"/(.*)");
 assert.ok(rewrites.some(x=>x.source==="/api/hair-registration"&&x.destination.endsWith("/api/register")));
 assert.ok(rewrites.some(x=>x.source==="/api/hair-registration-status"&&x.destination.endsWith("/api/registration-status")));
 assert.ok(rewrites.some(x=>x.source==="/join-volunteer"&&x.destination.endsWith("/join-volunteer")));
 assert.ok(redirects.some(x=>x.source==="/courier-my-hair"));
});

test("impact does not display a fallback wig count or simulated animated counts",()=>{
 const code=readFileSync("src/WebsiteUpdates.jsx","utf8");
 assert.match(code,/content\?\.wigsDonated\) \? content\.wigsDonated : null/);
 assert.doesNotMatch(code,/requestAnimationFrame\(animate\)/);
 assert.match(code,/Number\.isSafeInteger\(amount\) && amount >= 0/);
});
test("security deposit explicitly discloses nonrefundable component",()=>{
 const code=readFileSync("public/wig-assistance-preview-v7.html","utf8");
 assert.match(code,/₹2,000 is a non-refundable processing component/);
 assert.match(code,/up to ₹8,000 is refundable/);
});
