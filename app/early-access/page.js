'use client';

import {Suspense,useMemo,useState} from 'react';
import {useSearchParams} from 'next/navigation';

const inputStyle = {
  width:'100%',boxSizing:'border-box',padding:'12px 13px',border:'1px solid #bdcbd0',borderRadius:10,
  fontSize:15,background:'#fff',color:'#172336',outline:'none'
};
const labelStyle = {display:'grid',gap:7,fontWeight:750,color:'#263649'};
const buttonStyle = {
  border:0,borderRadius:10,padding:'13px 18px',background:'#087e8b',color:'#fff',fontWeight:850,
  fontSize:16,cursor:'pointer'
};

const planNames = {developer:'Developer — $19/mo',pro:'Pro — $79/mo',business:'Business — $299/mo',founding:'Founding Lifetime — $299 once',unsure:'Not sure yet'};
const tools = [['codex','Codex'],['claude-code','Claude Code'],['cursor','Cursor'],['copilot','GitHub Copilot'],['other','Other']];

export default function EarlyAccessPage(){
  return (
    <Suspense fallback={<main style={{maxWidth:760,margin:'0 auto',padding:'44px 20px 72px'}}>Loading early access…</main>}>
      <EarlyAccessForm />
    </Suspense>
  );
}

function EarlyAccessForm(){
  const params = useSearchParams();
  const requested = (params.get('plan') || '').toLowerCase();
  const initialPlan = Object.hasOwn(planNames, requested) ? requested : 'unsure';
  const [form,setForm] = useState({name:'',email:'',company:'',role:'',plan:initialPlan,ai_tools:[],project_summary:'',repo_url:'',website:''});
  const [status,setStatus] = useState('idle');
  const [message,setMessage] = useState('');
  const selectedPlan = useMemo(()=>planNames[form.plan] || planNames.unsure,[form.plan]);

  function update(name,value){setForm(v=>({...v,[name]:value}));}
  function toggleTool(value){setForm(v=>({...v,ai_tools:v.ai_tools.includes(value)?v.ai_tools.filter(x=>x!==value):[...v.ai_tools,value]}));}

  async function submit(e){
    e.preventDefault(); setStatus('sending'); setMessage('');
    try{
      const res = await fetch('/api/early-access',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(form)});
      const data = await res.json();
      if(!res.ok || !data.ok) throw new Error(data.error || 'Unable to submit.');
      setStatus('done');
    }catch(err){setStatus('error');setMessage(err.message || 'Unable to submit.');}
  }

  if(status==='done') return <main style={{maxWidth:760,margin:'0 auto',padding:'72px 20px'}}>
    <div style={{border:'1px solid #b9dadd',borderRadius:18,padding:32,background:'#f3fbfb'}}>
      <p style={{color:'#087e8b',fontWeight:900,letterSpacing:1.5}}>REQUEST RECEIVED</p>
      <h1 style={{fontSize:38,margin:'10px 0'}}>You’re on the SecuraFin-AI early-access list.</h1>
      <p style={{fontSize:18,color:'#46566a'}}>You selected <strong>{selectedPlan}</strong>. We’ll use the information you submitted to determine the right onboarding path.</p>
      <div style={{display:'flex',gap:12,flexWrap:'wrap',marginTop:24}}>
        <a href="/" style={{...buttonStyle,textDecoration:'none',display:'inline-flex'}}>Return home</a>
        <a href={process.env.NEXT_PUBLIC_TEAM_SETUP_URL || '/'} style={{...buttonStyle,background:'#fff',color:'#172336',border:'1px solid #9fb3ba',textDecoration:'none',display:'inline-flex'}}>Need it now? Book Team Setup</a>
      </div>
    </div>
  </main>;

  return <main style={{maxWidth:760,margin:'0 auto',padding:'44px 20px 72px'}}>
    <a href="/" style={{color:'#087e8b',textDecoration:'none',fontWeight:800}}>← SecuraFin-AI</a>
    <p style={{color:'#087e8b',fontWeight:900,letterSpacing:1.5,marginTop:34}}>EARLY ACCESS</p>
    <h1 style={{fontSize:'clamp(36px,7vw,54px)',lineHeight:1.05,letterSpacing:-1.8,margin:'10px 0 14px'}}>Tell us what you’re building.</h1>
    <p style={{fontSize:18,color:'#536274',marginBottom:30}}>This takes about two minutes. No payment is required. We’ll use your answers to qualify the right SecuraFin-AI plan and onboarding path.</p>

    <form data-analytics="early_access_submit" onSubmit={submit} style={{display:'grid',gap:20,border:'1px solid #dbe5e8',borderRadius:18,padding:24,background:'#fff'}}>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:16}}>
        <label style={labelStyle}>Name *<input style={inputStyle} value={form.name} onChange={e=>update('name',e.target.value)} required /></label>
        <label style={labelStyle}>Email *<input style={inputStyle} type="email" value={form.email} onChange={e=>update('email',e.target.value)} required /></label>
        <label style={labelStyle}>Company / project<input style={inputStyle} value={form.company} onChange={e=>update('company',e.target.value)} /></label>
        <label style={labelStyle}>Your role<input style={inputStyle} value={form.role} onChange={e=>update('role',e.target.value)} placeholder="Founder, developer, CTO…" /></label>
      </div>

      <label style={labelStyle}>Which plan are you interested in? *
        <select style={inputStyle} value={form.plan} onChange={e=>update('plan',e.target.value)}>
          {Object.entries(planNames).map(([value,name])=><option value={value} key={value}>{name}</option>)}
        </select>
      </label>

      <fieldset style={{border:'1px solid #dbe5e8',borderRadius:12,padding:16}}>
        <legend style={{fontWeight:800,padding:'0 6px'}}>Which AI coding tools do you use?</legend>
        <div style={{display:'flex',gap:14,flexWrap:'wrap'}}>
          {tools.map(([value,name])=><label key={value} style={{display:'flex',gap:7,alignItems:'center'}}><input type="checkbox" checked={form.ai_tools.includes(value)} onChange={()=>toggleTool(value)} /> {name}</label>)}
        </div>
      </fieldset>

      <label style={labelStyle}>What are you building, and what problem do you want SecuraFin-AI to solve? *
        <textarea style={{...inputStyle,minHeight:130,resize:'vertical'}} value={form.project_summary} onChange={e=>update('project_summary',e.target.value)} required minLength={10} />
      </label>

      <label style={labelStyle}>Repository URL <span style={{fontWeight:500,color:'#6c7a89'}}>(optional)</span>
        <input style={inputStyle} type="url" value={form.repo_url} onChange={e=>update('repo_url',e.target.value)} placeholder="https://github.com/…" />
      </label>

      <input aria-hidden="true" tabIndex={-1} autoComplete="off" value={form.website} onChange={e=>update('website',e.target.value)} style={{position:'absolute',left:'-10000px',height:1,width:1,opacity:0}} />

      {status==='error' && <p style={{margin:0,color:'#a12626',fontWeight:700}}>{message}</p>}
      <button type="submit" disabled={status==='sending'} style={{...buttonStyle,opacity:status==='sending'?0.65:1}}>{status==='sending'?'Submitting…':'Request Early Access →'}</button>
      <p style={{fontSize:12,color:'#6b7989',margin:0}}>By submitting, you’re asking SecuraFin-AI to contact you about product access and onboarding. Do not submit passwords, API keys, or other secrets.</p>
    </form>
  </main>;
}
