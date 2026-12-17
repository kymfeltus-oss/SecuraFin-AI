'use client';

import {useEffect, useRef, useState} from 'react';
import styles from '../home.module.css';

const signals = [
  {id:'intent', label:'AGENT INTENT', icon:'⌁', className:'intentLabel'},
  {id:'policy', label:'POLICY GATE', icon:'◇', className:'policyLabel'},
  {id:'audit', label:'AUDIT STREAM', icon:'≋', className:'auditLabel'},
  {id:'fingerprint', label:'CONTEXT FINGERPRINT', icon:'⌬', className:'fingerprintLabel'},
  {id:'blocked', label:'BLOCKED', icon:'⊗', className:'blockedLabel'}
];

export default function LiveGovernanceCore({runSignal, onStatusChange}) {
  const [activeSignal, setActiveSignal] = useState('policy');
  const [status, setStatus] = useState('idle');
  const [pointer, setPointer] = useState({x: 0, y: 0});
  const timerRef = useRef(null);

  useEffect(() => {
    if (!runSignal) return undefined;

    clearTimeout(timerRef.current);
    setStatus('scanning');
    onStatusChange?.('scanning');
    timerRef.current = setTimeout(() => {
      setStatus('blocked');
      onStatusChange?.('blocked');
    }, 1400);

    return () => clearTimeout(timerRef.current);
  }, [runSignal, onStatusChange]);

  return (
    <div
      className={`${styles.coreStage} ${styles[`core${status[0].toUpperCase()}${status.slice(1)}`]}`}
      onPointerLeave={() => setPointer({x: 0, y: 0})}
      onPointerMove={event => {
        const rect = event.currentTarget.getBoundingClientRect();
        setPointer({
          x: ((event.clientX - rect.left) / rect.width - .5) * 16,
          y: ((event.clientY - rect.top) / rect.height - .5) * 12
        });
      }}
      style={{'--pointer-x': `${pointer.x}px`, '--pointer-y': `${pointer.y}px`}}
      aria-label="Interactive SecuraFin-AI governance core"
    >
      <div className={styles.coreAtmosphere} />
      <div className={styles.coreGrid} />

      <div className={`${styles.coreOrbit} ${styles.orbitOne}`} />
      <div className={`${styles.coreOrbit} ${styles.orbitTwo}`} />
      <div className={`${styles.coreOrbit} ${styles.orbitThree}`} />

      <div className={styles.coreOrbitMotion}>
        <div className={styles.assetParallax}>
          <img className={styles.coreAsset} src="/visuals/governance-core-v3.webp" alt="" aria-hidden="true" />
        </div>
      </div>
      <div className={`${styles.coreEnergyRing} ${styles.energyRingPrimary}`} aria-hidden="true" />
      <div className={`${styles.coreEnergyRing} ${styles.energyRingSecondary}`} aria-hidden="true" />
      <div className={styles.corePulseRing} aria-hidden="true" />
      <div className={styles.coreScanBeam} aria-hidden="true" />

      <span className={`${styles.dataNode} ${styles.nodeA}`} />
      <span className={`${styles.dataNode} ${styles.nodeB}`} />
      <span className={`${styles.dataNode} ${styles.nodeC}`} />
      <span className={`${styles.dataNode} ${styles.nodeD}`} />

      {signals.map(signal => (
        <button
          className={`${styles.signalLabel} ${styles[signal.className]} ${activeSignal === signal.id || (status === 'blocked' && signal.id === 'blocked') ? styles.signalActive : ''}`}
          key={signal.id}
          onClick={() => setActiveSignal(signal.id)}
          type="button"
        >
          <span className={styles.signalIcon}>{signal.icon}</span>
          <span>{signal.label}</span>
        </button>
      ))}

    </div>
  );
}
