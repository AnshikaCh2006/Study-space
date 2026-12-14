import React,{useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {HashRouter,Routes,Route,NavLink,Link,useParams} from 'react-router-dom'
import data from './syllabus'
import './index.css'
import Unit from './notes'
const KEY='aktu-hub-v1',ST=['Not Started','In Progress','Completed','Needs Revision'],PR=['Normal','Needs Attention','High Priority']
const day=(d=new Date())=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)
const T=data.flatMap(([sid,sub,code,color,units])=>units.flatMap(([ut,s],u)=>s.split('|').map((name,i)=>({id:`${sid}-${u+1}-${i}`,sid,sub,code,color,u:u+1,name}))))
const blank={st:ST[0],pr:PR[0],hist:[],due:'',note:'',last:''}
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}}
const needs=r=>r.st===ST[3]
let S,set // shared state: record getter and updater
const count=list=>{const r=list.map(t=>S(t.id)),n=s=>r.filter(x=>x.st===s).length,done=r.filter(x=>x.st===ST[2]||needs(x)).length
 return {total:list.length,done,prog:n(ST[1]),rev:n(ST[3]),none:n(ST[0]),pct:list.length?Math.round(done/list.length*100):0}}
const Bar=({v,c='#5b8def'})=><div className="h-2 rounded bg-slate-100 my-2"><div className="h-2 rounded" style={{width:v+'%',background:c}}/></div>
function Topic({t,where}){const r=S(t.id),up=p=>set(t.id,p),now=day()
 return <div className="card !p-3 mb-2" style={{borderLeft:`3px solid ${t.color}`}}>
 <div className="flex flex-wrap gap-2 items-center justify-between"><div className="min-w-48 flex-1"><div className="text-sm font-medium">{t.name}</div>
 <div className="text-xs text-slate-500">{where&&t.code+', '}Unit {t.u}. Last studied: {r.last||'never'}. Revised {r.hist.length}×{r.due&&`, due ${r.due}`}</div></div>
 <select aria-label="Study status" value={r.st} onChange={e=>up({st:e.target.value})}>{ST.map(x=><option key={x}>{x}</option>)}</select>
 <select aria-label="Priority" value={r.pr} onChange={e=>up({pr:e.target.value})}>{PR.map(x=><option key={x}>{x}</option>)}</select></div>
 <details className="mt-2"><summary className="text-xs text-blue-600 cursor-pointer">Actions and my notes{r.note&&' (saved)'}</summary>
 
 <div className="flex flex-wrap gap-2 my-2">
 <button className="btn" onClick={()=>up({st:ST[1],last:now})}>Start studying</button>
 <button className="btn" onClick={()=>up({st:ST[2],last:now})}>Mark completed</button>
 <button className="btn" onClick={()=>up({st:ST[3]})}>Mark for revision</button>
 <button className="btn" onClick={()=>up({hist:[...r.hist,now],due:'',last:now,st:needs(r)?ST[2]:r.st})}>Mark as revised</button>
 <label className="text-xs">Revise on <input type="date" value={r.due} onChange={e=>up({due:e.target.value})}/></label></div>
 <textarea className="w-full" rows="3" placeholder="Your notes for this topic" value={r.note} onChange={e=>up({note:e.target.value})}/>
 {r.hist.length>0&&<p className="text-xs text-slate-500">Revision history: {r.hist.join(', ')}</p>}</details></div>}
const Cards=()=> <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">{data.map(([id,name,code,c,units])=>{const x=count(T.filter(t=>t.sid===id))
 return <Link to={'/s/'+id} key={id} className="card block hover:shadow-md" style={{borderTop:`4px solid ${c}`}}><div className="text-3xl" aria-hidden="true">{{ps:'⚡',cs:'🎛️',em:'⚙️',os:'💻',java:'☕'}[id]}</div><h3 className="text-lg">{name}</h3><p className="text-xs text-slate-500">{code}. {units.length} units, {x.total} topics</p><Bar v={x.pct} c={c}/><p className="text-sm">{x.pct}% complete</p><p className="text-xs text-slate-500">{x.done} done, {x.total-x.done} pending, {x.rev} to revise</p></Link>})}</div>
const H=({children})=><h2 className="font-bold mt-6 mb-2">{children}</h2>
function Home(){const x=count(T),recent=T.filter(t=>S(t.id).last).sort((a,b)=>S(b.id).last.localeCompare(S(a.id).last)).slice(0,5),high=T.filter(t=>S(t.id).pr===PR[2])
 const next=recent.find(t=>S(t.id).st===ST[1])||T.find(t=>S(t.id).st===ST[1])||T.find(t=>S(t.id).st===ST[0])
 return <><section className="card text-center !py-10 !bg-sky-100"><div className="text-5xl" aria-hidden="true">🌈 ✏️ ⭐</div><h1 className="text-4xl sm:text-5xl mt-3 wavy">Your Study Space</h1><p className="mt-5 text-lg">A little progress every day adds up to big results.</p><p className="text-sm">{new Date().toDateString()}</p><Link className="btn mt-3" to="/subjects">Choose a subject to add notes</Link></section>
 <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-4">{[['Syllabus progress',x.pct+'%'],['Total topics',x.total],['Completed',x.done],['In progress',x.prog],['Pending revision',x.rev],['Not started',x.none]].map(([a,b])=><div className="card" key={a}><div className="text-2xl font-bold">{b}</div><div className="text-xs text-slate-500">{a}</div></div>)}</div>
 <div className="flex flex-wrap gap-2 mt-4">{next&&<Link className="btn" to={'/s/'+next.sid}>Continue studying: {next.name}</Link>}<Link className="btn" to="/revision">Start revision</Link><Link className="btn" to="/chapters">View all topics</Link></div>
 <H>Subjects</H><Cards/><H>Recently studied or revised</H>{recent.length?recent.map(t=><Topic t={t} where key={t.id}/>):<p className="text-sm text-slate-500">Start a topic and it will appear here.</p>}
 {high.length>0&&<><H>High priority</H>{high.map(t=><Topic t={t} where key={t.id}/>)}</>}</>}
function Subject(){const [id,,,c,units]=data.find(d=>d[0]===useParams().id)||data[0],s=data.find(d=>d[0]===id)
 return <><h1 className="text-2xl font-bold">{s[1]}</h1><Bar v={count(T.filter(t=>t.sid===id)).pct} c={c}/>{units.map(([title],i)=>{const l=T.filter(t=>t.sid===id&&t.u===i+1)
 return <Unit key={id+i} sid={id} u={i+1} title={title} pct={count(l).pct}>{l.map(t=><Topic t={t} key={t.id}/>)}</Unit>})}</>}
function All(){const [q,setQ]=useState(''),[f,setF]=useState('All Topics')
 const l=T.filter(t=>(t.name+t.sub).toLowerCase().includes(q.toLowerCase())&&(f==='All Topics'||S(t.id).st===f||S(t.id).pr===f))
 return <><h1 className="text-2xl font-bold mb-3">All topics</h1><div className="flex flex-wrap gap-2 mb-3"><input placeholder="Search all subjects" value={q} onChange={e=>setQ(e.target.value)}/>{['All Topics',...ST,PR[2]].map(x=><button className={'btn '+(f===x?'!bg-blue-100':'')} onClick={()=>setF(x)} key={x}>{x}</button>)}</div>
 {l.length?l.map(t=><Topic t={t} where key={t.id}/>):<p className="text-sm">No topics match. Clear the search or pick another filter.</p>}</>}
function Revision(){const n=day(),g=[['Overdue',r=>r.due&&r.due<n],['Revision today',r=>r.due===n],['Upcoming',r=>r.due>n],['Needs revision, not scheduled',r=>needs(r)&&!r.due],['Revised',r=>r.hist.length]]
 return <><h1 className="text-2xl font-bold">Revision planner</h1>{g.map(([h,f])=>{const l=T.filter(t=>f(S(t.id)));return <div key={h}><H>{h} ({l.length})</H>{l.map(t=><Topic t={t} where key={t.id}/>)}</div>})}</>}
function App(){const [all,setAll]=useState(load),[err,setErr]=useState(false)
 useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(all))}catch{setErr(true)}},[all])
 S=id=>({...blank,...all[id]});set=(id,p)=>setAll(a=>({...a,[id]:{...blank,...a[id],...p}}))
 const nav=[['/','Home'],['/subjects','Subjects'],['/chapters','All topics'],['/revision','Revision']]
 return <HashRouter><div className="min-h-screen flex flex-col"><header className="max-w-5xl w-full mx-auto px-4 pt-4 flex flex-wrap items-center gap-3 justify-between"><Link to="/" className="text-2xl font-semibold" style={{fontFamily:'Fredoka'}}>🦉 Sparkbook</Link>
 <nav className="flex flex-wrap gap-1">{nav.map(([to,l])=><NavLink end={to==='/'} key={to} to={to} className={({isActive})=>'rounded-full px-3 py-1 text-sm font-bold border-2 '+(isActive?'border-[#2b2a4c] bg-pink-200':'border-transparent')}>{l}</NavLink>)}</nav></header>
 <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-8">{err&&<p className="card text-red-600">This browser is blocking storage. Progress will not be kept after you close this page.</p>}
 <Routes><Route path="/s/:id" element={<Subject/>}/><Route path="/chapters" element={<All/>}/><Route path="/revision" element={<Revision/>}/><Route path="/subjects" element={<><h1 className="text-3xl wavy mb-6">Pick a subject</h1><Cards/></>}/><Route path="*" element={<Home/>}/></Routes></main><footer className="text-center text-sm py-6">Made for Semester 5 🌱 Syllabus 2024-25</footer></div></HashRouter>}
createRoot(document.getElementById('root')).render(<App/>)
