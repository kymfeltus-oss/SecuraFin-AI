export const metadata = {
  title: '45-Second Demo | SecuraFin-AI',
  description: 'Watch SecuraFin-AI deterministically block an unapproved change to a protected authentication component.'
};

export default function DemoPage() {
  return (
    <main style={{position:'fixed',inset:0,background:'#081019',overflow:'hidden'}}>
      <iframe
        src="/demo.html"
        title="SecuraFin-AI 45-second deterministic agent guardrails demo"
        style={{width:'100%',height:'100%',border:0,display:'block'}}
        allow="autoplay"
      />
      <a
        href="/"
        aria-label="Back to SecuraFin-AI home"
        style={{
          position:'fixed',
          top:18,
          left:18,
          zIndex:20,
          display:'inline-flex',
          alignItems:'center',
          justifyContent:'center',
          padding:'10px 14px',
          borderRadius:10,
          background:'rgba(8,16,25,.84)',
          color:'#dffcff',
          border:'1px solid rgba(126,244,250,.28)',
          textDecoration:'none',
          fontWeight:800,
          fontSize:14,
          backdropFilter:'blur(10px)',
          boxShadow:'0 10px 26px rgba(0,0,0,.28)'
        }}
      >
        ← Back to SecuraFin-AI
      </a>
    </main>
  );
}
