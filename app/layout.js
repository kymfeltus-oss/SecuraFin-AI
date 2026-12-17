import SiteAnalytics from './components/SiteAnalytics';

export const metadata={title:'SecuraFin-AI | Project Memory API',description:'Versioned, logic-first project intelligence'};
export default function Layout({children}){return <html lang="en"><body style={{margin:0,background:'#03070c',color:'#effcff',fontFamily:'Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif',lineHeight:1.6}}><SiteAnalytics />{children}</body></html>}
