import React,{useState,useEffect,useRef} from 'react'
import * as pdfjs from 'pdfjs-dist'
import * as worker from 'pdfjs-dist/build/pdf.worker.mjs'
globalThis.pdfjsWorker=worker // runs on the main thread, so no separate worker file
export async function saveFile(filename,blob){const dl=await window.claude?.use('downloads')
 if(dl)return dl.save({filename,data:blob}).catch(()=>{})
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;a.click()}
const open=()=>new Promise((ok,no)=>{const r=indexedDB.open('aktu-hub-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('f',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
async function db(mode,fn){const d=await open();return new Promise((ok,no)=>{const t=d.transaction('f',mode),r=fn(t.objectStore('f'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)})}
function Viewer({file,close}){const box=useRef(),[text,setText]=useState(''),[status,setStatus]=useState('Opening…'),[n,setN]=useState(1),[total,setTotal]=useState(0),[zoom,setZoom]=useState(100)
 useEffect(()=>{let off=false;const el=box.current;el.innerHTML=''
 ;(async()=>{if(file.type.startsWith('image/')){const r=new FileReader();r.onload=()=>{if(off)return;const i=new Image();i.src=r.result;i.alt=file.name;i.style.width='100%';el.appendChild(i)};r.readAsDataURL(file.blob)}
 else if(/\.pdf$/i.test(file.name)){const doc=await pdfjs.getDocument({data:await file.blob.arrayBuffer(),isEvalSupported:false}).promise;if(!off)setTotal(doc.numPages)
 for(let k=1;k<=doc.numPages&&!off;k++){const p=await doc.getPage(k),v=p.getViewport({scale:1.6}),cv=document.createElement('canvas');cv.width=v.width;cv.height=v.height;cv.style.width='100%';cv.className='mb-3 border';await p.render({canvasContext:cv.getContext('2d'),viewport:v}).promise;if(!off){el.appendChild(cv);setStatus('')}}}
 else{const s=await file.blob.text();if(!off)setText(s)}
 if(!off)setStatus('')})().catch(()=>!off&&setStatus('This file could not be opened. Download it instead.'))
 return()=>{off=true}},[file])
 const jump=k=>{const t=box.current.children[k-1];if(t){box.current.parentElement.scrollTo({top:t.offsetTop,behavior:'smooth'});setN(k)}}
 const scroll=e=>{const kids=[...box.current.children],i=kids.findIndex(k=>k.offsetTop+k.offsetHeight/2>e.target.scrollTop);if(i>=0&&total)setN(i+1)}
 return <div className="mt-2 border-2 border-violet-200 rounded-2xl p-3 bg-white">
 <div className="flex flex-wrap gap-2 items-center mb-2">{total>0&&<><button className="btn" onClick={()=>jump(n-1)}>Previous page</button><span className="text-sm">Page {n} of {total}</span><button className="btn" onClick={()=>jump(n+1)}>Next page</button></>}
 <button className="btn" aria-label="Zoom out" onClick={()=>setZoom(z=>Math.max(50,z-25))}>−</button><button className="btn" aria-label="Zoom in" onClick={()=>setZoom(z=>Math.min(250,z+25))}>+</button><button className="btn" onClick={close}>Close</button></div>
 <p className="text-sm">{status}</p>
 <div className="max-h-[70vh] overflow-auto" onScroll={scroll}><pre className="whitespace-pre-wrap text-sm">{text}</pre><div ref={box} className="relative" style={{width:zoom+'%'}}/></div></div>}
export default function Unit({sid,u,title,pct,children}){const [files,setFiles]=useState([]),[view,setView]=useState(null),[msg,setMsg]=useState(''),[sure,setSure]=useState('')
 const refresh=()=>db('readonly',s=>s.getAll()).then(l=>setFiles(l.filter(f=>f.sid===sid&&f.u===u))).catch(()=>setMsg('This browser is blocking file storage.'))
 useEffect(()=>{refresh()},[])
 async function add(list){try{for(const f of list){if(!/\.(pdf|png|jpe?g|webp|gif|txt|md)$/i.test(f.name)||f.size>25e6){setMsg(`${f.name} was skipped. Use PDF, image or text files under 25 MB.`);continue}
 await db('readwrite',s=>s.put({id:Date.now()+'-'+Math.random(),sid,u,name:f.name,type:f.type,blob:f}));setMsg(`Uploaded ${f.name} to Unit ${u}.`)}}catch{setMsg('Could not save. Your browser storage may be full.')}refresh()}
 return <details className="mb-4"><summary className="card cursor-pointer font-bold">Unit {u}: {title} <span className="text-xs text-slate-500">({pct}% done)</span> {files.length>0&&<span className="text-xs rounded-full bg-green-200 px-2 py-1">✅ {files.length} uploaded</span>}</summary>
 <div className="mt-3">
 <label className="block border-2 border-dashed border-violet-300 rounded-2xl p-4 text-center bg-violet-50" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();add(e.dataTransfer.files)}}><p className="font-bold mb-2">📚 Upload your Unit {u} notes</p><input type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.md" onChange={e=>{add([...e.target.files]);e.target.value=''}}/></label>
 <p className="text-sm my-1">{msg}</p>
 {files.map(f=><div key={f.id} className="mb-2"><div className="card flex flex-wrap gap-2 items-center !p-3"><span className="flex-1 min-w-40 font-bold break-all">📄 {f.name}</span>
 <button className="btn" onClick={()=>setView(f.id)}>View</button><button className="btn" onClick={()=>saveFile(f.name,f.blob)}>Download</button>
 <button className="btn" onClick={async()=>{if(sure!==f.id)return setSure(f.id);await db('readwrite',s=>s.delete(f.id));if(view===f.id)setView(null);refresh()}}>{sure===f.id?'Click again to delete':'Delete'}</button></div>
 {view===f.id&&<Viewer file={f} close={()=>setView(null)}/>}</div>)}
 <h3 className="mt-4 mb-2">Topics</h3>{children}</div></details>}
