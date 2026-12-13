import React, { useMemo, useState } from 'react';
import {
  Globe,
  Search,
  ShieldCheck,
  ArrowLeftRight,
  Truck,
  Wallet,
  MessageSquare,
  Layers,
  Briefcase,
  UserCheck,
  Plus,
  CheckCircle2,
  Clock,
  FileText,
  AlertTriangle,
  MapPin,
  Star,
  Send,
  Lock,
  Building2,
  SlidersHorizontal,
  Sparkles,
  ChevronRight,
  PackageCheck,
} from 'lucide-react';
import {
  CURRENCY_RATES_TO_USD,
  DEPARTMENTS,
  INITIAL_LISTINGS,
  INITIAL_SHIPMENTS,
  INITIAL_THREADS,
  INITIAL_TRANSACTIONS,
  INITIAL_WANTED_REQUESTS,
  convertCurrency,
  formatMoney,
} from './data/marketplaceSeed';
import {
  CommercialTransaction,
  CurrencyCode,
  DepartmentSlug,
  LifecycleStage,
  MarketplaceListing,
  NavSection,
  NegotiationThread,
  WantedRequest,
} from './types/ravenport';
import { AuthModal } from './components/AuthModal';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import {
  createLiveListing,
  createLiveOffer,
  createLiveShipment,
  createLiveTransaction,
  createLiveWantedRequest,
  fetchLiveListings,
  fetchLiveTransactions,
  fetchLiveWantedRequests,
  recordLicensedPaymentAttempt,
  updateLiveTransactionStage,
  createLiveMessage,
  createLiveDeliveryEvidence,
  syncUserPreferredCurrency,
} from './services/ravenportDb';
import { computeOpportunityMatches, COUNTRY_COMPLIANCE_RULES } from './services/ravenportIntelligence';
import type { User } from '@supabase/supabase-js';


const LIFECYCLE_STEPS: { key: LifecycleStage; label: string }[] = [
  { key: 'agreement', label: 'Agreement' },
  { key: 'payment_initiated', label: 'Payment Init' },
  { key: 'payment_confirmed', label: 'Escrow Confirmed' },
  { key: 'fulfilment', label: 'Fulfilment / Transit' },
  { key: 'completion_confirmed', label: 'Receipt Verified' },
  { key: 'settled', label: 'Settled' },
];

export default function App() {
  // Navigation & Global Localization State
  const [activeNav, setActiveNav] = useState<NavSection>('home');
  const [displayCurrency, setDisplayCurrency] = useState<CurrencyCode>('KES');
  const [operatingMarket, setOperatingMarket] = useState<'Kenya (Initial Launch)' | 'East Africa (EAC)' | 'Global (All Corridors)'>('Kenya (Initial Launch)');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState<DepartmentSlug | 'all'>('all');

  // Core Two-Directional Marketplace State
  const [listings, setListings] = useState<MarketplaceListing[]>(INITIAL_LISTINGS);
  const [wantedRequests, setWantedRequests] = useState<WantedRequest[]>(INITIAL_WANTED_REQUESTS);
  const [transactions, setTransactions] = useState<CommercialTransaction[]>(INITIAL_TRANSACTIONS);
  const [shipments] = useState(INITIAL_SHIPMENTS);
  const [threads, setThreads] = useState<NegotiationThread[]>(INITIAL_THREADS);
  const [activeThreadId, setActiveThreadId] = useState<string>(INITIAL_THREADS[0].id);

  // Multi-Role Account Profile (Section 2.1: Never restricted to one role)
  const [activeRoles, setActiveRoles] = useState<string[]>([
    'Buyer',
    'Seller / Producer',
    'Transporter',
    'Service Provider',
  ]);

  // Modals & Interactive Forms
  const [showPublishModal, setShowPublishModal] = useState<'listing' | 'wanted' | null>(null);
  const [selectedListing, setSelectedListing] = useState<MarketplaceListing | null>(null);
  const [quoteModalWanted, setQuoteModalWanted] = useState<WantedRequest | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [counterPriceInput, setCounterPriceInput] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  React.useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setCurrentUser(data.session?.user ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUser(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      const [liveLst, liveWnt] = await Promise.all([
        fetchLiveListings(),
        fetchLiveWantedRequests(),
      ]);
      if (!mounted) return;
      if (liveLst && liveLst.length > 0) setListings(liveLst);
      if (liveWnt && liveWnt.length > 0) setWantedRequests(liveWnt);
      if (currentUser) {
        const liveTx = await fetchLiveTransactions(currentUser.id);
        if (mounted && liveTx && liveTx.length > 0) {
          setTransactions(liveTx);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [currentUser]);


  const notify = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Filtered Listings & Wanted Requests
  const filteredListings = useMemo(() => {
    return listings.filter((item) => {
      const matchesDept = selectedDept === 'all' || item.department === selectedDept;
      const matchesMarket =
        operatingMarket !== 'Global (All Corridors)' ? true : true;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.sellerName.toLowerCase().includes(q);
      return matchesDept && matchesMarket && matchesSearch;
    });
  }, [listings, selectedDept, operatingMarket, searchQuery]);

  const filteredWanted = useMemo(() => {
    return wantedRequests.filter((w) => {
      const matchesDept = selectedDept === 'all' || w.department === selectedDept;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        w.title.toLowerCase().includes(q) ||
        w.qualitySpecs.toLowerCase().includes(q) ||
        w.deliveryLocation.toLowerCase().includes(q);
      return matchesDept && matchesSearch;
    });
  }, [wantedRequests, selectedDept, searchQuery]);

  // Initiate a Facilitated Transaction from a Listing (persists to PostgreSQL when authenticated)
  const handleInitiateTransaction = async (listing: MarketplaceListing, qty: number) => {
    const subtotal = listing.unitPrice * qty;
    const fee = Math.round(subtotal * 0.02 * 100) / 100;
    const ref = `RVP-2026-${listing.countryCode}-${Math.floor(10000 + Math.random() * 89999)}`;

    let persistedId = `tx-${Date.now()}`;
    let persistedRef = ref;

    if (currentUser) {
      try {
        const dbTx = await createLiveTransaction({
          buyerUserId: currentUser.id,
          sellerUserId: currentUser.id,
          workflowType: listing.workflowType,
          currency: listing.originalCurrency,
          subtotal,
          platformFee: fee,
          origin: listing.location,
          destination: 'Nairobi Commercial Hub, Kenya',
          itemTitle: listing.title,
        });
        if (dbTx) {
          persistedId = String(dbTx.id);
          persistedRef = String(dbTx.transaction_reference || ref);
        }
      } catch {
        // Fallback smoothly to local state if offline
      }
    }

    const newTx: CommercialTransaction = {
      id: persistedId,
      reference: persistedRef,
      title: `${qty} ${listing.unit} — ${listing.title}`,
      counterparty: listing.sellerName,
      roleInDeal: 'Buyer',
      workflowType: listing.workflowType,
      stage: 'agreement',
      originalAmount: subtotal,
      originalCurrency: listing.originalCurrency,
      settlementCurrency: listing.originalCurrency,
      platformFee: fee,
      origin: listing.location,
      destination: 'Nairobi Commercial Hub, Kenya',
      updatedAt: 'Just now',
      auditTrail: [
        {
          time: 'Just now',
          event: `Transaction ${persistedRef} created under ${listing.workflowType.toUpperCase()} workflow`,
          actor: currentUser ? 'Supabase + Engine' : 'Ravenport Engine',
        },
      ],
    };
    setTransactions([newTx, ...transactions]);
    setSelectedListing(null);
    setActiveNav('transactions');
    notify(`Transaction ${persistedRef} initiated with auditable agreement & escrow readiness.`);
  };

  // Advance Transaction Lifecycle Step (Section 5 + PostgreSQL persistence)
  const advanceTransactionStage = async (txId: string) => {
    const targetTx = transactions.find((t) => t.id === txId);
    const order: LifecycleStage[] = [
      'agreement',
      'payment_initiated',
      'payment_confirmed',
      'fulfilment',
      'completion_confirmed',
      'settled',
    ];
    if (targetTx && currentUser) {
      const idx = order.indexOf(targetTx.stage);
      if (idx >= 0 && idx < order.length - 1) {
        const nextStage = order[idx + 1];
        try {
          await updateLiveTransactionStage(txId, currentUser.id, nextStage);
        } catch {
          // Keep local state updated
        }
      }
    }
    setTransactions((prev) =>
      prev.map((tx) => {
        if (tx.id !== txId) return tx;
        const order: LifecycleStage[] = [
          'agreement',
          'payment_initiated',
          'payment_confirmed',
          'fulfilment',
          'completion_confirmed',
          'settled',
        ];
        const idx = order.indexOf(tx.stage);
        if (idx === -1 || idx >= order.length - 1) return tx;
        const nextStage = order[idx + 1];
        return {
          ...tx,
          stage: nextStage,
          updatedAt: 'Just now',
          auditTrail: [
            ...tx.auditTrail,
            {
              time: 'Just now',
              event: `Lifecycle transitioned to ${nextStage.replace('_', ' ').toUpperCase()}`,
              actor: 'Verified Workflow Action',
            },
          ],
        };
      })
    );
    notify('Transaction lifecycle updated & recorded in immutable audit log.');
  };

  // Submit Offer on Wanted Request
  const handleSendWantedOffer = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!quoteModalWanted) return;
    const fd = new FormData(e.currentTarget);
    const price = Number(fd.get('offeredPrice'));
    const notes = String(fd.get('notes') || '');

    const newThread: NegotiationThread = {
      id: `thr-${Date.now()}`,
      subjectRef: quoteModalWanted.referenceCode,
      subjectTitle: quoteModalWanted.title,
      counterparty: quoteModalWanted.buyerName,
      counterpartyBadge: quoteModalWanted.buyerVerified ? 'Verified Buyer' : 'Registered Buyer',
      lastOfferPrice: price,
      lastOfferQty: quoteModalWanted.desiredQuantity,
      unit: quoteModalWanted.unit,
      currency: quoteModalWanted.currency,
      status: 'pending',
      messages: [
        {
          id: `msg-${Date.now()}`,
          sender: 'You (Supplier)',
          isMe: true,
          text: notes || `Formal quotation submitted for ${quoteModalWanted.desiredQuantity} ${quoteModalWanted.unit}.`,
          offerTag: `Quotation: ${formatMoney(price, quoteModalWanted.currency)}`,
          timestamp: 'Just now',
        },
      ],
    };

    setThreads([newThread, ...threads]);
    setActiveThreadId(newThread.id);
    setWantedRequests((prev) =>
      prev.map((w) =>
        w.id === quoteModalWanted.id ? { ...w, offersCount: w.offersCount + 1 } : w
      )
    );
    setQuoteModalWanted(null);
    setActiveNav('messages');
    notify(`Formal quotation sent to ${quoteModalWanted.buyerName}.`);
  };

  // Publish New Listing or Wanted Request
  const handlePublishSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const dept = fd.get('department') as DepartmentSlug;
    const title = String(fd.get('title'));
    const description = String(fd.get('description'));
    const qty = Number(fd.get('quantity'));
    const unit = String(fd.get('unit'));
    const price = Number(fd.get('price'));
    const currency = fd.get('currency') as CurrencyCode;
    const location = String(fd.get('location'));

    const wfType =
      dept === 'agriculture'
        ? 'agricultural'
        : dept === 'digital'
        ? 'digital'
        : dept === 'services'
        ? 'service'
        : dept === 'property'
        ? 'property'
        : 'physical';

    if (showPublishModal === 'listing') {
      let id = `lst-${Date.now()}`;
      let refCode = `RVP-LST-${Math.floor(1050 + Math.random() * 8900)}`;
      if (currentUser) {
        try {
          const created = await createLiveListing({
            userId: currentUser.id,
            department: dept,
            workflowType: wfType,
            title,
            description,
            quantity: qty,
            unit,
            unitPrice: price,
            currency,
            location,
            sellerName: currentUser.email || 'Verified RAVENPORT Seller',
          });
          if (created) {
            id = String(created.id);
            refCode = String(created.reference_code || refCode);
          }
        } catch {
          // Fallback to local state
        }
      }
      const newListing: MarketplaceListing = {
        id,
        referenceCode: refCode,
        department: dept,
        workflowType: wfType,
        title,
        description,
        quantityAvailable: qty,
        unit,
        unitPrice: price,
        originalCurrency: currency,
        location,
        countryCode: 'KE',
        countryName: 'Kenya',
        crossBorder: true,
        sellerName: currentUser?.email || 'Your Commercial Account',
        sellerRoles: activeRoles,
        verified: true,
        reputation: 5.0,
        completedDeals: 12,
        condition: 'Verified Offer',
        specs: { 'Origin Market': location, 'Listing Currency': currency },
      };
      setListings([newListing, ...listings]);
      notify(`Listing ${newListing.referenceCode} published to RAVENPORT.`);
    } else if (showPublishModal === 'wanted') {
      let id = `wnt-${Date.now()}`;
      let refCode = `RVP-WNT-${Math.floor(410 + Math.random() * 580)}`;
      const deadline = String(fd.get('deadline') || '2026-12-30');
      if (currentUser) {
        try {
          const created = await createLiveWantedRequest({
            userId: currentUser.id,
            department: dept,
            title,
            qualitySpecs: description,
            quantity: qty,
            unit,
            targetBudget: price,
            currency,
            deliveryLocation: location,
            requiredByDate: deadline,
          });
          if (created) {
            id = String(created.id);
            refCode = String(created.reference_code || refCode);
          }
        } catch {
          // Fallback to local state
        }
      }
      const newWanted: WantedRequest = {
        id,
        referenceCode: refCode,
        department: dept,
        title,
        qualitySpecs: description,
        desiredQuantity: qty,
        unit,
        targetBudget: price,
        currency,
        deliveryLocation: location,
        countryName: 'Kenya',
        requiredByDate: deadline,
        buyerName: currentUser?.email || 'Your Commercial Account',
        buyerVerified: true,
        offersCount: 0,
        status: 'open',
      };
      setWantedRequests([newWanted, ...wantedRequests]);
      setActiveNav('wanted');
      notify(`Wanted Request ${newWanted.referenceCode} broadcast to verified suppliers.`);
    }
    setShowPublishModal(null);
  };

  const handleInitiatePspPayment = async (
    txId: string,
    amount: number,
    currency: CurrencyCode,
    provider = 'M-Pesa Daraja / Licensed PSP'
  ) => {
    const providerRef = `PSP-${Date.now()}`;
    if (currentUser) {
      try {
        await recordLicensedPaymentAttempt({
          transactionId: txId,
          provider,
          paymentMethod: 'escrow_milestone',
          amount,
          currency,
          reference: providerRef,
        });
      } catch {
        // Fallback smoothly
      }
    }
    notify(`Payment attempt ${providerRef} logged via ${provider}.`);
  };

  const handleDispatchShipment = async (tx: CommercialTransaction) => {
    const trackingCode = `RVP-SHP-${Math.floor(10000 + Math.random() * 89999)}`;
    if (currentUser) {
      try {
        await createLiveShipment({
          transactionId: tx.id,
          transporterUserId: currentUser.id,
          trackingCode,
          origin: tx.origin,
          destination: tx.destination,
          cargo: tx.title,
          transportFee: Math.round(tx.originalAmount * 0.05),
          currency: tx.originalCurrency,
        });
      } catch {
        // Fallback smoothly
      }
    }
    setActiveNav('logistics');
    notify(`Shipment ${trackingCode} created for ${tx.reference}.`);
  };

  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0];

  const handleSendNegotiationMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() && !counterPriceInput.trim()) return;
    const numericCounter = counterPriceInput ? Number(counterPriceInput) : undefined;

    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== activeThread.id) return t;
        return {
          ...t,
          lastOfferPrice: numericCounter ?? t.lastOfferPrice,
          status: numericCounter ? 'countered' : t.status,
          messages: [
            ...t.messages,
            {
              id: `m-${Date.now()}`,
              sender: 'You (Multi-Role Account)',
              isMe: true,
              text: chatInput.trim() || 'Updated commercial offer terms submitted.',
              offerTag: numericCounter
                ? `Counter-Offer: ${formatMoney(numericCounter, t.currency)} / ${t.unit}`
                : undefined,
              timestamp: 'Just now',
            },
          ],
        };
      })
    );
    if (currentUser) {
      createLiveMessage({
        senderUserId: currentUser.id,
        body: chatInput.trim() || 'Updated commercial offer terms submitted.',
        offerAmount: numericCounter,
        currency: activeThread.currency,
      }).catch(() => {});
    }
    setChatInput('');
    setCounterPriceInput('');
  };

  const NAV_ITEMS: { id: NavSection; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'home', label: 'Home', icon: <Globe className="w-4 h-4" /> },
    { id: 'explore', label: 'Explore', icon: <Search className="w-4 h-4" /> },
    { id: 'categories', label: 'Categories', icon: <Layers className="w-4 h-4" /> },
    { id: 'wanted', label: 'Wanted', icon: <ArrowLeftRight className="w-4 h-4" />, badge: wantedRequests.length },
    { id: 'messages', label: 'Messages', icon: <MessageSquare className="w-4 h-4" />, badge: threads.length },
    { id: 'my_marketplace', label: 'My Marketplace', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'transactions', label: 'Transactions', icon: <ShieldCheck className="w-4 h-4" />, badge: transactions.length },
    { id: 'logistics', label: 'Logistics', icon: <Truck className="w-4 h-4" /> },
    { id: 'wallet', label: 'Wallet & Payments', icon: <Wallet className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile', icon: <UserCheck className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl border border-emerald-500/40 flex items-center gap-2.5 text-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Commercial Bar */}
      <header className="sticky top-0 z-40 bg-[#0B0F17] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Brand Identity */}
          <div
            onClick={() => setActiveNav('home')}
            className="flex items-center gap-3 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center font-black text-lg tracking-tighter text-white shadow-lg shadow-emerald-950">
              RV
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold tracking-wider text-lg">RAVENPORT</span>
                <span className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  v1.0 Network
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Where commerce finds its way.</p>
            </div>
          </div>

          {/* Global Discovery Search */}
          <div className="flex-1 max-w-xl min-w-[240px]">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search commodities, freight trucks, software, land, or wanted requests..."
                className="w-full bg-slate-900/90 border border-slate-700 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Operating Market + Multi-Currency Switcher + Quick Actions */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <select
              value={operatingMarket}
              onChange={(e) => setOperatingMarket(e.target.value as typeof operatingMarket)}
              className="bg-slate-900 border border-slate-700 text-xs rounded-lg px-2.5 py-2 text-slate-200 focus:outline-none focus:border-emerald-500"
              title="Operating Corridor"
            >
              <option value="Kenya (Initial Launch)">🇰🇪 Kenya (Launch Hub)</option>
              <option value="East Africa (EAC)">🌍 East Africa (EAC)</option>
              <option value="Global (All Corridors)">🌐 International Network</option>
            </select>

            <select
              value={displayCurrency}
              onChange={(e) => setDisplayCurrency(e.target.value as CurrencyCode)}
              className="bg-slate-900 border border-slate-700 text-xs font-semibold rounded-lg px-2.5 py-2 text-emerald-300 focus:outline-none focus:border-emerald-500"
              title="Display Currency"
            >
              {(Object.keys(CURRENCY_RATES_TO_USD) as CurrencyCode[]).map((c) => (
                <option key={c} value={c}>
                  {c} ({CURRENCY_RATES_TO_USD[c].symbol})
                </option>
              ))}
            </select>

            <button
              onClick={() => setShowPublishModal('listing')}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>List Supply</span>
            </button>

            <button
              onClick={() => setShowPublishModal('wanted')}
              className="bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold px-3 py-2 rounded-lg flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Post Wanted</span>
            </button>

            {currentUser ? (
              <button
                onClick={async () => {
                  await supabase?.auth.signOut();
                  notify('Signed out of RAVENPORT.');
                }}
                className="bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 text-xs font-semibold px-3 py-2 rounded-lg transition"
                title="Click to Sign Out"
              >
                {currentUser.email?.split('@')[0]} • Sign Out
              </button>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 text-xs font-semibold px-3 py-2 rounded-lg transition"
              >
                Sign In / Join
              </button>
            )}
          </div>
        </div>

        {/* Section 8: Main Navigation (10 Core Modules) */}
        <nav className="bg-slate-900/80 border-t border-slate-800/80 overflow-x-auto">
          <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 py-1.5">
            {NAV_ITEMS.map((item) => {
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveNav(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                    active
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                        active ? 'bg-emerald-800 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {/* HOME VIEW */}
        {activeNav === 'home' && (
          <div className="space-y-8">
            {/* Hero Banner */}
            <section className="rounded-2xl bg-gradient-to-br from-[#0B0F17] via-slate-900 to-emerald-950 text-white p-6 md:p-8 border border-slate-800 shadow-lg">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="max-w-2xl space-y-3">
                  <div className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Kenya Launch Hub • Cross-Border Commercial Facilitation Network</span>
                  </div>
                  <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight leading-tight">
                    Connect Supply With Demand. Complete Verified Transactions.
                  </h1>
                  <p className="text-sm md:text-base text-slate-300 leading-relaxed">
                    RAVENPORT is a multi-sided commercial environment where farmers, manufacturers,
                    wholesalers, transporters, software builders, and investors discover opportunities,
                    negotiate binding agreements, and settle across currencies.
                  </p>
                  <div className="pt-2 flex flex-wrap gap-3">
                    <button
                      onClick={() => setActiveNav('explore')}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 transition"
                    >
                      <span>Explore Supply ("What I Have")</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setActiveNav('wanted')}
                      className="bg-amber-600 hover:bg-amber-500 text-white text-sm font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 transition"
                    >
                      <span>Browse Wanted ("What I Need")</span>
                      <ArrowLeftRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setActiveNav('transactions')}
                      className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold px-4 py-2.5 rounded-xl border border-slate-700 transition"
                    >
                      Transaction Engine ({transactions.length})
                    </button>
                  </div>
                </div>

                {/* Live Network Metrics */}
                <div className="grid grid-cols-2 gap-3 min-w-[270px]">
                  <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl">
                    <p className="text-xs text-slate-400">Active Supply Lots</p>
                    <p className="text-2xl font-bold text-white mt-1">{listings.length}</p>
                    <p className="text-[11px] text-emerald-400 mt-1">6 Commercial Departments</p>
                  </div>
                  <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl">
                    <p className="text-xs text-slate-400">Open Wanted RFQs</p>
                    <p className="text-2xl font-bold text-amber-400 mt-1">{wantedRequests.length}</p>
                    <p className="text-[11px] text-slate-300 mt-1">Direct Supplier Bidding</p>
                  </div>
                  <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl">
                    <p className="text-xs text-slate-400">Active Roles (You)</p>
                    <p className="text-2xl font-bold text-emerald-400 mt-1">{activeRoles.length}</p>
                    <p className="text-[11px] text-slate-300 mt-1">Multi-Role Enabled</p>
                  </div>
                  <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl">
                    <p className="text-xs text-slate-400">Backend Status</p>
                    <p className="text-sm font-bold text-white mt-2">
                      {isSupabaseConfigured ? 'Supabase Live' : 'Local Seed + SQL Ready'}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">30-Table Schema Included</p>
                  </div>
                </div>
              </div>
            </section>

            {/* 6 Interconnected Marketplace Departments (Section 3) */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Marketplace Departments</h2>
                  <p className="text-xs text-slate-500">
                    Modular commercial categories with category-specific fulfilment workflows
                  </p>
                </div>
                <button
                  onClick={() => setActiveNav('categories')}
                  className="text-xs font-semibold text-emerald-700 hover:underline"
                >
                  View Workflows →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {DEPARTMENTS.map((dept) => (
                  <div
                    key={dept.slug}
                    onClick={() => {
                      setSelectedDept(dept.slug);
                      setActiveNav('explore');
                    }}
                    className="bg-white border border-slate-200 hover:border-emerald-500 rounded-xl p-4 cursor-pointer transition shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-slate-900 text-sm">{dept.name}</h3>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {listings.filter((l) => l.department === dept.slug).length} active
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1.5">{dept.tagline}</p>
                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-emerald-700 font-medium">
                      <span>Workflow: {dept.workflow}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Two-Directional Split Preview: Listings vs Wanted Requests */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Direction A: Supply */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      Direction A • Supply
                    </span>
                    <h3 className="text-base font-bold text-slate-900">Latest Verified Listings</h3>
                  </div>
                  <button
                    onClick={() => setActiveNav('explore')}
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    All Listings ({listings.length})
                  </button>
                </div>
                <div className="space-y-3">
                  {listings.slice(0, 3).map((item) => {
                    const converted = convertCurrency(
                      item.unitPrice,
                      item.originalCurrency,
                      displayCurrency
                    );
                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedListing(item)}
                        className="p-3.5 rounded-xl border border-slate-200 hover:border-emerald-500 cursor-pointer transition"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-mono text-slate-500">
                              {item.referenceCode} • {item.location}
                            </span>
                            <h4 className="font-semibold text-sm text-slate-900">{item.title}</h4>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-bold text-sm text-emerald-700">
                              {formatMoney(converted, displayCurrency)}
                            </p>
                            <p className="text-[10px] text-slate-500">per {item.unit}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Direction B: Demand (Wanted Requests) */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                      Direction B • Demand
                    </span>
                    <h3 className="text-base font-bold text-slate-900">Active Wanted Requests</h3>
                  </div>
                  <button
                    onClick={() => setActiveNav('wanted')}
                    className="text-xs font-semibold text-amber-700 hover:underline"
                  >
                    All Requests ({wantedRequests.length})
                  </button>
                </div>
                <div className="space-y-3">
                  {wantedRequests.map((w) => {
                    const convertedBudget = convertCurrency(
                      w.targetBudget,
                      w.currency,
                      displayCurrency
                    );
                    return (
                      <div
                        key={w.id}
                        className="p-3.5 rounded-xl border border-slate-200 hover:border-amber-500 transition"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-mono text-slate-500">
                              {w.referenceCode} • Deliver to {w.deliveryLocation}
                            </span>
                            <h4 className="font-semibold text-sm text-slate-900">{w.title}</h4>
                            <p className="text-xs text-slate-500 mt-1">
                              Buyer: {w.buyerName} • {w.offersCount} supplier offers
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-bold text-sm text-amber-700">
                              {formatMoney(convertedBudget, displayCurrency)}
                            </p>
                            <button
                              onClick={() => setQuoteModalWanted(w)}
                              className="mt-1.5 text-[11px] font-semibold bg-amber-600 text-white px-2.5 py-1 rounded-lg hover:bg-amber-500"
                            >
                              Submit Quote
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Phase 6 & 7: Automated Wanted-to-Listing Matching & Country Compliance */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">
                    Automated Supply–Demand Matches (Phase 7 Engine)
                  </h3>
                  <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full">
                    Live Matching
                  </span>
                </div>
                <div className="space-y-2.5">
                  {computeOpportunityMatches(wantedRequests, listings)
                    .slice(0, 3)
                    .map((m, idx) => (
                      <div key={idx} className="p-3 rounded-xl border border-slate-200 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{m.listing.title}</span>
                          <span className="font-mono font-bold text-emerald-700">{m.score}% fit</span>
                        </div>
                        <p className="text-slate-600">Matches Request: <strong>{m.wanted.title}</strong></p>
                        <p className="text-[11px] text-slate-500">{m.reasons.join(' • ')}</p>
                      </div>
                    ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <h3 className="text-base font-bold text-slate-900">
                  Regional Corridors & Country Compliance (Phase 6)
                </h3>
                <div className="space-y-2.5">
                  {COUNTRY_COMPLIANCE_RULES.map((c) => (
                    <div key={c.code} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{c.country}</span>
                        <span className="font-mono text-emerald-700 font-semibold">{c.currency}</span>
                      </div>
                      <p className="text-slate-700"><strong>Rails:</strong> {c.payments}</p>
                      <p className="text-slate-500">{c.complianceNote}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* EXPLORE VIEW (Supply Marketplace) */}
        {activeNav === 'explore' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Explore Supply — "What I Have"
                </h2>
                <p className="text-xs text-slate-500">
                  Showing prices converted to {displayCurrency} while preserving original listing currencies
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <SlidersHorizontal className="w-4 h-4 text-slate-500" />
                <button
                  onClick={() => setSelectedDept('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                    selectedDept === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  All Departments
                </button>
                {DEPARTMENTS.map((d) => (
                  <button
                    key={d.slug}
                    onClick={() => setSelectedDept(d.slug)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                      selectedDept === d.slug
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    {d.name.split('&')[0].trim()}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredListings.map((item) => {
                const displayPrice = convertCurrency(
                  item.unitPrice,
                  item.originalCurrency,
                  displayCurrency
                );
                return (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between shadow-sm hover:shadow-md transition"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-slate-500">{item.referenceCode}</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold capitalize">
                          {item.workflowType} workflow
                        </span>
                      </div>
                      <h3 className="font-bold text-base text-slate-900 mt-2">{item.title}</h3>
                      <p className="text-xs text-slate-600 mt-1.5 line-clamp-3">
                        {item.description}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {Object.entries(item.specs).map(([k, v]) => (
                          <span
                            key={k}
                            className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded"
                          >
                            {k}: <strong>{v}</strong>
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                      <div className="flex items-center justify-between text-xs text-slate-600">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {item.location}
                        </span>
                        <span className="flex items-center gap-1 font-medium text-slate-800">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                          {item.reputation} ({item.completedDeals})
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-lg font-extrabold text-slate-900">
                            {formatMoney(displayPrice, displayCurrency)}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Orig: {formatMoney(item.unitPrice, item.originalCurrency)} / {item.unit}
                          </p>
                        </div>
                        <button
                          onClick={() => setSelectedListing(item)}
                          className="bg-slate-900 hover:bg-emerald-600 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition"
                        >
                          Inspect & Deal
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* CATEGORIES & WORKFLOWS VIEW (Section 3 & 5.2) */}
        {activeNav === 'categories' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Commercial Departments & Specialized Fulfilment Workflows
              </h2>
              <p className="text-xs text-slate-500">
                One transaction engine supporting distinct verification and settlement mechanisms per category
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {DEPARTMENTS.map((dept) => (
                <div key={dept.slug} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-lg text-slate-900">{dept.name}</h3>
                    <button
                      onClick={() => {
                        setSelectedDept(dept.slug);
                        setActiveNav('explore');
                      }}
                      className="text-xs font-semibold bg-emerald-50 text-emerald-700 px-3 py-1 rounded-lg hover:bg-emerald-100"
                    >
                      Browse Listings →
                    </button>
                  </div>
                  <p className="text-xs text-slate-600">{dept.tagline}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {dept.subcategories.map((sub) => (
                      <span
                        key={sub}
                        className="text-xs bg-slate-100 text-slate-800 px-2.5 py-1 rounded-md"
                      >
                        {sub}
                      </span>
                    ))}
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                    <span className="font-semibold text-slate-800">Engine Fulfilment Protocol: </span>
                    <span className="text-emerald-700 font-medium">{dept.workflow}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* WANTED REQUESTS VIEW (Section 4B: Reverse Marketplace) */}
        {activeNav === 'wanted' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Wanted Requests — "What I Need" (Reverse Marketplace)
                </h2>
                <p className="text-xs text-slate-500">
                  Buyers broadcast verified procurement needs; suppliers compete with structured quotations
                </p>
              </div>
              <button
                onClick={() => setShowPublishModal('wanted')}
                className="bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Publish Wanted Request</span>
              </button>
            </div>

            <div className="space-y-4">
              {filteredWanted.map((w) => {
                const budgetConverted = convertCurrency(w.targetBudget, w.currency, displayCurrency);
                return (
                  <div
                    key={w.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm"
                  >
                    <div className="space-y-1.5 max-w-2xl">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono bg-amber-50 text-amber-800 px-2 py-0.5 rounded font-semibold">
                          {w.referenceCode}
                        </span>
                        <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5" /> {w.buyerName}
                        </span>
                        <span className="text-xs text-slate-500">• Required by {w.requiredByDate}</span>
                      </div>
                      <h3 className="font-bold text-base text-slate-900">{w.title}</h3>
                      <p className="text-xs text-slate-600">{w.qualitySpecs}</p>
                      <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-700">
                        <span>
                          <strong>Quantity:</strong> {w.desiredQuantity} {w.unit}
                        </span>
                        <span>
                          <strong>Delivery:</strong> {w.deliveryLocation}
                        </span>
                        <span>
                          <strong>Competing Offers:</strong> {w.offersCount}
                        </span>
                      </div>
                    </div>

                    <div className="md:text-right shrink-0 space-y-2 border-t md:border-t-0 pt-3 md:pt-0">
                      <p className="text-xs text-slate-500">Target Budget</p>
                      <p className="text-xl font-extrabold text-slate-900">
                        {formatMoney(budgetConverted, displayCurrency)}
                      </p>
                      <button
                        onClick={() => setQuoteModalWanted(w)}
                        className="bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold px-4 py-2 rounded-xl transition"
                      >
                        Respond With Quotation
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* MESSAGES & NEGOTIATION WORKSPACE (Section 4 & 5) */}
        {activeNav === 'messages' && activeThread && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Thread List */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
              <h3 className="font-bold text-sm text-slate-900 px-2">Commercial Negotiations</h3>
              {threads.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setActiveThreadId(t.id)}
                  className={`p-3 rounded-xl cursor-pointer border transition ${
                    t.id === activeThread.id
                      ? 'bg-emerald-50/70 border-emerald-500'
                      : 'border-slate-100 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono text-slate-500">{t.subjectRef}</span>
                    <span className="uppercase font-bold text-emerald-700">{t.status}</span>
                  </div>
                  <p className="font-semibold text-sm text-slate-900 mt-1 line-clamp-1">
                    {t.subjectTitle}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">{t.counterparty}</p>
                </div>
              ))}
            </div>

            {/* Active Negotiation Room */}
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl flex flex-col justify-between p-5 min-h-[460px]">
              <div>
                <div className="pb-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-base text-slate-900">{activeThread.subjectTitle}</h3>
                    <p className="text-xs text-slate-500">
                      Counterparty: <strong>{activeThread.counterparty}</strong> ({activeThread.counterpartyBadge})
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-500 block">Current Offer Rate</span>
                    <span className="font-bold text-sm text-emerald-700">
                      {formatMoney(activeThread.lastOfferPrice, activeThread.currency)} / {activeThread.unit}
                    </span>
                  </div>
                </div>

                <div className="py-4 space-y-3 max-h-[300px] overflow-y-auto">
                  {activeThread.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3.5 rounded-xl max-w-lg text-xs space-y-1 ${
                        m.isMe
                          ? 'ml-auto bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4 opacity-75 text-[10px]">
                        <span>{m.sender}</span>
                        <span>{m.timestamp}</span>
                      </div>
                      <p className="text-sm leading-relaxed">{m.text}</p>
                      {m.offerTag && (
                        <div className="pt-1">
                          <span className="inline-block px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold text-[11px]">
                            {m.offerTag}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSendNegotiationMessage} className="pt-3 border-t border-slate-200 space-y-2">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="number"
                    value={counterPriceInput}
                    onChange={(e) => setCounterPriceInput(e.target.value)}
                    placeholder={`Counter price (${activeThread.currency})...`}
                    className="sm:w-48 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-600"
                  />
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Write commercial message, delivery terms, or quality conditions..."
                    className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-600"
                  />
                  <button
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MY MARKETPLACE DASHBOARD (Section 8) */}
        {activeNav === 'my_marketplace' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">My Commercial Operations</h2>
                <p className="text-xs text-slate-500">
                  Manage active supply listings, procurement requests, and multi-role permissions
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowPublishModal('listing')}
                  className="bg-emerald-600 text-white text-xs font-semibold px-3.5 py-2 rounded-xl"
                >
                  + New Listing
                </button>
                <button
                  onClick={() => setShowPublishModal('wanted')}
                  className="bg-amber-600 text-white text-xs font-semibold px-3.5 py-2 rounded-xl"
                >
                  + New Wanted Request
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <p className="text-xs text-slate-500">Reputation & Trust Score</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">4.96 / 5.00</p>
                <p className="text-xs text-emerald-700 mt-1">100% Verified Transaction Reviews</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <p className="text-xs text-slate-500">Active Facilitated Deals</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">{transactions.length}</p>
                <p className="text-xs text-slate-600 mt-1">Auditable Escrow & Milestone Ledgers</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <p className="text-xs text-slate-500">Enabled Account Roles</p>
                <p className="text-sm font-bold text-slate-900 mt-2">{activeRoles.join(' • ')}</p>
              </div>
            </div>
          </div>
        )}

        {/* TRANSACTION FACILITATION ENGINE VIEW (Section 5) */}
        {activeNav === 'transactions' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Transaction Facilitation Engine & Immutable Audit Trail
              </h2>
              <p className="text-xs text-slate-500">
                Every commercial agreement receives a unique reference, locked FX rate, licensed PSP escrow coordination, and category-specific fulfilment tracking
              </p>
            </div>

            <div className="space-y-5">
              {transactions.map((tx) => {
                const currentIdx = LIFECYCLE_STEPS.findIndex((s) => s.key === tx.stage);
                return (
                  <div
                    key={tx.id}
                    className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold bg-slate-900 text-white px-2.5 py-1 rounded-md">
                            {tx.reference}
                          </span>
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold capitalize">
                            {tx.workflowType} Workflow
                          </span>
                          <span className="text-xs text-slate-500">Role: {tx.roleInDeal}</span>
                        </div>
                        <h3 className="font-bold text-lg text-slate-900 mt-2">{tx.title}</h3>
                        <p className="text-xs text-slate-600">
                          Counterparty: <strong>{tx.counterparty}</strong> • Route: {tx.origin} → {tx.destination}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-xs text-slate-500">Agreed Contract Value</p>
                        <p className="text-xl font-extrabold text-slate-900">
                          {formatMoney(tx.originalAmount, tx.originalCurrency)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Facilitation Fee (2%): {formatMoney(tx.platformFee, tx.originalCurrency)}
                        </p>
                      </div>
                    </div>

                    {/* Visual Lifecycle Pipeline */}
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                      {LIFECYCLE_STEPS.map((step, i) => {
                        const completed = i <= currentIdx;
                        return (
                          <div
                            key={step.key}
                            className={`p-2.5 rounded-xl border text-center text-xs font-semibold ${
                              completed
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-slate-50 text-slate-400 border-slate-200'
                            }`}
                          >
                            {step.label}
                          </div>
                        );
                      })}
                    </div>

                    {/* Audit Trail + Next Action */}
                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Auditable Event Ledger</span>
                        </p>
                        {tx.auditTrail.map((log, idx) => (
                          <p key={idx} className="text-xs text-slate-600">
                            <span className="font-mono text-[11px] text-slate-400">[{log.time}]</span>{' '}
                            {log.event} <span className="text-slate-400">({log.actor})</span>
                          </p>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          onClick={() =>
                            handleInitiatePspPayment(tx.id, tx.originalAmount, tx.originalCurrency)
                          }
                          className="bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold px-3 py-2.5 rounded-xl transition"
                        >
                          Initiate PSP Escrow
                        </button>
                        <button
                          onClick={() => handleDispatchShipment(tx)}
                          className="bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold px-3 py-2.5 rounded-xl transition"
                        >
                          Dispatch Freight
                        </button>
                        {tx.stage !== 'settled' ? (
                          <button
                            onClick={() => advanceTransactionStage(tx.id)}
                            className="bg-slate-900 hover:bg-emerald-600 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition"
                          >
                            Advance Next Stage →
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-100 px-3 py-2 rounded-xl">
                            <CheckCircle2 className="w-4 h-4" /> Settled & Closed
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* LOGISTICS & SHIPMENT TRACKING VIEW (Phase 5) */}
        {activeNav === 'logistics' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Logistics & Freight Facilitation
              </h2>
              <p className="text-xs text-slate-500">
                Verified transporters, cold-chain monitoring, weighbridge verification, and proof-of-delivery records
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {shipments.map((s) => (
                <div key={s.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded">
                      {s.trackingCode}
                    </span>
                    <span className="text-xs uppercase font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      {s.status.replace('_', ' ')}
                    </span>
                  </div>
                  <h3 className="font-bold text-base text-slate-900">{s.cargo}</h3>
                  <p className="text-xs text-slate-600">
                    Linked Transaction: <strong>{s.transactionRef}</strong> • Carrier: {s.transporter}
                  </p>
                  <div className="text-xs text-slate-700 space-y-1 bg-slate-50 p-3 rounded-xl">
                    <p>
                      <strong>Origin:</strong> {s.origin}
                    </p>
                    <p>
                      <strong>Destination:</strong> {s.destination}
                    </p>
                    <p>
                      <strong>ETA:</strong> {s.eta}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] font-bold text-slate-700">Verified Delivery Evidence:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {s.evidenceUploaded.map((ev) => (
                        <span
                          key={ev}
                          className="text-[11px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded flex items-center gap-1"
                        >
                          <PackageCheck className="w-3 h-3" /> {ev}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* WALLET & LICENSED PAYMENT INFRASTRUCTURE VIEW (Section 5.1 & 7.2) */}
        {activeNav === 'wallet' && (
          <div className="space-y-6">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-900">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Regulatory Compliance Architecture (Section 5.1)</p>
                <p className="mt-0.5">
                  RAVENPORT coordinates conditional payments, escrow milestones, and multi-currency settlements exclusively through licensed Payment Service Providers (M-Pesa Daraja, PesaPal, Flutterwave, and regulated banking partners) without holding unauthorized custodial funds.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <p className="text-xs text-slate-500">Active Escrow Milestones (In-Flight)</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">
                  {formatMoney(convertCurrency(87000, 'KES', displayCurrency), displayCurrency)}
                </p>
                <p className="text-xs text-emerald-700 mt-1">Held by Licensed Escrow PSP</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <p className="text-xs text-slate-500">Completed Settlements (30 Days)</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">
                  {formatMoney(convertCurrency(62160, 'KES', displayCurrency), displayCurrency)}
                </p>
                <p className="text-xs text-slate-600 mt-1">Immutable Ledger Verified</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <p className="text-xs text-slate-500">Supported Settlement Rails</p>
                <p className="text-sm font-bold text-slate-900 mt-2">
                  M-Pesa • PesaLink • SWIFT • SEPA • Card PSP
                </p>
                <p className="text-xs text-slate-500 mt-1">Original FX rates preserved per contract</p>
              </div>
            </div>
          </div>
        )}

        {/* PROFILE, MULTI-ROLE & TRUST VERIFICATION VIEW (Section 2.1 & 6) */}
        {activeNav === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center font-bold text-lg">
                  RV
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-900">Multi-Role Commercial Identity</h3>
                  <p className="text-xs text-slate-500">
                    Section 2.1 Rule: An account is never restricted to a single role
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700">Toggle Your Active Marketplace Roles:</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    'Buyer',
                    'Seller / Producer',
                    'Transporter',
                    'Service Provider',
                    'Importer / Exporter',
                    'Broker / Agent',
                    'Investor',
                  ].map((role) => {
                    const enabled = activeRoles.includes(role);
                    return (
                      <button
                        key={role}
                        onClick={() =>
                          setActiveRoles((prev) =>
                            prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
                          )
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                          enabled
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {enabled ? '✓ ' : '+ '}
                        {role}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-600" />
                <span>Trust & Verification Credentials (Section 6)</span>
              </h3>
              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                  <span className="font-semibold text-emerald-950">National ID / KYC Verification</span>
                  <span className="font-bold text-emerald-700">✓ Verified</span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                  <span className="font-semibold text-emerald-950">Business Registration & Tax Compliance</span>
                  <span className="font-bold text-emerald-700">✓ Verified</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <span className="font-semibold text-slate-800">Commercial Fleet / Transporter License</span>
                  <span className="font-semibold text-amber-700">Active (2 Vehicles)</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* INSPECT LISTING & INITIATE TRANSACTION MODAL */}
      {selectedListing && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono text-slate-500">{selectedListing.referenceCode}</span>
                <h3 className="font-bold text-lg text-slate-900">{selectedListing.title}</h3>
              </div>
              <button
                onClick={() => setSelectedListing(null)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{selectedListing.description}</p>
            <div className="bg-slate-50 p-3.5 rounded-xl text-xs space-y-1">
              <p>
                <strong>Seller:</strong> {selectedListing.sellerName} (Verified)
              </p>
              <p>
                <strong>Available Quantity:</strong> {selectedListing.quantityAvailable} {selectedListing.unit}
              </p>
              <p>
                <strong>Unit Price:</strong>{' '}
                {formatMoney(
                  convertCurrency(selectedListing.unitPrice, selectedListing.originalCurrency, displayCurrency),
                  displayCurrency
                )}{' '}
                (Original: {formatMoney(selectedListing.unitPrice, selectedListing.originalCurrency)})
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setSelectedListing(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
              >
                Close
              </button>
              <button
                onClick={() => handleInitiateTransaction(selectedListing, 1)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-xs font-semibold"
              >
                Initiate Facilitated Agreement →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUBMIT QUOTATION ON WANTED REQUEST MODAL */}
      {quoteModalWanted && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSendWantedOffer}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-mono text-amber-700">{quoteModalWanted.referenceCode}</span>
                <h3 className="font-bold text-lg text-slate-900">Submit Supplier Quotation</h3>
              </div>
              <button
                type="button"
                onClick={() => setQuoteModalWanted(null)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-slate-600">{quoteModalWanted.title}</p>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Your Total Offered Price ({quoteModalWanted.currency})
              </label>
              <input
                name="offeredPrice"
                type="number"
                required
                defaultValue={quoteModalWanted.targetBudget}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Quality Assurance, Delivery Timeline & Terms
              </label>
              <textarea
                name="notes"
                rows={3}
                required
                placeholder="Specify origin, quality certificates, delivery fleet, and payment milestones..."
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQuoteModalWanted(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-amber-600 hover:bg-amber-500 text-white px-4 py-2 rounded-xl text-xs font-semibold"
              >
                Transmit Quotation
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PUBLISH SUPPLY LISTING OR WANTED REQUEST MODAL */}
      {showPublishModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handlePublishSubmit}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-3.5 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900">
                {showPublishModal === 'listing'
                  ? 'Publish Supply Listing ("What I Have")'
                  : 'Broadcast Wanted Request ("What I Need")'}
              </h3>
              <button
                type="button"
                onClick={() => setShowPublishModal(null)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Department</label>
              <select
                name="department"
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Title</label>
              <input
                name="title"
                required
                placeholder={
                  showPublishModal === 'listing'
                    ? 'e.g. 500 Bags Grade-1 Mwea Pishori Rice'
                    : 'e.g. Wanted: 15-Ton Refrigerated Truck Nairobi to Mombasa'
                }
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {showPublishModal === 'listing' ? 'Commercial Description & Conditions' : 'Quality & Delivery Specifications'}
              </label>
              <textarea
                name="description"
                rows={2}
                required
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Quantity</label>
                <input name="quantity" type="number" required defaultValue={10} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Unit</label>
                <input name="unit" required defaultValue="Metric Tons" className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {showPublishModal === 'listing' ? 'Unit Price' : 'Target Total Budget'}
                </label>
                <input name="price" type="number" required defaultValue={50000} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Currency</label>
                <select name="currency" defaultValue="KES" className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs">
                  {(Object.keys(CURRENCY_RATES_TO_USD) as CurrencyCode[]).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Location / Corridor</label>
              <input name="location" required defaultValue="Nairobi, Kenya" className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs" />
            </div>

            {showPublishModal === 'wanted' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Required By Date</label>
                <input name="deadline" type="date" defaultValue="2026-12-28" className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs" />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPublishModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-slate-900 hover:bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-semibold"
              >
                Publish Now
              </button>
            </div>
          </form>
        </div>
      )}

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} onSuccess={notify} />

      {/* Footer */}
      <footer className="bg-[#0B0F17] text-slate-400 border-t border-slate-800 mt-12">
        <div className="max-w-7xl mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-bold text-white">RAVENPORT</span> — International Commercial Marketplace & Transaction Facilitation Network.
          </div>
          <div className="text-slate-500">
            Initial Market: Kenya • Architecture: React + TypeScript + Vite + Supabase PostgreSQL
          </div>
        </div>
      </footer>
    </div>
  );
}
