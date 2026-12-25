import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity, ArrowDownToLine, ArrowRight, BarChart3, Bookmark, Check, ChevronDown,
  CircleHelp, Clapperboard, Clock3, Copy, Download, FileText, Filter, Gauge,
  Hash, History, LayoutDashboard, Lightbulb, Link2, Menu, MessageSquareText,
  Play, Plus, Search, Settings, ShieldCheck, Sparkles, Target, TrendingUp,
  WandSparkles, X, Youtube, Zap
} from 'lucide-react';
import './style.css';

const rawConfiguredApi = String(import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const configuredApi = rawConfiguredApi ? (rawConfiguredApi.startsWith('http') ? rawConfiguredApi : 'https://' + rawConfiguredApi) : '';
const DEFAULT_API = configuredApi ? (configuredApi.endsWith('/api') ? configuredApi : configuredApi + '/api') : (window.location.hostname.endsWith('github.io') ? '' : '/api');
const NAV = [
  { group: 'WORKSPACE', items: [
    ['Overview', LayoutDashboard], ['SEO Studio', Sparkles], ['Keyword Lab', Search],
    ['Title Generator', WandSparkles], ['Description Builder', FileText],
    ['Tags & Hashtags', Hash], ['Channel Audit', BarChart3], ['Competitor Compare', TrendingUp], ['Channel Planner', Clapperboard]
  ]},
  { group: 'LIBRARY', items: [['Saved Work', Bookmark], ['History', History]] },
  { group: 'PREFERENCES', items: [['Settings', Settings], ['Help & Guide', CircleHelp]] }
];
const SAMPLE_TOPIC = '';

function readStore(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch { return fallback; }
}
function slugWords(value) {
  return String(value || '').trim().split(/\s+/).filter(Boolean);
}
function buildDemo(topic, format, style, tool) {
  const clean = topic.trim() || 'Your YouTube video topic';
  const words = slugWords(clean);
  const short = words.slice(0, 8).join(' ');
  const titleOptions = [
    `${short}: Complete Guide and Key Takeaways`,
    `What You Should Know About ${short}`,
    `${short} Explained: Tips, Examples and Details`,
    `I Explored ${short} — Here's What I Learned`,
    `A Beginner-Friendly Guide to ${short}`
  ];
  const keywords = [...new Set([clean, `${clean} guide`, `${clean} tutorial`, `${clean} explained`, `${clean} review`, `${clean} for beginners`, ...words.slice(0, 4)])];
  if (tool === 'Keyword Lab') return {
    'Primary keyword': clean, 'Keyword ideas': keywords.concat([`${clean} tips`, `${clean} examples`, `${clean} step by step`]),
    'Long-tail keywords': [`how to understand ${clean}`, `${clean} for beginners`, `best ${clean} tips`, `${clean} complete guide`],
    'Search intent': ['Informational', 'Educational', 'Commercial research'],
    'Content angles': ['Beginner-friendly explanation', 'Step-by-step tutorial', 'Common mistakes and solutions', 'Practical examples and takeaways']
  };
  if (tool === 'Title Generator') return { 'Title options': titleOptions, 'Recommended title': titleOptions[0], 'Why this angle': 'A clear topic and useful promise. Validate that the wording accurately reflects your video.' };
  if (tool === 'Description Builder') return {
    'Opening lines': `Learn about ${clean} in this ${format.toLowerCase()}. This video covers the main ideas, useful details and practical takeaways.`,
    'Full description draft': `In this video, we explore ${clean}.\n\nWhat you will learn:\n• The key ideas and important details\n• Practical examples and useful context\n• Tips to help you take the next step\n\nIf this video helps, share your thoughts in the comments and subscribe for more useful content.\n\n#YouTube #Creator`,
    'Suggested chapters': ['00:00 Introduction (replace with actual timestamp)', 'Add your first key section', 'Add your main explanation', 'Summary and next steps']
  };
  if (tool === 'Tags & Hashtags') return {
    'Tags': keywords.concat([`${clean} tips`, `${clean} examples`, 'youtube tutorial', 'educational video']),
    'Hashtags': ['#YouTube', '#Tutorial', '#Creator'],
    'Primary phrase': clean
  };
  if (tool === 'Channel Audit') return {
    'Analysis status': 'Preview mode — no live YouTube data was requested.',
    'What can be analyzed after setup': ['Public title and description', 'Public tags when available', 'Public view and like counts when exposed by the API'],
    'Not available from public metadata': ['Impressions and click-through rate', 'Audience retention', 'Private channel analytics']
  };
  if (tool === 'Channel Planner') return {
    '7-day content plan': ['Day 1 · Publish a searchable tutorial', 'Day 2 · Share a short key takeaway', 'Day 3 · Reply to comments and note viewer questions', 'Day 4 · Publish a related follow-up', 'Day 5 · Test a new thumbnail concept', 'Day 6 · Create a community post', 'Day 7 · Review available analytics and plan the next topic'],
    'Content pillars': ['Searchable guides', 'Educational explainers', 'Community-led videos'],
    'Reminder': 'Use your own channel analytics to validate performance.'
  };
  return {
    'Recommended title': titleOptions[0], 'Title options': titleOptions,
    'Description draft': `Discover ${clean} in this ${format.toLowerCase()}. Explore the key ideas, examples and practical takeaways. Subscribe for more useful videos.\n\n#YouTube #Creator`,
    'Tags': keywords.concat([`${clean} guide`, `${clean} explained`, 'youtube creator']),
    'Hashtags': ['#YouTube', '#Creator', '#Video'],
    'Primary keyword': clean,
    'Thumbnail concepts': ['One clear focal subject with strong contrast', 'A readable emotion or action moment', 'Minimal text: 2–4 words maximum'],
    'Publishing checklist': ['Title accurately matches the video', 'Opening description explains the value', 'Tags are relevant, not repetitive', 'Thumbnail is readable on mobile', 'Chapters match actual timestamps']
  };
}

function App() {
  const [tab, setTab] = useState('Overview');
  const [topic, setTopic] = useState(SAMPLE_TOPIC);
  const [format, setFormat] = useState('YouTube video');
  const [style, setStyle] = useState('Balanced SEO');
  const [language, setLanguage] = useState('English');
  const [videoUrl, setVideoUrl] = useState('');
  const [result, setResult] = useState(null);
  const [resultTitle, setResultTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const apiUrl = DEFAULT_API;
  const [saved, setSaved] = useState(() => readStore('vt_saved', []));
  const [cloudSaved, setCloudSaved] = useState([]);
  const [history, setHistory] = useState(() => readStore('vt_history', []));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [setupDone, setSetupDone] = useState(() => localStorage.getItem('vt_setup_done') === 'yes');
  const [search, setSearch] = useState('');
  const [activeSection, setActiveSection] = useState('All');
  const [authToken, setAuthToken] = useState(() => localStorage.getItem('vt_auth_token') || '');
  const [currentUser, setCurrentUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [testBusy, setTestBusy] = useState(false);
  const [apiHealth, setApiHealth] = useState(null);
  const [installPrompt, setInstallPrompt] = useState(null);
  useEffect(() => {
    const capture = event => { event.preventDefault(); setInstallPrompt(event); };
    const installed = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', capture);
    window.addEventListener('appinstalled', installed);
    return () => { window.removeEventListener('beforeinstallprompt', capture); window.removeEventListener('appinstalled', installed); };
  }, []);
  async function installApp() {
    if (!installPrompt) { setNotice('To install, open your browser menu and choose Install app or Add to Home Screen.'); return; }
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }

  useEffect(() => { localStorage.setItem('vt_saved', JSON.stringify(saved)); }, [saved]);
  useEffect(() => { localStorage.setItem('vt_history', JSON.stringify(history.slice(0, 30))); }, [history]);
  useEffect(() => {
    if (!authToken || !apiConfigured) return;
    let cancelled = false;
    const headers = { Authorization: 'Bearer ' + authToken };
    Promise.all([
      fetch(apiUrl.replace(/\/$/, '') + '/auth/me', { headers }).then(r => r.ok ? r.json() : Promise.reject()),
      fetch(apiUrl.replace(/\/$/, '') + '/workspace/assets', { headers }).then(r => r.ok ? r.json() : Promise.reject())
    ]).then(([account, workspace]) => {
      if (cancelled) return;
      setCurrentUser(account.user);
      setCloudSaved(workspace.assets || []);
    }).catch(() => {
      if (!cancelled) { localStorage.removeItem('vt_auth_token'); setAuthToken(''); setCurrentUser(null); setCloudSaved([]); setNotice('Your cloud session expired. Please sign in again.'); }
    });
    return () => { cancelled = true; };
  }, [authToken, apiUrl]);

  const apiConfigured = Boolean(apiUrl.trim());
  const navItems = NAV.flatMap(g => g.items);
  const pageSubtitle = {
    Overview: 'Your creator workspace at a glance.',
    'SEO Studio': 'Build a complete metadata package for your next upload.',
    'Keyword Lab': 'Explore topic angles and relevant keyword variations.',
    'Title Generator': 'Create title directions that are clear, compelling and accurate.',
    'Description Builder': 'Draft structured descriptions and chapter placeholders.',
    'Tags & Hashtags': 'Organize relevant metadata without keyword stuffing.',
    'Channel Audit': 'Audit your YouTube channel and get a personalized growth roadmap.',
    'Competitor Compare': 'Compare public channel positioning, publishing patterns and recent video performance.',
    'Channel Planner': 'Turn your channel goals into a practical publishing rhythm.',
    'Saved Work': 'Your locally saved creator assets.',
    History: 'Recent work created in this browser.',
    Settings: 'Manage your account, preferences and saved data.',
    Admin: 'Platform administration and operational controls.',
    'Help & Guide': 'A quick guide to using Your SEO.'
  }[tab] || 'Your creator workspace.';

  async function generate() {
    if (['Channel Audit','Competitor Compare'].includes(tab) ? !videoUrl.trim() : !topic.trim()) { setNotice(['Channel Audit','Competitor Compare'].includes(tab) ? 'Enter YouTube channel URLs or @handles to continue.' : 'Enter a video topic to continue.'); return; }
    if (apiConfigured && !authToken) { setNotice('Sign in or create an account to use live AI and YouTube services.'); setShowAuth(true); return; }
    setBusy(true); setNotice('');
    const route = {
      'Keyword Lab': '/seo/keywords',
      'Channel Audit': '/seo/channel-audit',
      'Competitor Compare': '/seo/competitor-compare',
      'Channel Planner': '/seo/ideas'
    }[tab] || '/seo/generate';
    try {
      let data;
      if (apiConfigured) {
        const body = tab === 'Channel Audit' ? { channelUrl: videoUrl } : tab === 'Competitor Compare' ? { channelUrls: videoUrl.split(/\r?\n/).map(v => v.trim()).filter(Boolean) } : { topic, contentType: format, tone: style, language, tool: tab };
        const response = await fetch(apiUrl.replace(/\/$/, '') + route, {
          method: 'POST', headers: { 'Content-Type': 'application/json', ...(authToken ? { Authorization: 'Bearer ' + authToken } : {}) }, body: JSON.stringify(body)
        });
        data = await response.json();
        if (!response.ok) { if (response.status === 401) { localStorage.removeItem('vt_auth_token'); setAuthToken(''); setCurrentUser(null); setShowAuth(true); } throw new Error(data.error || 'The API request failed.'); }
        data = data.result || data;
      } else {
        await new Promise(resolve => setTimeout(resolve, 550));
        data = buildDemo(topic, format, style, tab);
      }
      setResult(data);
      setResultTitle(tab);
      setHistory(old => [{ id: Date.now(), title: tab, topic: ['Channel Audit','Competitor Compare'].includes(resultTitle) ? videoUrl : topic, date: new Date().toLocaleString(), data }, ...old].slice(0, 30));
      if (!apiConfigured) setNotice('Preview generated in Demo Mode. Live services are managed by Your SEO.');
    } catch (error) {
      setNotice(error.message + ' Please try again later.');
    } finally { setBusy(false); }
  }

  function copyText(value) {
    const text = Array.isArray(value) ? value.map(v => typeof v === 'object' ? JSON.stringify(v) : v).join('\n') : typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value);
    navigator.clipboard?.writeText(text).then(() => setNotice('Copied to clipboard.')).catch(() => setNotice('Clipboard access is unavailable in this browser.'));
  }
  async function saveCurrent() {
    if (!result) return;
    if (authToken && apiConfigured) {
      try {
        const response = await fetch(apiUrl.replace(/\/$/, '') + '/workspace/assets', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + authToken }, body: JSON.stringify({ title: resultTitle, topic: ['Channel Audit','Competitor Compare'].includes(tab) ? videoUrl : topic, data: result }) });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || 'Cloud save failed.');
        setCloudSaved(old => [payload.asset, ...old]); setNotice('Saved to your account workspace.'); return;
      } catch (error) { setNotice(error.message); return; }
    }
    setSaved(old => [{ id: Date.now(), title: resultTitle, topic: ['Channel Audit','Competitor Compare'].includes(resultTitle) ? videoUrl : topic, date: new Date().toLocaleString(), data: result }, ...old]);
    setNotice('Saved to this browser. Sign in after backend setup to sync across devices.');
  }
  async function submitAuth(event) {
    event.preventDefault(); setAuthBusy(true); setNotice('');
    try {
      if (!apiConfigured) throw new Error('Account services are not available in this preview. Please use the live Your SEO website.');
      const response = await fetch(apiUrl.replace(/\/$/, '') + (authMode === 'register' ? '/auth/register' : '/auth/login'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: authEmail, password: authPassword }) });
      const payload = await response.json(); if (!response.ok) throw new Error(payload.error || 'Account request failed.');
      localStorage.setItem('vt_auth_token', payload.token); setAuthToken(payload.token); setCurrentUser(payload.user); setCloudSaved([]); setHistory([]); setShowAuth(false); setAuthPassword(''); setNotice('Signed in. Your personal workspace is ready.');
    } catch (error) { setNotice(error.message); } finally { setAuthBusy(false); }
  }
  async function deleteSaved(id) {
    const item = (currentUser ? cloudSaved : saved).find(x => x.id === id);
    if (authToken && apiConfigured && item) {
      try {
        const response = await fetch(apiUrl.replace(/\/$/, '') + '/workspace/assets/' + id, { method: 'DELETE', headers: { Authorization: 'Bearer ' + authToken } });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || 'Delete failed.');
      } catch (error) { setNotice(error.message); return; }
    }
    if (currentUser) setCloudSaved(old => old.filter(x => x.id !== id));
    else setSaved(old => old.filter(x => x.id !== id));
  }
  async function deleteAccount() {
    if (!window.confirm('Permanently delete your account and all saved cloud assets? This cannot be undone.')) return;
    try {
      const response = await fetch(apiUrl.replace(/\/$/, '') + '/auth/me', { method: 'DELETE', headers: { Authorization: 'Bearer ' + authToken } });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Account deletion failed.');
      signOut();
      setNotice('Your account and saved cloud assets were deleted.');
    } catch (error) { setNotice(error.message); }
  }
  function signOut() {
    localStorage.removeItem('vt_auth_token'); setAuthToken(''); setCurrentUser(null); setCloudSaved([]); setHistory([]); setShowAuth(false);
    setNotice('Signed out. This browser is back in local demo mode.');
  }
  function exportCurrent() {
    if (!result) return;
    const blob = new Blob([JSON.stringify({ title: resultTitle, topic: tab === 'Channel Audit' ? videoUrl : topic, createdAt: new Date().toISOString(), result }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a');
    a.href = url; a.download = 'your-seo-result.json'; a.click(); URL.revokeObjectURL(url);
  }
  function clearResult() { setResult(null); setNotice(''); }
  async function testApiConnection() {
    if (!apiUrl.trim()) { setNotice('Live services are not available in this preview.'); return; }
    setTestBusy(true); setApiHealth(null);
    try {
      const response = await fetch(apiUrl.replace(/\/$/, '') + '/health');
      const payload = await response.json();
      if (!response.ok || !payload.ok) throw new Error(payload.error || 'Backend health check failed.');
      setApiHealth(payload);
      setNotice('Backend is reachable. Database: ' + payload.database + '.');
    } catch (error) { setNotice(error.message || 'Could not reach the backend.'); }
    finally { setTestBusy(false); }
  }
  function runSetup() {
    // API endpoint is injected automatically by the deployment.
    if (!apiUrl.trim()) { localStorage.removeItem('vt_auth_token'); setAuthToken(''); setCurrentUser(null); setCloudSaved([]); }
    localStorage.setItem('vt_setup_done', 'yes');
    setSetupDone(true);
    setNotice('Your workspace is ready.');
  }
  function openTool(name) { setTab(name); setResult(null); setNotice(''); setMobileOpen(false); }

  const displaySaved = currentUser ? cloudSaved : saved;
  const visibleSaved = useMemo(() => displaySaved.filter(item => (item.title + ' ' + item.topic).toLowerCase().includes(search.toLowerCase())), [displaySaved, search]);
  const visibleHistory = useMemo(() => history.filter(item => (item.title + ' ' + item.topic).toLowerCase().includes(search.toLowerCase())), [history, search]);
  const toolTabs = ['SEO Studio', 'Keyword Lab', 'Title Generator', 'Description Builder', 'Tags & Hashtags', 'Channel Audit', 'Competitor Compare', 'Channel Planner'];
  const isTool = toolTabs.includes(tab);

  return <div className="shell">
    <aside className={'sidebar ' + (mobileOpen ? 'sidebar-open' : '')}>
      <div className="brand-lockup"><div className="brand-mark brand-mark-text">YS</div><div><b>Your SEO</b><span>YOUTUBE GROWTH STUDIO</span></div><button className="mobile-close" onClick={() => setMobileOpen(false)}><X size={18}/></button></div>
      <div className="workspace-label">YOUR WORKSPACE <span className="beta-chip">BETA</span></div>
      {NAV.map(group => <div className="nav-group" key={group.group}><div className="nav-heading">{group.group}</div>{group.items.map(([name, Icon]) => <button key={name} className={'nav-link ' + (tab === name ? 'selected' : '')} onClick={() => openTool(name)}><Icon size={17}/><span>{name}</span>{name === 'Saved Work' && displaySaved.length > 0 && <em>{displaySaved.length}</em>}</button>)}</div>)}
      {currentUser?.role === 'admin' && <div className="nav-group"><div className="nav-heading">ADMINISTRATION</div><button className={'nav-link ' + (tab === 'Admin' ? 'selected' : '')} onClick={() => openTool('Admin')}><ShieldCheck size={17}/><span>Admin Dashboard</span></button></div>}
      <div className="sidebar-bottom"><div className="upgrade-card"><div className="upgrade-icon"><Zap size={16}/></div><b>Creator toolkit</b><p>One workspace for planning, optimizing and organizing uploads.</p><button onClick={() => openTool('Help & Guide')}>Explore tools <ArrowRight size={13}/></button></div><div className="profile-row"><div className="profile-avatar">{currentUser?.email?.[0]?.toUpperCase() || 'U'}</div><div><b>{currentUser?.email || 'Guest workspace'}</b><span>{currentUser ? 'Cloud account' : 'Local profile'}</span></div><button title={currentUser ? 'Account' : 'Sign in'} onClick={() => setShowAuth(true)}><ShieldCheck size={16}/></button></div></div>
    </aside>
    {mobileOpen && <button className="mobile-scrim" onClick={() => setMobileOpen(false)} aria-label="Close navigation"/>}
    <main className="main-area">
      <header className="topbar"><div className="top-left"><button className="menu-toggle" onClick={() => setMobileOpen(true)}><Menu size={19}/></button><div className="breadcrumbs"><span>Workspace</span><i>/</i><b>{tab}</b></div></div><div className="top-actions"><div className={'connection-pill ' + (apiConfigured ? 'connected' : '')}><i/>{apiConfigured ? 'Live workspace' : 'Demo mode'}</div><button className="help-button" onClick={() => openTool('Help & Guide')}><CircleHelp size={17}/></button><button className="top-avatar" onClick={() => setShowAuth(true)} title={currentUser ? currentUser.email : 'Sign in or create account'}>{currentUser?.email?.[0]?.toUpperCase() || 'U'}</button></div></header>
      <div className="page-wrap">
        <div className="page-heading"><div><div className="eyebrow">YOUTUBE CREATOR WORKSPACE</div><h1>{tab === 'Overview' ? 'Make every upload count.' : tab}</h1><p>{pageSubtitle}</p></div><div className="page-heading-actions">{installPrompt && <button className="secondary-button" onClick={installApp}><Download size={14}/> Install app</button>}</div></div>
        {notice && <div className="notice"><span>{notice}</span><button onClick={() => setNotice('')}><X size={15}/></button></div>}

        {tab === 'Overview' && <>
          <div className="hero-card"><div className="hero-copy"><div className="hero-kicker"><Sparkles size={14}/> YOUR CREATOR COMMAND CENTER</div><h2>Turn your next idea into a<br/><span>smarter upload.</span></h2><p>Plan your metadata, explore keyword angles and keep your creator workflow organized.</p><button className="primary-button" onClick={() => openTool('SEO Studio')}>Open SEO Studio <ArrowRight size={16}/></button></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hero-youtube"><Youtube size={42} fill="currentColor"/></div><div className="float-card float-top"><TrendingUp size={16}/> Creator workflow</div><div className="float-card float-bottom"><Sparkles size={15}/> AI-ready tools</div></div></div>
          <div className="metrics-grid"><Metric icon={WandSparkles} label="CREATOR TOOLS" value="7" note="Ready to explore"/><Metric icon={Bookmark} label="SAVED ASSETS" value={String(displaySaved.length)} note={currentUser ? 'Synced to your account' : 'Stored on this device'}/><Metric icon={Activity} label="RECENT RUNS" value={String(history.length)} note="Local workspace history"/><Metric icon={Gauge} label="WORKSPACE MODE" value={apiConfigured ? 'Live' : 'Preview'} note={apiConfigured ? 'Connected services' : 'Sample data only'}/></div>
          <div className="section-header"><div><h2>Quick launch</h2><p>Choose a workflow to get started.</p></div><span className="subtle-label">POPULAR WORKFLOWS</span></div>
          <div className="quick-grid"><QuickCard icon={Sparkles} title="SEO Studio" desc="Titles, descriptions, tags and publishing checklist." onClick={() => openTool('SEO Studio')}/><QuickCard icon={Search} title="Keyword Lab" desc="Primary phrases, long-tail ideas and search intent." onClick={() => openTool('Keyword Lab')}/><QuickCard icon={WandSparkles} title="Title Generator" desc="Explore multiple accurate title directions." onClick={() => openTool('Title Generator')}/><QuickCard icon={BarChart3} title="Channel Audit" desc="Prepare to inspect public video metadata." onClick={() => openTool('Channel Audit')}/></div>
          <div className="bottom-grid"><div className="surface-card"><div className="card-heading"><div><h3>Recent activity</h3><p>Your latest workspace actions.</p></div><button className="text-button" onClick={() => openTool('History')}>View history <ArrowRight size={13}/></button></div>{history.length ? history.slice(0,4).map(item => <ActivityRow key={item.id} item={item} onClick={() => {setResult(item.data);setResultTitle(item.title);if(['Channel Audit','Competitor Compare'].includes(item.title))setVideoUrl(item.topic);else setTopic(item.topic);setTab(item.title);}}/>) : <EmptyState icon={Clock3} title="Nothing here yet" text="Your generated work will appear here."/>}</div><div className="surface-card setup-card"><div className="card-heading"><div><h3>Setup checklist</h3><p>Your account and tools are managed here.</p></div><ShieldCheck size={20} className="green-icon"/></div><SetupStep done title="Workspace interface" detail="Ready to use"/><SetupStep done={setupDone} title="Workspace preferences" detail={setupDone ? 'Saved on this device' : 'Optional setup'}/><SetupStep done={apiConfigured} title="Live analysis" detail={apiConfigured ? 'Connected' : 'Preview environment'}/><SetupStep done title="Private integrations" detail="Managed securely on the server"/></div></div>
        </>}

        {isTool && <><div className="tool-layout"><div className="surface-card input-card"><div className="card-heading"><div><h2>{tab === 'SEO Studio' ? 'Build your SEO package' : tab}</h2><p>Start with the topic. You can refine the output before publishing.</p></div><span className="ai-badge"><Sparkles size={13}/> WORKFLOW</span></div>
           {['Channel Audit','Competitor Compare'].includes(tab) ? <><label className="field-label">{tab === 'Channel Audit' ? 'YOUTUBE CHANNEL URL OR @HANDLE' : 'CHANNEL URLS OR @HANDLES (ONE PER LINE)'}</label>{tab === 'Channel Audit' ? <input className="text-input" value={videoUrl} onChange={e => setVideoUrl(e.target.value)} placeholder="https://www.youtube.com/@yourchannel"/> : <textarea className="topic-input" value={videoUrl} onChange={e => setVideoUrl(e.target.value)} placeholder={'https://www.youtube.com/@channel1\nhttps://www.youtube.com/@channel2\nhttps://www.youtube.com/@channel3'}/>}<div className="helper-text">{tab === 'Channel Audit' ? 'Audit public channel stats, latest videos and growth opportunities.' : 'Compare up to 3 public channels using subscriber counts, upload activity and recent public video views.'}</div></> : <><label className="field-label">VIDEO TOPIC OR WORKING TITLE</label><textarea className="topic-input" value={topic} onChange={e => setTopic(e.target.value)} placeholder="Example: Beginner photography guide, home workout basics, product review..."/><div className="field-row"><div><label className="field-label">CONTENT FORMAT</label><select className="text-input" value={format} onChange={e => setFormat(e.target.value)}><option>YouTube video</option><option>YouTube Shorts</option><option>Gaming video</option><option>Vlog</option><option>Tutorial</option><option>Review</option><option>Podcast</option><option>Education</option></select></div><div><label className="field-label">OPTIMIZATION STYLE</label><select className="text-input" value={style} onChange={e => setStyle(e.target.value)}><option>Balanced SEO</option><option>Search focused</option><option>Curiosity driven</option><option>Clear and descriptive</option></select></div><div><label className="field-label">OUTPUT LANGUAGE</label><select className="text-input" value={language} onChange={e => setLanguage(e.target.value)}><option>English</option><option>Hindi</option><option>Spanish</option><option>Portuguese</option><option>French</option><option>Arabic</option><option>Japanese</option><option>Indonesian</option><option>German</option><option>Italian</option></select></div></div></>}
          <div className="generate-row"><button className="primary-button" disabled={busy} onClick={generate}><Sparkles size={16}/>{busy ? 'Preparing…' : tab === 'Keyword Lab' ? 'Explore keywords' : tab === 'Channel Audit' ? 'Audit my channel' : tab === 'Competitor Compare' ? 'Compare channels' : tab === 'Channel Planner' ? 'Build content plan' : 'Generate assets'} <ArrowRight size={15}/></button><span><ShieldCheck size={13}/> Review every suggestion before publishing</span></div><div className="demo-note"><i/> {apiConfigured ? 'Your request is processed securely by Your SEO.' : 'Preview mode: sample outputs only; live analysis is available on the deployed website.'}</div></div>
          <div className="side-info-card"><div className="info-icon"><Lightbulb size={18}/></div><h3>{tab === 'Channel Audit' ? 'Your channel audit' : 'A better upload starts here'}</h3><p>{tab === 'Channel Audit' ? 'We review public channel information and recent uploads. Private CTR, retention and revenue require authorized YouTube Analytics access.' : 'Keep the topic specific, make the viewer benefit clear and ensure every title accurately represents the video.'}</p><div className="info-divider"/><div className="mini-tip"><Check size={14}/> Avoid keyword stuffing</div><div className="mini-tip"><Check size={14}/> Write for real viewers</div><div className="mini-tip"><Check size={14}/> Validate before publishing</div></div></div>
          {result && <ResultPanel result={result} title={resultTitle} onCopy={copyText} onSave={saveCurrent} onExport={exportCurrent} onClear={clearResult}/>}
        </>}

        {tab === 'Saved Work' && <LibraryView items={visibleSaved} storageLabel={currentUser ? 'to your account' : 'locally in this browser'} search={search} setSearch={setSearch} emptyTitle="No saved work yet" emptyText="Generate an asset and save it to build your library." onOpen={item => {setResult(item.data);setResultTitle(item.title);setTopic(item.topic);setTab(item.title);}} onDelete={deleteSaved}/>}
        {tab === 'History' && <LibraryView items={visibleHistory} search={search} setSearch={setSearch} emptyTitle="No activity yet" emptyText="Your recent workflows will appear here." onOpen={item => {setResult(item.data);setResultTitle(item.title);setTopic(item.topic);setTab(item.title);}}/>}
        {tab === 'Settings' && <SettingsView currentUser={currentUser}/>}
        {tab === 'Admin' && (currentUser?.role === 'admin' ? <AdminDashboard apiUrl={apiUrl} authToken={authToken}/> : <div className="surface-card settings-panel"><h2>Administrator access required</h2><p className="settings-help">Sign in with the administrator account provisioned by the platform owner.</p></div>)}
        {tab === 'Help & Guide' && <HelpView onOpen={openTool}/>}
        <footer className="footer"><div><b>Your SEO</b><span>Creator tools, organized in one workspace.</span></div><span>Public beta · {apiConfigured ? 'Live workspace' : 'Demo mode'}</span></footer>
      </div>
    </main>
    {showAuth && <div className="modal-backdrop" onMouseDown={e => {if (e.target === e.currentTarget) setShowAuth(false);}}><form className="setup-modal" onSubmit={submitAuth}><button type="button" className="modal-close" onClick={() => setShowAuth(false)}><X size={18}/></button><div className="modal-icon"><ShieldCheck size={20}/></div><div className="eyebrow">PERSONAL CREATOR WORKSPACE</div><h2>{currentUser ? 'Your account' : authMode === 'register' ? 'Create your account' : 'Sign in to your workspace'}</h2>{currentUser ? <><p>Signed in as {currentUser.email}. Your saved work is associated with this account.</p><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => {setShowAuth(false);openTool('Settings');}}>Settings</button><button type="button" className="secondary-button danger-button" onClick={deleteAccount}>Delete account</button><button type="button" className="primary-button" onClick={signOut}>Sign out</button></div></> : <><p>Create an account to keep saved SEO assets separate from other creators and sync them through the configured backend.</p><label className="field-label">EMAIL ADDRESS</label><input className="text-input" type="email" autoComplete="email" required value={authEmail} onChange={e => setAuthEmail(e.target.value)} placeholder="you@example.com"/><label className="field-label">PASSWORD</label><input className="text-input" type="password" autoComplete={authMode === 'register' ? 'new-password' : 'current-password'} minLength={8} required value={authPassword} onChange={e => setAuthPassword(e.target.value)} placeholder="At least 8 characters"/><div className="modal-hint"><ShieldCheck size={15}/> Passwords are hashed on the backend. Never reuse a sensitive password.</div><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>{authMode === 'login' ? 'Create account' : 'I already have an account'}</button><button className="primary-button" disabled={authBusy}>{authBusy ? 'Please wait…' : authMode === 'register' ? 'Create account' : 'Sign in'} <ArrowRight size={15}/></button></div></>}</form></div>}
  </div>;
}


function AdminDashboard({apiUrl,authToken}) {
  const [section,setSection]=useState('Overview');
  const [overview,setOverview]=useState(null);
  const [users,setUsers]=useState([]);
  const [services,setServices]=useState(null);
  const [logs,setLogs]=useState([]);
  const [query,setQuery]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [page,setPage]=useState(1);
  const [pages,setPages]=useState(1);
  const [settings,setSettings]=useState(null);
  const base=apiUrl.replace(/\/$/,'')+'/admin';
  const headers={Authorization:'Bearer '+authToken,'Content-Type':'application/json'};
  async function request(path,options={}){const r=await fetch(base+path,{...options,headers:{...headers,...(options.headers||{})}});const d=await r.json();if(!r.ok)throw new Error(d.error||'Admin request failed.');return d;}
  async function load(){
    if(!authToken)return;setBusy(true);setError('');
    try{
      const [o,s]=await Promise.all([request('/overview'),request('/services')]);
      setOverview(o);setServices(s.services);setSettings(s.settings);
      if(section==='Users'){const u=await request('/users?page='+page+'&q='+encodeURIComponent(query));setUsers(u.users);setPages(u.pages);}
      if(section==='Audit'){const a=await request('/audit');setLogs(a.logs);}
    }catch(e){setError(e.message);}finally{setBusy(false);}
  }
  useEffect(()=>{load();},[section,page]);
  async function searchUsers(e){e?.preventDefault();setPage(1);setBusy(true);try{const d=await request('/users?page=1&q='+encodeURIComponent(query));setUsers(d.users);setPages(d.pages);}catch(e){setError(e.message);}finally{setBusy(false);}}
  async function updateUser(id,field,value){try{await request('/users/'+id,{method:'PATCH',body:JSON.stringify({[field]:value})});await searchUsers();}catch(e){setError(e.message);}}
  async function deleteUser(id,email){if(!window.confirm('Delete '+email+' and all saved assets?'))return;try{await request('/users/'+id,{method:'DELETE'});await searchUsers();}catch(e){setError(e.message);}}
  async function saveSettings(next){setSettings(next);try{const d=await request('/settings',{method:'PATCH',body:JSON.stringify(next)});setSettings(d.settings);}catch(e){setError(e.message);}}
  const tabs=['Overview','Users','Services & Tools','Audit'];
  return <div className="admin-wrap">
    <div className="admin-head"><div><div className="eyebrow">SECURE CONTROL CENTER</div><h2>Platform administration</h2><p>Manage accounts, plans, service readiness and product availability.</p></div><button className="secondary-button" onClick={load}><Activity size={14}/> Refresh</button></div>
    <div className="admin-tabs">{tabs.map(t=><button key={t} className={section===t?'active':''} onClick={()=>setSection(t)}>{t}</button>)}</div>
    {error&&<div className="notice">{error}</div>}{busy&&<p className="admin-muted">Loading administrator data…</p>}
    {section==='Overview'&&overview&&<><div className="metrics-grid admin-metrics"><Metric icon={Activity} label="REGISTERED USERS" value={overview.overview.users} note="All platform accounts"/><Metric icon={ShieldCheck} label="ADMINISTRATORS" value={overview.overview.admins} note="Privileged accounts"/><Metric icon={Bookmark} label="SAVED ASSETS" value={overview.overview.savedAssets} note="Across all users"/><Metric icon={Gauge} label="SEO REQUESTS" value={overview.overview.seoRequests||0} note="Recorded tool requests"/></div><div className="surface-card admin-card"><h3>Recently registered users</h3>{overview.recentUsers.map(u=><div className="admin-row" key={u._id}><div><b>{u.email}</b><small>{new Date(u.createdAt).toLocaleString()}</small></div><span>{u.role} · {u.plan}</span></div>)}</div></>}
    {section==='Users'&&<div className="surface-card admin-card"><form className="admin-search" onSubmit={searchUsers}><input className="text-input" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search users by email"/><button className="primary-button">Search</button></form>{users.map(u=><div className="admin-user" key={u._id}><div className="admin-user-info"><b>{u.email}</b><small>Joined {new Date(u.createdAt).toLocaleDateString()}</small></div><label>Role<select value={u.role} onChange={e=>updateUser(u._id,'role',e.target.value)}><option value="user">User</option><option value="admin">Admin</option></select></label><label>Plan<select value={u.plan} onChange={e=>updateUser(u._id,'plan',e.target.value)}><option value="free">Free</option><option value="pro">Pro</option><option value="business">Business</option></select></label><button className="secondary-button danger-button" onClick={()=>deleteUser(u._id,u.email)}>Delete</button></div>)}<div className="admin-pagination"><button className="secondary-button" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page} of {pages}</span><button className="secondary-button" disabled={page>=pages} onClick={()=>setPage(p=>p+1)}>Next</button></div></div>}
    {section==='Services & Tools'&&services&&<><div className="surface-card admin-card"><h3>Backend service status</h3><p className="settings-help">Secret values are never returned to the browser. Configure credentials in Render Environment.</p>{[['MongoDB database',services.database],['OpenAI / AI provider',services.ai],['YouTube Data API',services.youtube],['JWT authentication',services.jwt],['Custom AI base URL',services.aiBaseUrlConfigured]].map(([n,v])=><Integration key={n} name={n} detail={v?'Backend configuration detected':'Not configured'} status={v?'Ready':'Missing'}/>) }<Integration name="AI model" detail="Backend model selection" status={services.aiModel}/></div><div className="surface-card admin-card"><h3>SEO tool availability</h3><p className="settings-help">Switch tools on or off for all users. Changes are saved in MongoDB.</p>{settings&&Object.entries(settings.tools||{}).map(([key,value])=><label className="admin-toggle" key={key}><span>{key.replace(/([A-Z])/g,' $1').replace(/^./,x=>x.toUpperCase())}</span><input type="checkbox" checked={Boolean(value)} onChange={e=>saveSettings({...settings,tools:{...settings.tools,[key]:e.target.checked}})}/></label>)}<label className="admin-toggle maintenance"><span>Maintenance mode (control flag)</span><input type="checkbox" checked={Boolean(settings?.maintenanceMode)} onChange={e=>saveSettings({...settings,maintenanceMode:e.target.checked})}/></label><p className="settings-help">Maintenance mode is stored as a platform flag; it does not yet block requests.</p></div></>}
    {section==='Audit'&&<div className="surface-card admin-card"><h3>Administrator audit log</h3>{logs.length?logs.map(l=><div className="admin-row" key={l.id}><div><b>{l.action}</b><small>{l.actor} · {l.target}</small></div><span>{new Date(l.createdAt).toLocaleString()}</span></div>):<p className="admin-muted">No administrator actions recorded yet.</p>}</div>}
  </div>;
}

function Metric({icon: Icon, label, value, note}) { return <div className="metric-card"><div className="metric-top"><span>{label}</span><Icon size={17}/></div><b>{value}</b><small>{note}</small></div>; }
function QuickCard({icon: Icon, title, desc, onClick}) { return <button className="quick-card" onClick={onClick}><div className="quick-icon"><Icon size={19}/></div><div><b>{title}</b><p>{desc}</p></div><ArrowRight size={16} className="quick-arrow"/></button>; }
function SetupStep({done, title, detail}) { return <div className="setup-step"><span className={done ? 'step-check complete' : 'step-check'}>{done ? <Check size={12}/> : null}</span><div><b>{title}</b><small>{detail}</small></div></div>; }
function ActivityRow({item, onClick}) { return <button className="activity-row" onClick={onClick}><span className="activity-symbol"><FileText size={15}/></span><span className="activity-copy"><b>{item.title}</b><small>{item.topic}</small></span><time>{item.date}</time><ArrowRight size={14}/></button>; }
function EmptyState({icon: Icon, title, text}) { return <div className="empty-state"><div><Icon size={20}/></div><b>{title}</b><p>{text}</p></div>; }

function ResultPanel({result, title, onCopy, onSave, onExport, onClear}) {
  return <section className="result-section"><div className="result-heading"><div><div className="eyebrow"><Sparkles size={12}/> WORKSPACE OUTPUT</div><h2>{title} results</h2><p>Review each section, then copy or save the parts you want.</p></div><div className="result-actions"><button className="secondary-button" onClick={onSave}><Bookmark size={14}/> Save</button><button className="secondary-button" onClick={onExport}><Download size={14}/> Export JSON</button><button className="icon-button" onClick={onClear} title="Clear results"><X size={16}/></button></div></div><div className="result-grid">{Object.entries(result).map(([key, value]) => <div className="result-item" key={key}><div className="result-item-head"><b>{key.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase())}</b><button onClick={() => onCopy(value)}><Copy size={13}/> Copy</button></div><div className="result-value">{Array.isArray(value) ? <ul>{value.map((v,i) => <li key={i}>{typeof v === 'object' ? JSON.stringify(v) : v}</li>)}</ul> : typeof value === 'object' && value !== null ? <pre>{JSON.stringify(value, null, 2)}</pre> : <p>{String(value)}</p>}</div></div>)}</div><div className="result-disclaimer"><ShieldCheck size={14}/> Suggestions are starting points. Check accuracy, relevance and current platform guidance before publishing.</div></section>;
}
function LibraryView({items, storageLabel, search, setSearch, emptyTitle, emptyText, onOpen, onDelete}) {
  return <div className="surface-card library-card"><div className="library-toolbar"><div><h2>Workspace library</h2><p>Saved {storageLabel || 'locally in this browser'}. Export important work for backup.</p></div><div className="search-field"><Search size={15}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search your work"/></div></div>{items.length ? <div className="library-list">{items.map(item => <div className="library-item" key={item.id}><div className="library-file"><FileText size={18}/></div><div className="library-info"><b>{item.title}</b><span>{item.topic}</span><small>{item.date}</small></div><button className="secondary-button" onClick={() => onOpen(item)}>Open <ArrowRight size={13}/></button>{onDelete && <button className="icon-button" onClick={() => onDelete(item.id)} title="Delete"><X size={15}/></button>}</div>)}</div> : <EmptyState icon={Filter} title={emptyTitle} text={emptyText}/>}</div>;
}
function SettingsView({currentUser}) {
  return <div className="settings-grid">
    <div className="surface-card settings-panel"><div className="card-heading"><div><h2>Account</h2><p>Your profile and workspace access.</p></div><ShieldCheck size={19}/></div>
      <div className="integration-row"><div><b>{currentUser?.email || 'Guest workspace'}</b><small>{currentUser ? 'Signed-in account' : 'Local preview profile'}</small></div><span>{currentUser ? 'Active' : 'Guest'}</span></div>
      <p className="settings-help">Your saved work is private to your account when signed in.</p>
    </div>
    <div className="surface-card settings-panel"><div className="card-heading"><div><h2>Workspace services</h2><p>Managed securely by Your SEO.</p></div><ShieldCheck size={19}/></div>
      <Integration name="AI-powered SEO" detail="Secure server-side processing" status="Managed"/>
      <Integration name="YouTube channel data" detail="Public channel and video insights" status="Managed"/>
      <Integration name="Cloud database" detail="Account-isolated saved workspace" status="Managed"/>
      <p className="settings-help">API keys, database credentials and service URLs are never requested in this interface.</p>
    </div>
    <div className="surface-card settings-panel"><h2>Privacy & data</h2><p className="settings-help">Export individual results or use account controls to manage your saved work.</p></div>
  </div>;
}
function Integration({name, detail, status}) { return <div className="integration-row"><div><b>{name}</b><small>{detail}</small></div><span>{status}</span></div>; }
function HelpView({onOpen}) {
  const guides = [['Start with a topic','Enter a specific working title or describe the video you plan to publish.'],['Choose the right workflow','Use SEO Studio for a complete draft, or open a focused tool for keywords, titles, descriptions and tags.'],['Review before publishing','Outputs are suggestions. Verify claims, timestamps, spelling and relevance.'],['Connect services later','Your SEO securely manages its backend integrations. You only need your account and channel link.']];
  return <div className="help-layout"><div className="surface-card guide-card"><div className="eyebrow">QUICK START</div><h2>From idea to upload-ready draft.</h2><p>Your SEO keeps the creator workflow simple. Begin with a topic, choose a tool and refine the output.</p>{guides.map(([title,desc],i) => <div className="guide-step" key={title}><span>{String(i+1).padStart(2,'0')}</span><div><b>{title}</b><p>{desc}</p></div></div>)}</div><div className="surface-card guide-links"><h3>Open a tool</h3>{['SEO Studio','Keyword Lab','Title Generator','Description Builder','Tags & Hashtags','Channel Audit'].map(name => <button className="guide-link" key={name} onClick={() => onOpen(name)}>{name}<ArrowRight size={14}/></button>)}</div></div>;
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(error => console.warn('Offline app shell registration failed:', error));
  });
}

createRoot(document.getElementById('root')).render(<App/>);
