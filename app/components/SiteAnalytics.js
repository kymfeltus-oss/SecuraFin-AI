'use client';

import {useEffect,useRef} from 'react';
import {usePathname} from 'next/navigation';

function fallbackId(){
  return `00000000-0000-4000-8000-${Math.random().toString(16).slice(2).padEnd(12,'0').slice(0,12)}`;
}

function storedId(storage,key){
  try{
    const existing=storage.getItem(key);
    if(existing)return existing;
    const value=globalThis.crypto?.randomUUID?.()??fallbackId();
    storage.setItem(key,value);
    return value;
  }catch{return globalThis.crypto?.randomUUID?.()??fallbackId();}
}

function send(eventName,path,visitorId,sessionId){
  const payload=JSON.stringify({event_name:eventName,path,visitor_id:visitorId,session_id:sessionId});
  const blob=new Blob([payload],{type:'application/json'});
  if(navigator.sendBeacon){navigator.sendBeacon('/api/analytics/collect',blob);return;}
  fetch('/api/analytics/collect',{method:'POST',headers:{'Content-Type':'application/json'},body:payload,keepalive:true}).catch(()=>{});
}

export default function SiteAnalytics(){
  const pathname=usePathname();
  const currentPath=useRef(pathname||'/');
  const trackedPath=useRef('');

  useEffect(()=>{currentPath.current=pathname||'/';},[pathname]);

  useEffect(()=>{
    if(!pathname||pathname.startsWith('/admin')||pathname.startsWith('/api')||pathname.startsWith('/_next'))return;
    if(navigator.doNotTrack==='1'||window.doNotTrack==='1')return;
    if(trackedPath.current===pathname)return;
    trackedPath.current=pathname;
    const visitorId=storedId(window.localStorage,'sf_visitor_id');
    const sessionId=storedId(window.sessionStorage,'sf_session_id');
    send('page_view',pathname,visitorId,sessionId);
  },[pathname]);

  useEffect(()=>{
    if(navigator.doNotTrack==='1'||window.doNotTrack==='1')return undefined;
    const visitorId=storedId(window.localStorage,'sf_visitor_id');
    const sessionId=storedId(window.sessionStorage,'sf_session_id');
    function handleClick(event){
      const target=event.target.closest?.('[data-analytics]');
      const eventName=target?.getAttribute('data-analytics');
      if(!eventName)return;
      send(eventName,currentPath.current,visitorId,sessionId);
    }
    document.addEventListener('click',handleClick,{passive:true});
    return ()=>document.removeEventListener('click',handleClick);
  },[]);

  return null;
}
