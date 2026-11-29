import{a as XIcon,c as reactGetter,i as jsxGetter,l as toESM,o as DownloadIcon,s as ExternalIcon,t as motion}from"./index-DDDep4m3.js";

var React=toESM(reactGetter(),1),runtime=jsxGetter(),FOCUSABLE=`a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])`;

/* Tiny JSX helper: h(type, props, ...children) */
function h(type,props,...kids){
  return kids.length>1
    ?runtime.jsxs(type,{...props,children:kids})
    :runtime.jsx(type,kids.length?{...props,children:kids[0]}:props);
}

/* ---------- Environment detection ----------
   In-app browsers (LinkedIn, Instagram, Facebook, WhatsApp...) and most mobile browsers can't
   render a PDF inside <object>, and many ignore the `download` attribute.
   For those we render the PDF ourselves to <canvas> with PDF.js. */
var UA=typeof navigator<`u`?navigator.userAgent||``:``;
var IN_APP=/LinkedInApp|FBAN|FBAV|FB_IAB|Instagram|Snapchat|Twitter|Line\/|WhatsApp|Telegram|MicroMessenger|; wv\)/i.test(UA);
var MOBILE=/Android|iPhone|iPad|iPod|Mobile/i.test(UA)||typeof navigator<`u`&&navigator.platform===`MacIntel`&&navigator.maxTouchPoints>1;
var CAN_INLINE=!1; /* always use the built-in scrollable PDF.js viewer: identical, reliable layout in every browser */

/* ---------- PDF.js loader (self-hosted, loaded only when needed) ---------- */
var pdfjsPromise=null;
function loadPdfJs(){
  if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);
  if(pdfjsPromise)return pdfjsPromise;
  pdfjsPromise=new Promise((resolve,reject)=>{
    let script=document.createElement(`script`);
    script.src=`/pdfjs/pdf.min.js`;
    script.async=!0;
    script.onload=()=>{
      if(window.pdfjsLib){
        window.pdfjsLib.GlobalWorkerOptions.workerSrc=`/pdfjs/pdf.worker.min.js`;
        resolve(window.pdfjsLib);
      }else{
        pdfjsPromise=null;reject(Error(`PDF.js failed to initialise`));
      }
    };
    script.onerror=()=>{pdfjsPromise=null;reject(Error(`PDF.js failed to load`))};
    document.head.appendChild(script);
  });
  return pdfjsPromise;
}

/* ---------- Clipboard helper (works in WebViews without the async Clipboard API) ---------- */
function copyText(text){
  try{
    if(navigator.clipboard&&window.isSecureContext)return navigator.clipboard.writeText(text);
  }catch(err){}
  return new Promise((resolve,reject)=>{
    try{
      let ta=document.createElement(`textarea`);
      ta.value=text;ta.setAttribute(`readonly`,``);
      ta.style.cssText=`position:fixed;top:0;left:0;opacity:0`;
      document.body.appendChild(ta);ta.select();ta.setSelectionRange(0,text.length);
      let ok=document.execCommand(`copy`);
      document.body.removeChild(ta);
      ok?resolve():reject(Error(`copy failed`));
    }catch(err){reject(err)}
  });
}

/* ---------- Small inline icons ---------- */
function Icon({children,size=14}){
  return h(`svg`,{width:size,height:size,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:2,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":`true`},...(Array.isArray(children)?children:[children]));
}
var CopyIcon=()=>h(Icon,{},h(`rect`,{x:9,y:9,width:13,height:13,rx:2}),h(`path`,{d:`M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1`}));
var CheckIcon=()=>h(Icon,{},h(`path`,{d:`M20 6 9 17l-5-5`}));

var BTN_OUTLINE=`inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--border)] text-xs font-medium hover:border-[var(--primary)] hover:text-[var(--primary)] transition focus-ring`;
var BTN_PRIMARY=`inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--primary)] text-[var(--on-primary)] text-xs font-semibold hover:brightness-110 transition focus-ring`;

/* ---------- Canvas-based PDF viewer ---------- */
function PdfPages({url}){
  let host=React.useRef(null);
  let [status,setStatus]=React.useState(`loading`);

  React.useEffect(()=>{
    let dead=!1,task=null;
    (async()=>{
      try{
        let lib=await loadPdfJs();
        task=lib.getDocument({url});
        let doc=await task.promise;
        if(dead||!host.current)return;
        host.current.textContent=``;
        let cssWidth=host.current.clientWidth||320;
        let target=Math.max(cssWidth,640);               /* render sharp enough to pinch-zoom */
        let dpr=Math.min(window.devicePixelRatio||1,2);
        for(let n=1;n<=doc.numPages;n++){
          let page=await doc.getPage(n);
          if(dead||!host.current)return;
          let base=page.getViewport({scale:1});
          let viewport=page.getViewport({scale:target/base.width*dpr});
          let canvas=document.createElement(`canvas`);
          canvas.className=`rm-page`;
          canvas.width=Math.floor(viewport.width);
          canvas.height=Math.floor(viewport.height);
          canvas.setAttribute(`role`,`img`);
          canvas.setAttribute(`aria-label`,`Resume page ${n} of ${doc.numPages}`);
          host.current.appendChild(canvas);
          await page.render({canvasContext:canvas.getContext(`2d`),viewport}).promise;
          if(n===1&&!dead)setStatus(`ready`);
        }
      }catch(err){
        if(!dead)setStatus(`error`);
      }
    })();
    return()=>{dead=!0;try{task&&task.destroy()}catch(err){}};
  },[url]);

  return h(`div`,{className:`rm-shell`},
    h(`div`,{ref:host,className:`rm-viewer`,tabIndex:0,"aria-label":`Resume preview`}),
    status===`loading`&&h(`div`,{className:`rm-status`,role:`status`},h(`span`,{className:`rm-spinner`,"aria-hidden":`true`}),`Loading resume…`),
    status===`error`&&h(`div`,{className:`rm-status`,role:`alert`},
      h(`div`,{},
        h(`p`,{className:`text-sm text-[var(--muted)] mb-4`},`Couldn't load the preview here.`),
        h(`a`,{href:url,target:`_blank`,rel:`noreferrer`,className:BTN_PRIMARY},h(ExternalIcon,{size:14}),` Open Resume`))));
}

function ResumeModal({resumes,initial,name,onClose}){
  let closeRef=React.useRef(null),dialogRef=React.useRef(null),returnFocus=React.useRef(null);
  let [copied,setCopied]=React.useState(!1);
  let [activeId,setActiveId]=React.useState(initial||resumes[0].id);
  let cur=resumes.find(r=>r.id===activeId)||resumes[0];
  let url=cur.file;
  function onTabKey(ev){
    if(ev.key!==`ArrowRight`&&ev.key!==`ArrowLeft`&&ev.key!==`Home`&&ev.key!==`End`)return;
    ev.preventDefault();
    let idx=resumes.findIndex(r=>r.id===cur.id),n=resumes.length;
    let next=ev.key===`Home`?0:ev.key===`End`?n-1:(idx+(ev.key===`ArrowRight`?1:-1)+n)%n;
    setActiveId(resumes[next].id);
    setTimeout(()=>{let el=document.getElementById(`rm-tab-`+resumes[next].id);el&&el.focus()},0);
  }

  React.useEffect(()=>{
    returnFocus.current=document.activeElement;
    closeRef.current?.focus();
    let onKey=ev=>{
      if(ev.key===`Escape`){onClose();return}
      if(ev.key!==`Tab`||!dialogRef.current)return;
      let items=Array.from(dialogRef.current.querySelectorAll(FOCUSABLE)).filter(el=>el.offsetParent!==null);
      if(items.length===0)return;
      let first=items[0],last=items[items.length-1];
      ev.shiftKey&&document.activeElement===first?(ev.preventDefault(),last.focus()):!ev.shiftKey&&document.activeElement===last&&(ev.preventDefault(),first.focus());
    };
    document.addEventListener(`keydown`,onKey);
    document.body.style.overflow=`hidden`;
    return()=>{document.removeEventListener(`keydown`,onKey);document.body.style.overflow=``;returnFocus.current?.focus()};
  },[onClose]);

  let absoluteUrl=(()=>{try{return new URL(url,window.location.href).href}catch(err){return url}})();

  /* In-app browsers: the `download` attribute is usually ignored, so try the native share sheet
     (iOS "Save to Files"), then fall back to a normal download / opening the PDF. */
  async function onDownload(ev){
    if(!IN_APP)return;
    ev.preventDefault();
    try{
      if(navigator.share&&navigator.canShare){
        let res=await fetch(url);
        let blob=await res.blob();
        let file=new File([blob],cur.dl||`resume.pdf`,{type:`application/pdf`});
        if(navigator.canShare({files:[file]})){
          await navigator.share({files:[file],title:`${name} — Resume`});
          return;
        }
      }
    }catch(err){
      if(err&&err.name===`AbortError`)return;
    }
    /* No share sheet: navigate straight to the PDF. In-app and mobile browsers either show it with
       their own save/share controls or hand it to the system download manager. */
    window.location.href=absoluteUrl;
  }

  function onCopy(){
    copyText(absoluteUrl).then(()=>{setCopied(!0);setTimeout(()=>setCopied(!1),2200)}).catch(()=>{window.prompt(`Copy this link:`,absoluteUrl)});
  }

  return h(`div`,{ref:dialogRef,role:`dialog`,"aria-modal":`true`,"aria-labelledby":`resume-modal-title`,className:`fixed inset-0 z-[100] grid place-items-center p-4 sm:p-6`},
    h(motion.div,{className:`absolute inset-0 bg-black/70 backdrop-blur-sm`,onClick:onClose,"aria-hidden":`true`,initial:{opacity:0},animate:{opacity:1},exit:{opacity:0},transition:{duration:.2}}),
    h(motion.div,{className:`relative w-full max-w-3xl rm-panel section-surface p-4 sm:p-6 flex flex-col`,initial:{opacity:0,y:16,scale:.98},animate:{opacity:1,y:0,scale:1},exit:{opacity:0,y:8,scale:.98},transition:{duration:.25,ease:[.22,1,.36,1]}},
      h(`div`,{className:`rm-head`},
        h(`h3`,{id:`resume-modal-title`,className:`rm-title`,style:{fontFamily:`var(--font-display)`}},name,` — Resume`,h(`span`,{className:`rm-sub`},` ${resumes.length} versions, pick the one that fits the role`)),
        h(`div`,{className:`rm-actions`},
          h(`a`,{href:url,target:`_blank`,rel:`noreferrer`,className:CAN_INLINE?`hidden sm:${BTN_OUTLINE}`:BTN_OUTLINE},h(ExternalIcon,{size:14}),CAN_INLINE?` Open in new tab`:` Open PDF`),
          h(`a`,{href:url,download:cur.dl||!0,onClick:onDownload,className:BTN_PRIMARY},h(DownloadIcon,{size:14}),` Download`),
          h(`button`,{ref:closeRef,onClick:onClose,"aria-label":`Close resume preview`,"data-tooltip":`Close`,className:`w-9 h-9 grid place-items-center rounded-lg border border-[var(--border)] hover:border-[var(--primary)] hover:text-[var(--primary)] transition focus-ring shrink-0`},h(XIcon,{size:16})))),
      h(`div`,{className:`rm-tabs`,role:`tablist`,"aria-label":`Resume version`,onKeyDown:onTabKey},
        ...resumes.map(r=>h(`button`,{key:r.id,type:`button`,role:`tab`,id:`rm-tab-`+r.id,"aria-selected":r.id===cur.id,"aria-controls":`rm-tabpanel`,tabIndex:r.id===cur.id?0:-1,className:`rm-tab`+(r.id===cur.id?` is-active`:``),onClick:()=>setActiveId(r.id)},
          h(`span`,{className:`rm-tab-label`},r.label),
          h(`span`,{className:`rm-tab-sub`},r.sub)))),
      IN_APP&&h(`div`,{className:`rm-note`,role:`note`},
        h(`p`,{},`Download not starting? In an app's built-in browser, tap the ⋯ menu and choose “Open in browser”, or copy the link.`),
        h(`button`,{type:`button`,onClick:onCopy,className:BTN_OUTLINE},copied?h(CheckIcon,{}):h(CopyIcon,{}),copied?` Copied`:` Copy link`)),
      h(`div`,{key:cur.id,id:`rm-tabpanel`,role:`tabpanel`,"aria-labelledby":`rm-tab-`+cur.id,className:`rm-body`},CAN_INLINE
        ?h(`div`,{className:`flex-1 rounded-lg overflow-hidden border border-[var(--border)] bg-[var(--surface-2)]`},
            h(`object`,{data:url,type:`application/pdf`,className:`w-full h-full`},
              h(`div`,{className:`w-full h-full grid place-items-center p-8 text-center`},
                h(`div`,{},
                  h(`p`,{className:`text-sm text-[var(--muted)] mb-4`},`Your browser can't preview PDFs inline.`),
                  h(`a`,{href:url,target:`_blank`,rel:`noreferrer`,className:BTN_PRIMARY},h(ExternalIcon,{size:14}),` Open Resume`)))))
        :h(PdfPages,{url}))));
}

export{ResumeModal};
