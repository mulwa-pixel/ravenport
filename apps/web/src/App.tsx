import { useMemo, useState } from "react";
import {
  ArrowUpRight, Search, Plus, Globe2, ShieldCheck, Package,
  Truck, BriefcaseBusiness, Sprout, MonitorSmartphone, Building2,
  ChevronDown, Bell, Menu, X, Compass, MessageSquare, CircleHelp,
} from "lucide-react";

type Category = { name: string; detail: string; icon: typeof Package; count: string };

const categories: Category[] = [
  { name: "Agriculture", detail: "Produce, livestock, inputs and equipment", icon: Sprout, count: "Supply & demand" },
  { name: "General goods", detail: "Electronics, machinery and merchandise", icon: Package, count: "Products & inventory" },
  { name: "Transport", detail: "Freight, vehicles and delivery capacity", icon: Truck, count: "Routes & logistics" },
  { name: "Services", detail: "Professional, technical and local services", icon: BriefcaseBusiness, count: "Skills & expertise" },
  { name: "Digital", detail: "Software, apps, licences and digital assets", icon: MonitorSmartphone, count: "Digital delivery" },
  { name: "Property", detail: "Commercial, residential and land opportunities", icon: Building2, count: "Property & ventures" },
];

const opportunities = [
  { type: "WANTED", title: "Bulk supply of quality fresh produce", meta: "Nairobi, Kenya · Agriculture", amount: "Open request", tone: "gold" },
  { type: "OFFER", title: "Commercial refrigeration equipment", meta: "Mombasa, Kenya · General goods", amount: "Quotation invited", tone: "blue" },
  { type: "SERVICE", title: "Regional freight and distribution capacity", meta: "East Africa · Transport", amount: "Availability requested", tone: "green" },
];

function App() {
  const [query, setQuery] = useState("");
  const [activeNav, setActiveNav] = useState("Discover");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notice, setNotice] = useState("");

  const filtered = useMemo(
    () => categories.filter((item) => `${item.name} ${item.detail}`.toLowerCase().includes(query.toLowerCase())),
    [query],
  );

  const nav = ["Discover", "Marketplace", "Wanted", "Businesses", "How it works"];

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Ravenport home">
          <span className="brand-mark">R</span>
          <span><strong>RAVENPORT</strong><small>THE GLOBAL EXCHANGE</small></span>
        </a>
        <nav className="desktop-nav" aria-label="Main navigation">
          {nav.map((item) => (
            <button key={item} className={activeNav === item ? "nav-link active" : "nav-link"} onClick={() => setActiveNav(item)}>{item}</button>
          ))}
        </nav>
        <div className="top-actions">
          <button className="icon-button" aria-label="Notifications" onClick={() => setNotice("Notifications will appear here when your account is connected.")}><Bell size={18}/></button>
          <button className="sign-in" onClick={() => setNotice("Authentication setup is the next integration step.")}>Sign in</button>
          <button className="join-button" onClick={() => setNotice("Account registration will be connected to Supabase Auth.")}>Create account <ArrowUpRight size={15}/></button>
          <button className="mobile-menu" aria-label="Toggle menu" onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? <X/> : <Menu/>}</button>
        </div>
      </header>

      {mobileOpen && <div className="mobile-nav">{nav.map((item) => <button key={item} onClick={() => {setActiveNav(item); setMobileOpen(false);}}>{item}</button>)}</div>}

      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line"/> AN OPEN NETWORK FOR COMMERCE</div>
            <h1>Every market.<br/><em>One meeting place.</em></h1>
            <p className="hero-description">Discover supply. Express demand. Connect businesses. Move opportunities forward — across industries and borders.</p>
            <div className="hero-actions">
              <button className="primary-button" onClick={() => setActiveNav("Marketplace")}>Explore the exchange <ArrowUpRight size={17}/></button>
              <button className="text-button" onClick={() => setNotice("The RAVENPORT transaction model combines direct connections with facilitated transactions.")}>How RAVENPORT works <ArrowUpRight size={15}/></button>
            </div>
            <div className="hero-proof">
              <span><Globe2 size={16}/> Built for cross-border commerce</span>
              <span><ShieldCheck size={16}/> Trust-led transactions</span>
            </div>
          </div>
          <div className="hero-art" aria-label="Abstract global trade network illustration">
            <div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit orbit-three"/>
            <div className="globe"><div className="globe-grid"/><span className="globe-label">R</span></div>
            <div className="orbit-node node-one"><Sprout size={17}/></div>
            <div className="orbit-node node-two"><Package size={17}/></div>
            <div className="orbit-node node-three"><Truck size={17}/></div>
            <div className="orbit-node node-four"><Building2 size={17}/></div>
            <div className="art-caption"><span className="pulse-dot"/> COMMERCE WITHOUT BORDERS</div>
          </div>
        </section>

        <section className="search-panel">
          <div className="search-heading"><div><span className="section-kicker">THE EXCHANGE</span><h2>What are you looking for?</h2></div><span className="search-subtitle">Find what exists. Request what doesn't.</span></div>
          <div className="search-row">
            <Search size={20}/>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products, services, businesses or opportunities..." aria-label="Search the exchange"/>
            <button onClick={() => setActiveNav("Marketplace")}>Search exchange <ArrowUpRight size={16}/></button>
          </div>
          <div className="search-chips"><span>Popular:</span>{["Fresh produce", "Electronics", "Freight", "Software", "Wholesale"].map((x) => <button key={x} onClick={() => setQuery(x)}>{x}</button>)}</div>
        </section>

        <section className="categories-section">
          <div className="section-heading"><div><span className="section-kicker">A CONNECTED COMMERCIAL WORLD</span><h2>One exchange. Many possibilities.</h2></div><button className="view-all" onClick={() => setActiveNav("Marketplace")}>View all categories <ArrowUpRight size={15}/></button></div>
          <div className="category-grid">
            {filtered.map((item) => { const Icon = item.icon; return <button className="category-card" key={item.name} onClick={() => setNotice(`${item.name}: category discovery and structured listings will be powered by the marketplace engine.`)}>
              <span className="category-icon"><Icon size={21}/></span><span className="category-count">{item.count}</span><strong>{item.name}</strong><small>{item.detail}</small><ArrowUpRight className="category-arrow" size={17}/>
            </button>; })}
            {filtered.length === 0 && <p className="empty-state">No matching category. Try a broader search.</p>}
          </div>
        </section>

        <section className="opportunities-section">
          <div className="section-heading"><div><span className="section-kicker">LIVE COMMERCIAL INTENT</span><h2>Supply meets demand.</h2><p>Listings are only one side of a market. RAVENPORT gives wanted requests a place too.</p></div><button className="outline-button" onClick={() => setNotice("Creating a wanted request will be available after account registration.")}><Plus size={16}/> Post a wanted request</button></div>
          <div className="opportunity-list">{opportunities.map((item) => <article className="opportunity" key={item.title}>
            <span className={`opportunity-type ${item.tone}`}>{item.type}</span><div className="opportunity-main"><strong>{item.title}</strong><small>{item.meta}</small></div><span className="opportunity-amount">{item.amount}</span><ArrowUpRight size={18} className="opportunity-arrow"/>
          </article>)}</div>
          <p className="demo-note">Illustrative examples — live marketplace records will appear after the backend is connected.</p>
        </section>

        <section className="trust-band">
          <div><ShieldCheck size={23}/><span><strong>Commerce with accountability</strong><small>Clear transaction terms, participant records and appropriate protection.</small></span></div>
          <div><Globe2 size={23}/><span><strong>Designed for international reach</strong><small>Multiple countries, currencies, languages and business types.</small></span></div>
          <div><MessageSquare size={23}/><span><strong>Direct or facilitated</strong><small>Choose how to connect and transact, with transparent service boundaries.</small></span></div>
        </section>
      </main>

      <footer><a className="brand footer-brand" href="#"><span className="brand-mark">R</span><span><strong>RAVENPORT</strong><small>THE GLOBAL EXCHANGE</small></span></a><span>© {new Date().getFullYear()} RAVENPORT. Built for opportunity.</span><button onClick={() => setNotice("Support and help centre will be added with the account and operations modules.")}><CircleHelp size={15}/> Help centre</button></footer>
      {notice && <div className="notice" role="status"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss"><X size={16}/></button></div>}
    </div>
  );
}

export default App;
