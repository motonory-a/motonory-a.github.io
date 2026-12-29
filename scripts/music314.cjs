// Run from repository root with Playwright and CHROMIUM_PATH. Block external requests.
const { chromium }=require("playwright"), fs=require("node:fs"), assert=require("node:assert/strict");
const ga=fs.readFileSync("index.html","utf8").split("<head>")[1].split("<meta")[0];
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  for(const width of [320,360,393,1024,1440]){
   const p=await b.newPage({viewport:{width,height:860}});
   await p.route("**/*",r=>{
    const u=new URL(r.request().url());
    if(u.origin!=="https://example.test"||!u.pathname.startsWith("/music/"))return r.abort();
    r.fulfill({path:"."+u.pathname+(u.pathname.endsWith("/")?"index.html":"")});
   });
   for(const app of ["sing","tuner"])for(const lang of ["ja","en"]){
    const path="/music/"+app+"/"+(lang==="en"?"en/":"");
    const src=fs.readFileSync("."+path+"index.html","utf8");
    assert(ga.includes("gtag(")&&src.includes("<head>"+ga));
    await p.goto("https://example.test"+path);
    for(const scale of [100,130]){
     const res=await p.evaluate(s=>{
      document.documentElement.style.fontSize=s+"%";
      return [document.documentElement.lang,document.documentElement.scrollWidth<=innerWidth,
       document.querySelectorAll("li").length,document.querySelector("[data-price]").innerText,
       document.querySelector(".notes a").href,document.querySelector("footer a").pathname,
       document.querySelector("header a").pathname,document.querySelector("svg").clientWidth>100,
       [...document.links].every(a=>a.getBoundingClientRect().height>=44),
       document.querySelector("meta[name=robots]").content];
     },scale);
     assert.deepEqual(res,[lang,true,3,"","mailto:info@ryuride.co.jp",path.replace(app,app==="sing"?"tuner":"sing"),
      "/music/"+app+"/"+(lang==="ja"?"en/":""),true,true,"noindex"]);
     if(process.env.SHOTS&&scale===100&&((width===360&&lang==="ja")||(width===1024&&lang==="en")))
      await p.screenshot({path:process.env.SHOTS+"/"+app+width+".jpg",type:"jpeg",quality:72});
    }
    await p.locator(".go").click();
    assert(p.url().endsWith("#practice"));
   }
   console.log("PASS",width,"x 4 pages x 2 sizes");
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
