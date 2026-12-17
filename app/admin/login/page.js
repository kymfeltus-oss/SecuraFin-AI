'use client';

import {useState} from 'react';
import styles from '../admin.module.css';

export default function AdminLoginPage(){
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [status,setStatus]=useState('idle');
  const [error,setError]=useState('');

  async function submit(event){
    event.preventDefault();
    setStatus('sending');
    setError('');
    try{
      const response=await fetch('/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});
      const body=await response.json();
      if(!response.ok)throw new Error(body.error||'Unable to sign in.');
      window.location.assign('/admin/analytics');
    }catch(nextError){
      setStatus('idle');
      setError(nextError.message||'Unable to sign in.');
    }
  }

  return (
    <main className={`${styles.shell} ${styles.loginShell}`}>
      <section className={styles.loginCard}>
        <a className={styles.brand} href="/" aria-label="SecuraFin-AI home">
          <span className={styles.brandMark}><span>SF</span></span>
          <span>SECURAFIN-AI</span>
        </a>
        <div className={styles.eyebrow}>PRIVATE CONTROL PLANE</div>
        <h1 className={styles.loginTitle}>Administrator sign in.</h1>
        <p className={styles.loginText}>Access private traffic, conversion and website activity analytics.</p>
        <form className={styles.loginForm} onSubmit={submit}>
          <label className={styles.field}>Administrator email<input autoComplete="username" type="email" value={email} onChange={event=>setEmail(event.target.value)} required /></label>
          <label className={styles.field}>Password<input autoComplete="current-password" type="password" value={password} onChange={event=>setPassword(event.target.value)} required /></label>
          {error&&<p className={styles.error}>{error}</p>}
          <button className={styles.submit} disabled={status==='sending'} type="submit">{status==='sending'?'Authenticating…':'Enter analytics'}</button>
        </form>
        <p className={styles.loginFoot}>Analytics is first-party and privacy-conscious. The tracker does not store IP addresses, form contents, API keys or request bodies.</p>
      </section>
    </main>
  );
}
