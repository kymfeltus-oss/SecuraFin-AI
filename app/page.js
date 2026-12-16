'use client';

import {useState} from 'react';

const phases = [
  {
    n: '01',
    title: 'Persistent Project Memory',
    text: 'Versioned project truth under stable slugs: architecture, decisions, requirements and operating knowledge with immutable revisions, archive/restore and audit evidence.'
  },
  {
    n: '02',
    title: 'Application Intelligence',
    text: 'Approval state, tags, importance, protected components and deterministic context fingerprints turn project knowledge into an authoritative control layer.'
  },
  {
    n: '03',
    title: 'Agent Governance & Release Gates',
    text: 'Scoped agent identities bootstrap approved context, submit change intents and receive deterministic allowed, review_required or blocked decisions before downstream execution.'
  }
];

const plans = [
  {name:'Developer', price:'$19/mo', detail:'1 project · 1 agent · 250 checks/mo', action:'Request Early Access', type:'early'},
  {name:'Pro', price:'$79/mo', detail:'5 projects · 5 agents/project · 2,500 checks/mo', action:'Request Early Access', type:'early'},
  {name:'Business', price:'$299/mo', detail:'25 projects · 25 agents/project · 15,000 checks/mo', action:'Request Early Access', type:'early'},
  {name:'Founding Lifetime', price:'$299 once', detail:'Self-hosted · 3 projects · v1.x license', action:'Get Founding License →', type:'founding'}
];

const card = {
  border: '1px solid #dbe5e8',
  borderRadius: 16,
  padding: 22,
  background: '#fff'
};

const primaryButton = {
  display:'inline-flex',
  alignItems:'center',
  justifyContent:'center',
  background:'#087e8b',
  color:'#fff',
  padding:'12px 18px',
  borderRadius:10,
  fontWeight:800,
  textDecoration:'none',
  border:'1px solid #087e8b'
};

const secondaryButton = {
  ...primaryButton,
  background:'#fff',
  color:'#172336',
  border:'1px solid #9fb3ba'
};

const demoButton = {
  ...primaryButton,
  background:'linear-gradient(135deg,#087e8b 0%,#0ba6b5 100%)',
  border:'1px solid #0ba6b5',
  padding:'14px 22px',
  fontSize:16,
  boxShadow:'0 10px 28px rgba(8,126,139,.28)'
};

const badge = {
  display:'inline-flex',
  alignItems:'center',
  width:'fit-content',
  padding:'5px 9px',
  borderRadius:999,
  background:'#e8f6f7',
  color:'#087e8b',
  fontSize:11,
  lineHeight:1,
  fontWeight:900,
  letterSpacing:1.1
};

const demo = `# 1) Agent submits a planned change against its bootstrapped context\nPOST /api/v1/agent/change-intents\nAuthorization: Bearer sfagt_••••••\nContent-Type: application/json\n\n{\n  "title": "Replace authentication session handling",\n  "summary": "Migrate session implementation",\n  "changes": [\n    {\n      "component": "authentication",\n      "action": "replace",\n      "description": "Replace current session handler",\n      "memory_refs": ["authentication"],\n      "tags": ["auth"]\n    }\n  ],\n  "acknowledged_protections": [],\n  "context_fingerprint": "<64-char bootstrap fingerprint>"\n}\n\n# 2) SecuraFin-AI deterministically validates it\nPOST /api/v1/agent/change-intents/{id}/validate\n\n{\n  "status": "blocked",\n  "validation": {\n    "decision": "blocked",\n    "unacknowledged_protections": ["authentication"]\n  }\n}`;

function mailto(subject) {
  const email = process.env.NEXT_PUBLIC_SALES_EMAIL || '';
  return `mailto:${email}?subject=${encodeURIComponent(subject)}`;
}

export default function Page() {
  const [copied,setCopied] = useState(false);
  const teamSetupUrl = process.env.NEXT_PUBLIC_TEAM_SETUP_URL || mailto('SecuraFin-AI 48-Hour Team Setup');
  const foundingUrl = process.env.NEXT_PUBLIC_FOUNDING_LICENSE_URL || mailto('SecuraFin-AI Founding Lifetime License');
  const earlyAccessUrl = process.env.NEXT_PUBLIC_EARLY_ACCESS_URL || '/early-access';

  async function copyDemo(){
    try {
      await navigator.clipboard.writeText(demo);
      setCopied(true);
      setTimeout(()=>setCopied(false),1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <main style={{maxWidth:1040,margin:'0 auto',padding:'24px 20px 56px'}}>
      <section style={{padding:'24px 0 38px'}}>
        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          <span style={badge}>v0.3.0 RELEASE SCOPE</span>
          <span style={{...badge,background:'#f1f4f6',color:'#536274'}}>ZERO-AI GOVERNANCE CORE</span>
        </div>
        <p style={{color:'#087e8b',fontWeight:800,letterSpacing:2,fontSize:13,marginTop:18}}>
          SECURAFIN-AI / PROJECT MEMORY + AGENT GOVERNANCE
        </p>
        <h1 style={{fontSize:'clamp(38px,7vw,66px)',lineHeight:1.03,letterSpacing:-2.4,margin:'16px 0 22px'}}>
          Give coding agents memory you can audit — and guardrails they cannot hallucinate around.
        </h1>
        <p style={{fontSize:20,maxWidth:790,color:'#46566a'}}>
          SecuraFin-AI stores your approved architecture, rules, protected components and decisions as versioned project intelligence. Agents bootstrap against that exact state, declare what they intend to change, and receive deterministic change validation before any downstream execution layer acts.
        </p>
        <div style={{display:'flex',gap:12,flexWrap:'wrap',marginTop:28}}>
          <a href="/demo" style={demoButton}>▶ Watch 45-Second Demo</a>
          <a href={teamSetupUrl} style={primaryButton}>Book a 48-Hour Team Setup →</a>
          <a href="/openapi.json" style={secondaryButton}>View OpenAPI contract</a>
          <a href="/api/health" style={{...secondaryButton,color:'#087e8b'}}>Check service readiness</a>
        </div>
        <p style={{marginTop:22,fontSize:14,color:'#627284'}}>
          Next.js + PostgreSQL · Forced RLS · Separate project and agent credentials · No LLM dependency in the governance engine
        </p>
      </section>

      <section style={{margin:'26px 0 30px'}}>
        <h2 style={{fontSize:32,letterSpacing:-1}}>Three layers. One deterministic control plane.</h2>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(230px,1fr))',gap:14}}>
          {phases.map(p => (
            <article key={p.n} style={card}>
              <p style={{color:'#087e8b',fontWeight:800,letterSpacing:1.5}}>{p.n}</p>
              <h3 style={{fontSize:22,margin:'8px 0'}}>{p.title}</h3>
              <p style={{color:'#536274'}}>{p.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section style={{...card,background:'#0c1724',color:'#fff',margin:'0 0 50px',overflow:'hidden'}}>
        <div style={{display:'flex',justifyContent:'space-between',gap:14,alignItems:'center',flexWrap:'wrap',marginBottom:14}}>
          <div>
            <p style={{color:'#65d8df',fontWeight:900,letterSpacing:1.5,margin:'0 0 6px'}}>SEE THE GUARDRAIL</p>
            <h2 style={{fontSize:28,margin:0}}>A protected change can be blocked before execution.</h2>
          </div>
          <div style={{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap'}}>
            <a href="/demo" style={{...demoButton,background:'#65d8df',borderColor:'#65d8df',color:'#102233',boxShadow:'0 10px 28px rgba(101,216,223,.18)'}}>
              ▶ Watch the Demo
            </a>
            <button onClick={copyDemo} type="button" style={{...secondaryButton,cursor:'pointer',background:'#15263a',color:'#dce8ee',borderColor:'#3e556c'}}>
              {copied ? 'Copied ✓' : 'Copy example'}
            </button>
          </div>
        </div>
        <pre style={{margin:0,padding:18,borderRadius:12,background:'#07101a',overflowX:'auto',fontSize:13,lineHeight:1.55,color:'#d9e7ed',border:'1px solid #24384a'}}><code>{demo}</code></pre>
        <p style={{fontSize:12,color:'#93a8b5',margin:'12px 0 0'}}>
          Example follows the v0.3.0 API flow: submit a change intent, then call its validation endpoint for the deterministic decision.
        </p>
      </section>

      <section style={{...card,background:'#f4f8f9',margin:'0 0 50px'}}>
        <p style={{color:'#087e8b',fontWeight:800,letterSpacing:1.5}}>WHY NOT VECTOR-ONLY MEMORY?</p>
        <h2 style={{fontSize:30,margin:'8px 0'}}>Retrieval is not governance.</h2>
        <p style={{fontSize:18,color:'#46566a'}}>
          Similarity search can find relevant context. It does not prove which version is approved, whether this agent may see it, whether project state changed after planning, or whether a protected component requires review. SecuraFin-AI makes those controls explicit and deterministic.
        </p>
      </section>

      <section id="pricing" style={{margin:'0 0 50px'}}>
        <p style={{color:'#087e8b',fontWeight:800,letterSpacing:1.5}}>PRICING</p>
        <h2 style={{fontSize:32,margin:'8px 0 18px'}}>Start with one project. Scale the control plane with the team.</h2>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:12}}>
          {plans.map(plan => {
            const isFounding = plan.type === 'founding';
            const href = isFounding ? foundingUrl : (earlyAccessUrl.startsWith('/') ? `${earlyAccessUrl}?plan=${plan.name.toLowerCase()}` : earlyAccessUrl);
            return (
              <article key={plan.name} id={isFounding ? 'founding-license' : undefined} style={{...card,display:'flex',flexDirection:'column',minHeight:240,borderColor:isFounding?'#86c9ce':'#dbe5e8'}}>
                {isFounding && <span style={{...badge,marginBottom:12}}>FOUNDING OFFER</span>}
                <h3 style={{margin:'0 0 6px'}}>{plan.name}</h3>
                <p style={{fontSize:26,fontWeight:800,margin:'0 0 8px'}}>{plan.price}</p>
                <p style={{fontSize:14,color:'#58697a',flex:1}}>{plan.detail}</p>
                <a href={href} style={isFounding ? primaryButton : secondaryButton}>{plan.action}</a>
              </article>
            );
          })}
        </div>
        <div style={{display:'flex',gap:8,alignItems:'flex-start',flexWrap:'wrap',marginTop:14}}>
          <span style={badge}>v0.3.0 RELEASE SCOPE</span>
          <p style={{fontSize:13,color:'#6b7989',margin:'3px 0 0',maxWidth:820}}>
            Founding Lifetime is a self-hosted software license, not lifetime hosted infrastructure. Subscription limits are commercial entitlements and are not yet enforced by v0.3.0 billing middleware.
          </p>
        </div>
      </section>

      <section id="done-for-you" style={{...card,background:'#172336',color:'#fff',marginBottom:40}}>
        <p style={{color:'#65d8df',fontWeight:800,letterSpacing:1.5}}>DONE-FOR-YOU TEAM SETUP</p>
        <h2 style={{fontSize:32,margin:'8px 0'}}>$1,500–$2,500 · 48-hour engagement window</h2>
        <p style={{color:'#d9e2e8',fontSize:18,maxWidth:850}}>
          We provision the project, structure approved project intelligence, map protected components, create scoped agent identities, prove blocked and review-required change scenarios, and hand over the operating runbook.
        </p>
        <a href={teamSetupUrl} style={{...primaryButton,background:'#65d8df',borderColor:'#65d8df',color:'#102233',marginTop:8}}>
          Book a 48-Hour Team Setup →
        </a>
      </section>

      <section style={{marginBottom:30}}>
        <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:12}}>
          <span style={badge}>MCP-READY</span>
          <span style={{...badge,background:'#fff7e8',color:'#8a5a00'}}>ADAPTER CONTRACT</span>
        </div>
        <h2 style={{fontSize:30,marginTop:0}}>MCP-ready, without bypassing the API.</h2>
        <p style={{color:'#536274'}}>
          Phase 3 publishes an authenticated MCP tool manifest for bootstrap and change-intent operations. The v0.3 manifest is an adapter contract, not an MCP transport. When a transport wrapper is used, it must call the same authoritative HTTP API and preserve agent scopes, RLS, revocation and deterministic validation.
        </p>
      </section>
    </main>
  );
}
