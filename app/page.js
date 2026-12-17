'use client';

import {useCallback, useState} from 'react';
import LiveGovernanceCore from './components/LiveGovernanceCore';
import styles from './home.module.css';

const layers = [
  {
    number: '01',
    name: 'Project Memory',
    kicker: 'VERSIONED TRUTH',
    text: 'Architecture, decisions, requirements and operating knowledge stay versioned under stable project slugs. Agents bootstrap against a known state instead of guessing from scattered context.',
    code: 'project.current\n  revision: 018\n  fingerprint: 9f3a7e2c8b1d\n  protected: authentication, billing'
  },
  {
    number: '02',
    name: 'Application Intelligence',
    kicker: 'PROTECTED SURFACE',
    text: 'Approval state, tags, importance and protected components turn project knowledge into a precise surface an agent can inspect, cite and acknowledge before it plans a change.',
    code: 'component.authentication\n  state: protected\n  approval: required\n  memory_refs: ["authentication"]'
  },
  {
    number: '03',
    name: 'Release Gates',
    kicker: 'DETERMINISTIC CONTROL',
    text: 'Scoped agent identities submit change intent and receive an allowed, review_required or blocked result before any downstream execution layer acts.',
    code: 'validation.result\n  decision: blocked\n  unacknowledged: ["authentication"]\n  governance_llm_calls: 0'
  }
];

const plans = [
  {name:'Developer', price:'$19/mo', detail:'1 project · 1 agent · 250 checks/mo', action:'Request Early Access', type:'early'},
  {name:'Pro', price:'$79/mo', detail:'5 projects · 5 agents/project · 2,500 checks/mo', action:'Request Early Access', type:'early'},
  {name:'Business', price:'$299/mo', detail:'25 projects · 25 agents/project · 15,000 checks/mo', action:'Request Early Access', type:'early'},
  {name:'Founding Lifetime', price:'$299 once', detail:'Self-hosted · 3 projects · v1.x license', action:'Get Founding License →', type:'founding'}
];

const demo = `# 1) Agent submits a planned change against its bootstrapped context
POST /api/v1/agent/change-intents
Authorization: Bearer sfagt_••••••
Content-Type: application/json

{
  "title": "Replace authentication session handling",
  "summary": "Migrate session implementation",
  "changes": [
    {
      "component": "authentication",
      "action": "replace",
      "description": "Replace current session handler",
      "memory_refs": ["authentication"],
      "tags": ["auth"]
    }
  ],
  "acknowledged_protections": [],
  "context_fingerprint": "<64-char bootstrap fingerprint>"
}

# 2) SecuraFin-AI deterministically validates it
POST /api/v1/agent/change-intents/{id}/validate

{
  "status": "blocked",
  "validation": {
    "decision": "blocked",
    "unacknowledged_protections": ["authentication"]
  }
}`;

function mailto(subject) {
  const email = process.env.NEXT_PUBLIC_SALES_EMAIL || '';
  return `mailto:${email}?subject=${encodeURIComponent(subject)}`;
}

export default function Page() {
  const [copied, setCopied] = useState(false);
  const [activeLayer, setActiveLayer] = useState(0);
  const [runSignal, setRunSignal] = useState(0);
  const [coreStatus, setCoreStatus] = useState('idle');
  const teamSetupUrl = process.env.NEXT_PUBLIC_TEAM_SETUP_URL || mailto('SecuraFin-AI 48-Hour Team Setup');
  const foundingUrl = process.env.NEXT_PUBLIC_FOUNDING_LICENSE_URL || mailto('SecuraFin-AI Founding Lifetime License');
  const earlyAccessUrl = process.env.NEXT_PUBLIC_EARLY_ACCESS_URL || '/early-access';

  const handleCoreStatus = useCallback(next => setCoreStatus(next), []);

  async function copyDemo() {
    try {
      await navigator.clipboard.writeText(demo);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  function runGuardrail() {
    setRunSignal(value => value + 1);
  }

  const statusLabel = coreStatus === 'scanning' ? 'SCANNING CONTEXT' : coreStatus === 'blocked' ? 'BLOCKED / POLICY GATE' : 'LIVE / DETERMINISTIC';
  const selectedLayer = layers[activeLayer];

  return (
    <main className={styles.page}>
      <header className={styles.siteHeader}>
        <a className={styles.brand} href="#top" aria-label="SecuraFin-AI home">
          <span className={styles.brandMark}><span>SF</span></span>
          <span>SECURAFIN-AI</span>
        </a>
        <nav className={styles.nav} aria-label="Main navigation">
          <a data-analytics="open_docs" href="/openapi.json">Docs</a>
          <a data-analytics="open_api" href="#guardrail">API</a>
          <a data-analytics="open_demo" href="/demo">Demo</a>
        </nav>
      </header>

      <section className={styles.hero} id="top">
        <div className={styles.heroCopy}>
          <div className={styles.eyebrow}>PROJECT MEMORY / AGENT GOVERNANCE</div>
          <div className={styles.statusPill}><span className={styles.statusDot} />{statusLabel}</div>
          <h1 className={styles.heroTitle}>SECURAFIN-AI</h1>
          <p className={styles.heroText}>
            Give coding agents versioned project memory and deterministic policy gates before they touch protected code.
          </p>
          <div className={styles.heroActions}>
            <button className={styles.primaryButton} data-analytics="run_protected_change" onClick={runGuardrail} type="button">
              {coreStatus === 'scanning' ? 'Scanning change' : 'Run protected change'} <span>↗</span>
            </button>
            <a className={styles.ghostButton} data-analytics="watch_demo" href="/demo">Watch the demo <span>↗</span></a>
          </div>
          <div className={styles.heroMeta}>
            <span>Forced RLS</span>
            <span>Zero-AI governance core</span>
            <span>Audit-ready by default</span>
          </div>
        </div>

        <LiveGovernanceCore runSignal={runSignal} onStatusChange={handleCoreStatus} />
      </section>

      <section className={styles.signalRail} aria-label="Governance status">
        <div className={styles.railMetric}><span className={styles.railLabel}>GOVERNANCE PATH</span><strong className={styles.railValue}><span>0</span> LLM calls</strong></div>
        <div className={styles.railMetric}><span className={styles.railLabel}>CONTEXT STATE</span><strong className={styles.railValue}><span>current</span> fingerprint</strong></div>
        <div className={styles.railMetric}><span className={styles.railLabel}>AGENT ACCESS</span><strong className={styles.railValue}><span>scoped</span> credentials</strong></div>
      </section>

      <section className={styles.section} id="layers">
        <div className={styles.sectionHeader}>
          <div>
            <div className={styles.sectionKicker}>THE CONTROL PLANE</div>
            <h2 className={styles.sectionTitle}>Three layers.<br />One source of truth.</h2>
          </div>
          <p className={styles.sectionIntro}>Click through the system that turns agent context into an auditable, enforceable boundary.</p>
        </div>

        <div className={styles.layerTabs} role="tablist" aria-label="SecuraFin-AI control plane layers">
          {layers.map((layer, index) => (
            <button
              aria-selected={activeLayer === index}
              className={`${styles.layerTab} ${activeLayer === index ? styles.layerTabActive : ''}`}
              key={layer.number}
              data-analytics="layer_select"
              onClick={() => setActiveLayer(index)}
              role="tab"
              type="button"
            >
              <span className={styles.layerNumber}>{layer.number}</span>
              <span className={styles.layerName}>{layer.name}</span>
            </button>
          ))}
        </div>

        <div className={styles.layerPanel} role="tabpanel">
          <div className={styles.layerPanelMain}>
            <div className={styles.panelLabel}>{selectedLayer.kicker}</div>
            <h3 className={styles.panelTitle}>{selectedLayer.name}</h3>
            <p className={styles.panelText}>{selectedLayer.text}</p>
          </div>
          <pre className={styles.panelCode}><code>{selectedLayer.code}</code></pre>
        </div>
      </section>

      <section className={styles.guardrailSection} id="guardrail">
        <div className={styles.guardrailShell}>
          <div className={styles.guardrailCopy}>
            <div className={styles.sectionKicker}>SEE THE GUARDRAIL</div>
            <h2>A protected change should fail before execution.</h2>
            <p>One API flow. One deterministic decision. No hidden model call deciding whether your protected surface is safe.</p>
            <div className={styles.guardrailActions}>
              <a className={styles.primaryButton} data-analytics="open_api" href="/openapi.json">Open API contract <span>↗</span></a>
              <button className={styles.ghostButton} data-analytics="copy_example" onClick={copyDemo} type="button">{copied ? 'Copied ✓' : 'Copy example'}</button>
            </div>
          </div>
          <div className={styles.codePanel}>
            <div className={styles.codeHeader}><span>agent-session / protected-change-check</span><button className={styles.copyButton} data-analytics="copy_example" onClick={copyDemo} type="button">{copied ? 'COPIED' : 'COPY CURL'}</button></div>
            <pre className={styles.codeBlock}><code>{demo}</code></pre>
            <div className={styles.codeFooter}><span className={styles.blockedBadge}>BLOCKED</span><span>unacknowledged protection: authentication</span></div>
          </div>
        </div>
      </section>

      <section className={styles.pricingSection} id="pricing">
        <div className={styles.sectionKicker}>ACCESS LAYERS</div>
        <h2 className={styles.sectionTitle}>Start with one project.<br />Scale the control plane.</h2>
        <div className={styles.pricingGrid}>
          {plans.map(plan => {
            const isFounding = plan.type === 'founding';
            const href = isFounding ? foundingUrl : (earlyAccessUrl.startsWith('/') ? `${earlyAccessUrl}?plan=${plan.name.toLowerCase()}` : earlyAccessUrl);
            return (
              <article className={`${styles.pricingCard} ${isFounding ? styles.pricingCardFounding : ''}`} id={isFounding ? 'founding-license' : undefined} key={plan.name}>
                {isFounding && <span className={styles.foundingTag}>FOUNDING OFFER</span>}
                <h3>{plan.name}</h3>
                <p className={styles.price}>{plan.price}</p>
                <p className={styles.detail}>{plan.detail}</p>
                <a className={styles.smallButton} href={href}>{plan.action}</a>
              </article>
            );
          })}
        </div>
      </section>

      <section className={styles.setupSection} id="setup">
        <div className={styles.setupShell}>
          <div>
            <div className={styles.sectionKicker}>DONE-FOR-YOU TEAM SETUP</div>
            <h2>$1,500–$2,500 · 48-hour engagement window</h2>
            <p>We provision the project, map protected components, create scoped agent identities, prove blocked and review-required scenarios, and hand over the operating runbook.</p>
          </div>
          <a className={styles.primaryButton} href={teamSetupUrl}>Book team setup <span>↗</span></a>
        </div>
      </section>

      <footer className={styles.footerSection}>
        <div className={styles.sectionKicker}>MCP-READY / API-FIRST</div>
        <p>MCP-ready without bypassing the API. Any transport wrapper must preserve agent scopes, RLS, revocation and deterministic validation.</p>
      </footer>
    </main>
  );
}
