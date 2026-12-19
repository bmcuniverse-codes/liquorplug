import {HeaderSearch,Ribbon,StoreDecor} from "./Signature";
import React, { useState, useEffect, useContext, createContext, useRef, useCallback } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowUpRight,
  ArrowRight,
  Search,
  ShoppingBag,
  UserRound,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  Truck,
  ShieldCheck,
  Wine,
  MessageCircle,
  Check,
  Package,
  SlidersHorizontal,
  MapPin,
  LogOut,
} from "lucide-react";
import { api, setCsrf, money, date } from "./api";
import Admin from "./Admin";
import "./styles.css";
import "./enhancements.css";
import "./signature.css";
import "./pwa";
import {Carousel,SocialLinks,PromoBanner,EditorialSection,Advertising,FooterFeatures,InstallApp} from "./StorefrontExtras";
import {mergeProducts} from "../shared/storefront.mjs";
const Context = createContext();
export const useStore = () => useContext(Context);
function Copy({ name, children }) {
  const { settings } = useStore();
  return settings.copy?.[name] ?? children;
}
export function Busy({ text = "Loading…" }) {
  return (
    <div className="loading" role="status">
      <img className="loading-crest" src="/media/identity/crest.webp" alt="" />
      {text}
    </div>
  );
}
export function ErrorBox({ children }) {
  return children ? (
    <div className="error" role="alert">
      {children}
    </div>
  ) : null;
}
export function Field({ label, children, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children || <input {...props} />}
    </label>
  );
}
export function Button({ children, ...props }) {
  return (
    <button className="button" {...props}>
      {children}
    </button>
  );
}
const fallback = (e) => {
  if (!e.currentTarget.src.endsWith("placeholder.svg"))
    e.currentTarget.src = "/placeholder.svg";
};
function needsStamp(url){return !!url&&!url.includes("/media/cutouts/")&&!url.includes("lp-branded-")&&!url.includes("placeholder.svg")}
function App() {
  const [boot, setBoot] = useState(null),
    [error, setError] = useState(""),
    [cart, setCart] = useState(() => {
      try {
        return JSON.parse(localStorage.getItem("lp_cart")) || [];
      } catch {
        return [];
      }
    }),
    [toast, setToast] = useState(""),
    [preview, setPreview] = useState(null);
  const refresh = async () => {
    const b = await api("/bootstrap");
    setCsrf(b.csrf);
    setBoot(b);
    return b;
  };
  useEffect(() => {
    refresh().catch((e) => setError(e.message));
    let last=Date.now();
    const resume=()=>{if(!document.hidden&&Date.now()-last>60000){last=Date.now();refresh().then(()=>window.dispatchEvent(new Event('lp:catalog-refresh'))).catch(()=>{})}};
    document.addEventListener('visibilitychange',resume);window.addEventListener('pageshow',resume);return()=>{document.removeEventListener('visibilitychange',resume);window.removeEventListener('pageshow',resume)};
  }, []);
  useEffect(
    () => localStorage.setItem("lp_cart", JSON.stringify(cart)),
    [cart],
  );
  const notify = (s) => {
    setToast(s);
    setTimeout(() => setToast(""), 3500);
  };
  const add = (p, qty = 1) => {
    setCart((old) => {
      const found = old.find((x) => x.id === p.id);
      const quantity = (found?.qty || 0) + qty;
      if (quantity > p.stock) {
        notify("That quantity is not available.");
        return old;
      }
      notify("Added to your bag");
      return found
        ? old.map((x) => (x.id === p.id ? { ...x, qty: quantity } : x))
        : [
            ...old,
            {
              id: p.id,
              slug: p.slug,
              name: p.name,
              image: p.image,
              size: p.size,
              price: p.price,
              stock: p.stock,
              qty,
            },
          ];
    });
  };
  if (error)
    return (
      <main className="container">
        <h1>Liquor Plug</h1>
        <ErrorBox>{error}</ErrorBox>
        <p>Check the database setup and restart the server.</p>
        <Button onClick={() => location.reload()}>Try again</Button>
      </main>
    );
  if (!boot) return <Busy text="Pouring something good…" />;
  return (
    <Context.Provider
      value={{
        ...boot,
        settings: preview || boot.settings,
        cart,
        setCart,
        add,
        refresh,
        notify,
        preview,
        setPreview,
      }}
    >
      <div className={"signature theme-"+((preview||boot.settings).studio?.season||"signature")}
        style={{
          "--wine": (preview || boot.settings).primary,
          "--ink": (preview || boot.settings).background,
          fontFamily:
            (preview || boot.settings).font === "serif"
              ? "Georgia,serif"
              : undefined,
        }}
      >
        <Shell />
        {toast && (
          <div className="toast" role="status">
            <Check size={17} />
            {toast}
          </div>
        )}
      </div>
    </Context.Provider>
  );
}
function Shell() {
  const { settings, preview, setPreview } = useStore();
  const loc = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = settings.seoTitle;
    const m = document.querySelector('meta[name="description"]');
    if (m) m.content = settings.seoDescription;
  }, [loc.pathname, settings.seoTitle, settings.seoDescription]);
  return (
    <>
      {preview && (
        <div className="preview-bar">
          Draft preview · Only visible in this browser{" "}
          <button onClick={() => setPreview(null)}>Exit preview</button>
        </div>
      )}
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/deals" element={<Shop deals />} />
        <Route path="/categories" element={<Collections kind="categories" />} />
        <Route path="/brands" element={<Collections kind="brands" />} />
        <Route path="/product/:slug" element={<Product />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/account" element={<Account />} />
        <Route path="/wholesale" element={<Wholesale />} />
        <Route path="/track" element={<Track />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/policy/:type" element={<Policy />} />
        <Route path="/developer/*" element={<Admin/>}/>
        <Route path="/admin/*" element={<Admin />} />
        <Route
          path="*"
          element={
            <main className="container">
              <Banner page="shop" />
              <h1>Page not found</h1>
              <Link to="/shop">Back to the collection</Link>
            </main>
          }
        />
      </Routes>
      <StoreDecor/>
      <FooterFeatures />
      <InstallApp />
      <Footer />
      <AgeGate />
    </>
  );
}
function Brand() {
  const { settings } = useStore();
  return (
    <Link className="brand" to="/">
      {(settings.logo||"/media/identity/wordmark.webp") ? (
        <img src={settings.logo||"/media/identity/wordmark.webp"} alt={settings.brand} />
      ) : (
        <>
          <span className="brand-icon">
            <Wine size={24} />
          </span>
          <span>
            LIQUOR
            <span className="brand-bottom">
              PLUG<span className="brand-dot">®</span>
            </span>
          </span>
        </>
      )}
    </Link>
  );
}
function Header() {
  const { settings, cart, user, refresh } = useStore();
  const [open,setOpen]=useState(false),[searching,searchOpen]=useState(false),[hidden,hide]=useState(false);
  useEffect(()=>{let last=scrollY,t;const scroll=()=>{if(Math.abs(scrollY-last)<6)return;hide(scrollY>150&&scrollY>last);last=scrollY;clearTimeout(t);t=setTimeout(()=>hide(false),400)};window.addEventListener('scroll',scroll,{passive:true});return()=>{clearTimeout(t);window.removeEventListener('scroll',scroll)}},[]);
  const nav = useNavigate();
  const location = useLocation();
  useEffect(()=>{setOpen(false);searchOpen(false)},[location.pathname]);
  const search = (e) => {
    e.preventDefault();
    nav(
      "/shop?q=" + encodeURIComponent(new FormData(e.currentTarget).get("q")),
    );
  };
  return (
    <>
      <SocialLinks placement="top"/>
      <div className="announcement">
        <span>
          <Copy name="announcement">Good company deserves a great pour.</Copy>
        </span>
        <Link to="/wholesale">
          Wholesale? Let’s talk <ArrowUpRight size={13} />
        </Link>
      </div>
      <header className={"header"+(hidden&&!searching&&!open?" header-away":"")}>
        <div className="header-inner">
          <button
            className="icon mobile-only"
            aria-label="Open menu"
            onClick={() => setOpen(true)}
          >
            <Menu />
          </button>
          <Brand />
          <nav className="desktop-nav">
            {settings.navigation.map((l, i) => (
              <Link key={i} to={l.href}>
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="header-actions">
            <button className="icon search-toggle" aria-label="Search drinks" aria-expanded={searching} aria-controls="inline-search" onClick={()=>searchOpen(!searching)}><Search/></button>
            <Link className="icon" to="/account" aria-label="Account">
              <UserRound />
            </Link>
            <Link
              className="icon bag-icon"
              to="/cart"
              aria-label={`Bag with ${cart.reduce((a, p) => a + p.qty, 0)} items`}
            >
              <ShoppingBag />
              <span>{cart.reduce((a, p) => a + p.qty, 0)}</span>
            </Link>
          </div>
        </div>
        {searching&&<HeaderSearch close={()=>searchOpen(false)}/>}
      </header>
      {open && (
        <div className="drawer-backdrop" onClick={() => setOpen(false)}>
          <nav className="drawer" onClick={(e) => e.stopPropagation()}>
            <button
              className="icon"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
            >
              <X />
            </button>
            <Brand />
            {settings.navigation.map((l, i) => (
              <Link key={i} to={l.href}>
                {l.label}
                <ArrowUpRight size={18} />
              </Link>
            ))}
            <Link to="/deals">Promotions</Link>
            <Link to="/track">Track an order</Link>
            <Link to="/contact">Contact</Link>
            {["developer","owner", "manager", "staff"].includes(user?.role) && (
              <Link to={user?.role==="developer"?"/developer":"/admin"}>Store dashboard</Link>
            )}
          </nav>
        </div>
      )}
    </>
  );
}
export function Banner(props) { return <Carousel {...props}/>; }
function Perks() {
  return (
    <div className="perks">
      <span>
        <Wine />
        <b>Find your favourites</b>
        <small>Spirits, wines & more</small>
      </span>
      <span>
        <Truck />
        <b>Lagos delivery</b>
        <small>Check your area at checkout</small>
      </span>
      <span>
        <ShieldCheck />
        <b>Secure checkout</b>
        <small>Powered by Paystack</small>
      </span>
      <span>
        <MessageCircle />
        <b>Order your way</b>
        <small>Online or on WhatsApp</small>
      </span>
    </div>
  );
}
function SectionTitle({ title, subtitle, to }) {
  return (
    <div className="section-title">
      <div>
        <p className="eyebrow">CURATED BY LIQUOR PLUG</p>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {to && (
        <Link className="text-link" to={to}>
          View all <ArrowUpRight size={17} />
        </Link>
      )}
    </div>
  );
}
function Home() {
  const { settings, categories, brands } = useStore();
  return (
    <main>
      <Banner />
      <Perks />
      <div className="container">
        {settings.sections
          .filter((s) => s.visible)
          .map((s, i) =>
            s.type === "categories" ? (
              <section className="section" key={i}>
                <SectionTitle {...s} to="/categories" />
                <div className="category-row">
                  {categories.slice(0, 8).map((c, i) => (
                    <Link
                      to={"/shop?category=" + encodeURIComponent(c.name)}
                      className="category-card"
                      key={c.id}
                    >
                      <div className={"category-art tone-" + (i % 4)}>
                        {c.image && c.image !== "/placeholder.svg" ? (
                          <img src={c.image} alt="" onError={fallback} />
                        ) : (
                          <Wine size={42} />
                        )}
                      </div>
                      <span>{c.name}</span>
                      <ArrowUpRight size={16} />
                    </Link>
                  ))}
                </div>
              </section>
            ) : s.type === "featured" ? (
              <section className="section" key={i}>
                <SectionTitle {...s} to="/shop" />
                <Ribbon/>
                <PromoBanner index={0}/>
              </section>
            ) : s.type === "discovery" || s.type === "recipes" ? (
              <EditorialSection key={i} section={s} recipes={s.type==="recipes"}/>
            ) : s.type === "advertise" ? (
              <Advertising key={i} section={s}/>
            ) : s.type === "wholesale" ? (
              <section className="wholesale-strip" key={i}>
                <div>
                  <p className="eyebrow">FOR THE BIGGER OCCASIONS</p>
                  <h2>{s.title}</h2>
                  <p>{s.subtitle}</p>
                  <Link className="button cream" to="/wholesale">
                    Become a wholesale partner <ArrowUpRight size={16} />
                  </Link>
                </div>
                <span className="big-amp">&</span>
              </section>
            ) : (
              <section className="section" key={i}>
                <SectionTitle {...s} to="/brands" />
                <Ribbon brandsOnly/>
              </section>
            ),
          )}
      </div>
    </main>
  );
}
export function ProductCard({ p }) {
  const { add, user } = useStore();
  const sale =
    p.sale_price !== null &&
    (!p.sale_start || Date.now() >= Number(p.sale_start)) &&
    (!p.sale_end || Date.now() <= Number(p.sale_end));
  return (
    <article className="product-card">
      <Link to={"/product/" + p.slug} className={"product-image "+(needsStamp(p.image)?"stamp-photo":"")}>
        {sale && <span className="badge">Special price</span>}
        <img
          src={p.image}
          alt={p.name}
          loading="lazy"
          width="320"
          height="360"
          onError={fallback}
        />
        {p.stock <= 0 && (
          <span className="stock-tag">Stock confirmation needed</span>
        )}
      </Link>
      <div className="product-info">
        <p className="product-category">{p.category}</p>
        <Link to={"/product/" + p.slug}>
          <h3>{p.name}</h3>
        </Link>
        <span className="product-size">{p.size || "See product details"}</span>
        <div className="price-line">
          <b>{money(sale ? p.sale_price : p.price)}</b>
          {sale && <del>{money(p.price)}</del>}
        </div>
        {user?.wholesale_status === "approved" &&
          p.wholesale_price !== null && (
            <small className="wholesale-price">
              Wholesale {money(p.wholesale_price)} / unit
            </small>
          )}
        <button
          className="add-button"
          disabled={p.stock <= 0}
          onClick={() => add(p)}
        >
          {p.stock > 0 ? "Add to bag" : "View availability"}
          <Plus size={16} />
        </button>
      </div>
    </article>
  );
}
function Shop({ deals = false }) {
  const { categories, brands, user } = useStore();
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null),[error, setError] = useState(""),[filters, setFilters] = useState(false),[loading,setLoading]=useState(false),[autoLoad,setAutoLoad]=useState(true);
  const sentinel=useRef(null),active=useRef(null),busy=useRef(false),generation=useRef(0),state=useRef(null);
  const query=new URLSearchParams(params);query.delete('page');query.set('limit','20');if(deals)query.set('deals','true');
  const key=query.toString()+'|'+(user?.id||'guest')+'|'+(user?.wholesale_status||'');
  const requestPage=useCallback(async(page,replace=false)=>{
    if(busy.current)return;
    busy.current=true;setLoading(true);setError('');
    const version=generation.current;
    const controller=new AbortController();active.current=controller;
    const q=new URLSearchParams(key.split('|')[0]);q.set('page',String(page));
    try{
      const result=await api('/products?'+q,{signal:controller.signal});
      if(version!==generation.current)return;
      const next={...result,products:replace?result.products:mergeProducts(state.current?.products||[],result.products)};
      state.current=next;setData(next);
    }catch(e){if(e.name!=='AbortError'&&version===generation.current)setError(e.message);}
    finally{if(version===generation.current){busy.current=false;setLoading(false);}}
  },[key]);
  useEffect(()=>{
    generation.current++;active.current?.abort();busy.current=false;state.current=null;setData(null);setError('');requestPage(1,true);
    return()=>{generation.current++;active.current?.abort();busy.current=false;};
  },[requestPage]);
  const more=!!data&&data.page<data.pages;
  useEffect(()=>{
    if(!more||!autoLoad||error||loading||!sentinel.current||!('IntersectionObserver' in window))return;
    const observer=new IntersectionObserver(entries=>{if(entries[0].isIntersecting)requestPage((state.current?.page||0)+1);},{rootMargin:'0px 0px 380px 0px'});
    observer.observe(sentinel.current);return()=>observer.disconnect();
  },[more,autoLoad,error,loading,data?.page,requestPage]);
  const change = (key, v) => {
    const p = new URLSearchParams(params);
    v ? p.set(key, v) : p.delete(key);
    if (key !== "page") p.delete("page");
    setParams(p);
  };
  return (
    <main>
      <Banner page={deals ? "deals" : "shop"} />
      <div className="container section">
        <div className="shop-heading">
          <div>
            <p className="eyebrow">THE COLLECTION</p>
            <h2>
              <Copy name={deals ? "dealsTitle" : "shopTitle"}>
                {deals
                  ? "A little more to celebrate."
                  : "Find your next favourite."}
              </Copy>
            </h2>
            <p>
              {data
                ? `${data.total} drinks to discover`
                : "Discover our selection"}
            </p>
          </div>
          <button
            className="button outline filter-toggle"
            onClick={() => setFilters(!filters)}
          >
            <SlidersHorizontal size={17} /> Filters
          </button>
        </div>
        <div className="shop-layout">
          <aside className={"filters " + (filters ? "filters-open" : "")}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                change("q", new FormData(e.currentTarget).get("q"));
              }}
            >
              <Field label="Search">
                <div className="search-field">
                  <input
                    name="q"
                    defaultValue={params.get("q") || ""}
                    placeholder="Search drinks"
                  />
                  <button aria-label="Search">
                    <Search size={18} />
                  </button>
                </div>
              </Field>
            </form>
            <Field label="Category">
              <select
                value={params.get("category") || ""}
                onChange={(e) => change("category", e.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.id}>{c.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Brand">
              <select
                value={params.get("brand") || ""}
                onChange={(e) => change("brand", e.target.value)}
              >
                <option value="">All brands</option>
                {brands.map((b) => (
                  <option key={b.id}>{b.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Bottle size">
              <input
                placeholder="e.g. 70cl"
                value={params.get("size") || ""}
                onChange={(e) => change("size", e.target.value)}
              />
            </Field>
            <div className="form-row">
              <Field
                label="Min ₦"
                type="number"
                min="0"
                value={(params.get("min") || 0) / 100 || ""}
                onChange={(e) =>
                  change(
                    "min",
                    e.target.value ? Number(e.target.value) * 100 : "",
                  )
                }
              />
              <Field
                label="Max ₦"
                type="number"
                min="0"
                value={(params.get("max") || 0) / 100 || ""}
                onChange={(e) =>
                  change(
                    "max",
                    e.target.value ? Number(e.target.value) * 100 : "",
                  )
                }
              />
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={params.get("inStock") === "true"}
                onChange={(e) =>
                  change("inStock", e.target.checked ? "true" : "")
                }
              />{" "}
              In stock only
            </label>
            <button className="text-link" onClick={() => setParams({})}>
              Clear filters
            </button>
          </aside>
          <div className="shop-results">
            <div className="sort-bar">
              <span>
                {params.get("q")
                  ? `Results for “${params.get("q")}”`
                  : deals
                    ? "Current offers"
                    : "Made for good company"}
              </span>
              <select
                aria-label="Sort products"
                value={params.get("sort") || "featured"}
                onChange={(e) => change("sort", e.target.value)}
              >
                <option value="featured">Featured</option>
                <option value="bestsellers">Bestsellers</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
                <option value="name">Name A–Z</option>
                <option value="newest">Newest</option>
              </select>
            </div>
            <ErrorBox>{error}</ErrorBox>
            {!data&&error&&<button className="button outline" onClick={()=>requestPage(1,true)}>Try again</button>}
            {!data && !error ? (
              <Busy />
            ) : data?.products.length ? (
              <>
                <div className="product-grid shop-grid">
                  {data.products.map((p,i) => <React.Fragment key={p.id}>
                    <ProductCard p={p}/>
                    {(i+1)%20===0&&(i+1<data.total)&&<PromoBanner index={Math.floor(i/20)}/>}
                  </React.Fragment>)}
                </div>
                <div className="load-more" ref={sentinel}>
                  <p aria-live="polite">Showing {data.products.length} of {data.total} products</p>
                  {loading?<Busy text="Finding more favourites…"/>:more?<button className="button outline" onClick={()=>requestPage(data.page+1)}>{error?'Try again':'Load more drinks'}</button>:<span>You’ve explored this selection.</span>}
                  {more&&<button className="auto-load-toggle" aria-pressed={autoLoad} onClick={()=>setAutoLoad(!autoLoad)}>{autoLoad?'Pause automatic loading to explore the footer':'Resume automatic loading'}</button>}
                </div>
              </>
            ) : (
              <div className="empty">
                <Wine size={38} />
                <h3>No matching drinks</h3>
                <p>Try another filter or search term.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
function Collections({ kind }) {
  const store = useStore();
  return (
    <main>
      <Banner page={kind} />
      <section className="container section">
        <SectionTitle
          title={
            <Copy name={kind === "brands" ? "brandsTitle" : "categoriesTitle"}>
              {kind === "brands"
                ? "Find your favourite label."
                : "Choose your kind of occasion."}
            </Copy>
          }
        />
        <div className="collection-grid">
          {store[kind].map((c, i) => (
            <Link
              to={
                "/shop?" +
                (kind === "brands" ? "brand" : "category") +
                "=" +
                encodeURIComponent(c.name)
              }
              key={c.id}
            >
              <div className={"collection-art tone-" + (i % 4)}>
                {c.image && c.image !== "/placeholder.svg" ? (
                  <img src={c.image} alt="" loading="lazy" onError={fallback} />
                ) : kind === "brands" ? (
                  <span>{c.name.slice(0, 2).toUpperCase()}</span>
                ) : (
                  <Wine size={52} />
                )}
              </div>
              <span>
                {c.name}
                <ArrowUpRight size={18} />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
function Product() {
  const location = useLocation(),
    { add, user } = useStore();
  const [p, setP] = useState(null),
    [error, setError] = useState(""),
    [qty, setQty] = useState(1),
    [image, setImage] = useState(""),
    [related, setRelated] = useState([]);
  useEffect(() => {
    setP(null);
    setError("");
    api("/products/" + location.pathname.split("/").pop())
      .then((p) => {
        setP(p);
        setImage(p.image);
        setQty(1);
        document.title = p.name + " · Liquor Plug";
        api(
          "/products?category=" + encodeURIComponent(p.category) + "&limit=5",
        ).then((d) =>
          setRelated(d.products.filter((x) => x.id !== p.id).slice(0, 4)),
        );
      })
      .catch((e) => setError(e.message));
  }, [location.pathname]);
  if (error)
    return (
      <main className="container section">
        <ErrorBox>{error}</ErrorBox>
      </main>
    );
  if (!p) return <Busy />;
  const sale =
    p.sale_price !== null &&
    (!p.sale_start || Date.now() >= Number(p.sale_start)) &&
    (!p.sale_end || Date.now() <= Number(p.sale_end));
  return (
    <main>
      <Banner page="product" compact />
      <div className="container section">
        <p className="breadcrumb">
          <Link to="/shop">Shop</Link> / {p.category} / {p.name}
        </p>
        <div className="product-detail">
          <div>
            <div className={needsStamp(image)?"detail-art stamp-photo":"detail-art"}><img
              className="detail-image"
              src={image}
              alt={p.name}
              onError={fallback}
            />
            </div><div className="gallery-thumbs">
              {[p.image, ...p.gallery].map((im, i) => (
                <button
                  key={i}
                  onClick={() => setImage(im)}
                  aria-label={"View image " + (i + 1)}
                >
                  <img src={im} alt="" onError={fallback} />
                </button>
              ))}
            </div>
          </div>
          <div className="detail-copy">
            <p className="eyebrow">{p.brand || p.category}</p>
            <h1>{p.name}</h1>
            <p>
              {p.size} · {p.category}
            </p>
            <small className="help">Packaging may vary. The size listed above is the size you are ordering.</small>
            <div className="detail-price">
              {money(sale ? p.sale_price : p.price)}
              {sale && <del>{money(p.price)}</del>}
            </div>
            {user?.wholesale_status === "approved" &&
              p.wholesale_price !== null && (
                <p className="wholesale-price">
                  Wholesale {money(p.wholesale_price)} per unit · Minimum{" "}
                  {p.wholesale_min}
                </p>
              )}
            <p className="description">
              {p.description ||
                "Explore this selection from the Liquor Plug collection. Contact us for product specifications and current availability."}
            </p>
            <p>
              {p.stock > 0 ? (
                <>
                  <span className="dot" /> {p.stock} units available
                </>
              ) : (
                "Stock confirmation needed — contact us for availability."
              )}
            </p>
            <div className="purchase-row">
              <Quantity value={qty} max={p.stock || 1} onChange={setQty} />
              <Button disabled={!p.stock} onClick={() => add(p, qty)}>
                Add to bag <ShoppingBag size={17} />
              </Button>
            </div>
            <div className="detail-perks">
              <p>
                <Truck size={17} /> Delivery fees calculated at checkout.
              </p>
              <p>
                <ShieldCheck size={17} /> Secure payments. Adult recipients
                only.
              </p>
              <p>SKU: {p.sku}</p>
            </div>
          </div>
        </div>
        <section className="section">
          <SectionTitle
            title="Keep good company."
            subtitle="Something else you might enjoy."
          />
          <div className="product-grid">
            {related.map((x) => (
              <ProductCard p={x} key={x.id} />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
function Quantity({ value, onChange, max = 10000 }) {
  return (
    <div className="quantity">
      <button
        aria-label="Decrease quantity"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        <Minus size={14} />
      </button>
      <input
        type="number"
        aria-label="Quantity"
        value={value}
        min="1"
        max={max}
        onChange={(e) =>
          onChange(Math.max(1, Math.min(max, Number(e.target.value) || 1)))
        }
      />
      <button
        aria-label="Increase quantity"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        <Plus size={14} />
      </button>
    </div>
  );
}
function Cart() {
  const { cart, setCart } = useStore();
  const total = cart.reduce((a, x) => a + x.qty * x.price, 0);
  return (
    <main>
      <Banner page="cart" compact />
      <section className="container section">
        <h1>
          <Copy name="cartTitle">Your bag</Copy>{" "}
          <span className="muted">({cart.length})</span>
        </h1>
        {!cart.length ? (
          <div className="empty">
            <ShoppingBag size={42} />
            <h2>Something good belongs here.</h2>
            <Link className="button" to="/shop">
              Explore the collection <ArrowUpRight size={17} />
            </Link>
          </div>
        ) : (
          <div className="checkout-layout">
            <div>
              {cart.map((p) => (
                <article className="cart-item" key={p.id}>
                  <img src={p.image} alt="" onError={fallback} />
                  <div>
                    <Link to={"/product/" + p.slug}>
                      <h3>{p.name}</h3>
                    </Link>
                    <p>
                      {p.size} · {money(p.price)}
                    </p>
                    <Quantity
                      value={p.qty}
                      max={Math.max(p.stock, p.qty)}
                      onChange={(qty) =>
                        setCart(
                          cart.map((x) => (x.id === p.id ? { ...x, qty } : x)),
                        )
                      }
                    />
                  </div>
                  <div>
                    <strong>{money(p.price * p.qty)}</strong>
                    <button
                      className="remove"
                      onClick={() => setCart(cart.filter((x) => x.id !== p.id))}
                    >
                      Remove
                    </button>
                  </div>
                </article>
              ))}
            </div>
            <aside className="summary">
              <p className="eyebrow">YOUR ORDER</p>
              <h2>The good stuff, together.</h2>
              <div className="summary-line">
                <span>Estimated item total</span>
                <b>{money(total)}</b>
              </div>
              <p>
                Current prices, discounts and delivery are confirmed securely at
                checkout.
              </p>
              <Link className="button" to="/checkout">
                Continue to checkout <ArrowRight size={18} />
              </Link>
              <Link className="text-link" to="/shop">
                Continue shopping
              </Link>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}
function Checkout() {
  const { cart, setCart, zones, settings, user, paymentsConfigured, notify, refresh } =
    useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({
      name: user?.name || "",
      email: user?.email || "",
      phone: user?.phone || "",
      address: "",
      zoneId: "",
      note: "",
      coupon: "",
      ageConfirmed: false,
      pricing: "retail",
      channel: paymentsConfigured && user?.email ? "paystack" : "whatsapp",
    }),
    [fulfillment, setFulfillment] = useState("delivery"),
    [lga, setLga] = useState(""),
    [quote, setQuote] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [key, setKey] = useState(() => crypto.randomUUID());
  const body = () => ({
    ...form,
    items: cart.map(({ id, qty }) => ({ id, qty })),
    idempotencyKey: key,
  });
  const [signup,setSignup]=useState(false),[password,setPassword]=useState(''),[offer,setOffer]=useState(''),[quoteError,setQuoteError]=useState(''),[payLink,setPayLink]=useState(null);
  const lock=useRef(false);
  const field=(k,v)=>setForm(prev=>({...prev,[k]:v}));
  const quoteKey=JSON.stringify({zoneId:form.zoneId,pricing:form.pricing,coupon:form.coupon,items:cart.map(({id,qty})=>({id,qty}))});
  const currentQuote=quote?.key===quoteKey?quote:null;
  useEffect(()=>{let alive=true;setQuoteError('');if(!cart.length)return;
    const timer=setTimeout(()=>api('/orders/quote',{method:'POST',body:JSON.parse(quoteKey)}).then(r=>{if(alive)setQuote({...r,key:quoteKey})}).catch(e=>{if(alive)setQuoteError(e.message)}),150);
    return()=>{alive=false;clearTimeout(timer)};
  },[quoteKey]);
  const canPlaceOrder=!!currentQuote&&!busy&&(
    fulfillment==="pickup"&&settings.pickupEnabled||
    fulfillment==="delivery"&&!!form.zoneId&&form.zoneId!=="pickup"&&!!form.address.trim()
  );
  const place=async(e)=>{
    e.preventDefault();if(lock.current||!canPlaceOrder)return;lock.current=true;setBusy(true);setError('');
    const tab=form.channel==='paystack'&&currentQuote.total>0?window.open('about:blank','_blank'):null;
    if(tab)tab.opener=null;
    let order;
    try{
      if(!user&&signup){await api('/auth/register',{method:'POST',body:{name:form.name,email:form.email,password}});const auth=await api('/auth/login',{method:'POST',body:{email:form.email,password}});setCsrf(auth.csrf);await refresh();setPassword('');}
      order=await api('/orders',{method:'POST',body:{...body(),address:fulfillment==="delivery"?form.address:"",expectedTotal:currentQuote.total}});
      localStorage.setItem('lp_order_'+order.ref,order.token);sessionStorage.setItem('lp_last_order',order.ref);
      if(!form.email.trim()&&!form.phone.trim())window.alert(`No email address or phone number was provided. Save your tracking number: ${order.ref}. You will need it to check your order.`);
      if(!order.total){tab?.close();navigate('/track?ref='+order.ref)}else if(form.channel==='paystack'){
        const payment=await api('/orders/'+order.ref+'/pay',{method:'POST',orderToken:order.token});
        if(tab&&!tab.closed){tab.location.replace(payment.url);navigate('/track?ref='+order.ref);}
        else setPayLink({url:payment.url,ref:order.ref});
      }else navigate('/track?ref='+order.ref,{state:{whatsappUrl:order.whatsappUrl}});
      setCart([]);
    }catch(e){tab?.close();if(order){setCart([]);notify(e.message);navigate('/track?ref='+order.ref);}else setError(e.message);}
    finally{lock.current=false;setBusy(false);}
  };
  return (
    <main>
      <Banner page="checkout" compact />
      <section className="container section">
        <h1>
          <Copy name="checkoutTitle">A great choice.</Copy>
        </h1>
        <p>
          <Copy name="checkoutIntro">Let’s get your order ready.</Copy>
        </p>
        {payLink?<section className="form-panel"><h2>Continue to Paystack</h2><p>Your browser blocked the new tab. Your order is already saved.</p><a className="button" href={payLink.url} target="_blank" rel="noopener">Open secure payment</a> <Link to={"/track?ref="+payLink.ref}>Track order</Link></section>:!cart.length ? (
          <Link className="button" to="/shop">
            Your bag is empty. Browse drinks.
          </Link>
        ) : (
          <form className="checkout-layout" onSubmit={place}>
            <div className="form-panel">
              <h2>Contact & delivery</h2>
              <div className="form-row">
                <Field
                  label="Full name"
                  value={form.name}
                  required
                  autoComplete="name"
                  onChange={(e) => field("name", e.target.value)}
                />
                <Field
                  label="Email address"
                  type="email"
                  value={form.email}
                  required={signup}
                  autoComplete="email"
                  onChange={(e) => {
                    field("email", e.target.value);
                    if (!e.target.value && form.channel === "paystack") field("channel", "whatsapp");
                  }}
                />
              </div>
              {!user&&<><label className="check"><input type="checkbox" checked={signup} onChange={e=>{setSignup(e.target.checked);setPassword('')}}/>Create an account to track my orders (optional)</label>{signup&&<Field label="Choose a password (12+ characters)" type="password" minLength={12} required value={password} autoComplete="new-password" onChange={e=>setPassword(e.target.value)}/>}</>}
              <Field
                label="Phone number"
                type="tel"
                value={form.phone}
                autoComplete="tel"
                onChange={(e) => field("phone", e.target.value)}
              />
              <h2>Choose how to receive your order</h2>
              <div className="fulfillment-options" role="group" aria-label="Fulfillment method">
                <button
                  type="button"
                  className={"button " + (fulfillment === "delivery" ? "" : "outline")}
                  aria-pressed={fulfillment === "delivery"}
                  onClick={() => {
                    setFulfillment("delivery");
                    setLga("");
                    field("zoneId", "");
                  }}
                >
                  <Truck size={17} /> Delivery
                </button>
                {settings.pickupEnabled && (
                  <button
                    type="button"
                    className={"button " + (fulfillment === "pickup" ? "" : "outline")}
                    aria-pressed={fulfillment === "pickup"}
                    onClick={() => {
                      setFulfillment("pickup");
                      setLga("");
                      field("zoneId", "pickup");
                    }}
                  >
                    <Package size={17} /> Store pickup
                  </button>
                )}
              </div>
              {fulfillment === "delivery" ? (
                <>
                  <Field label="Delivery LGA">
                    <select
                      required
                      value={lga}
                      onChange={(e) => {
                        setLga(e.target.value);
                        field("zoneId", "");
                      }}
                    >
                      <option value="">Choose your location</option>
                      {[...new Set(zones.map((z) => z.lga))].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </Field>
                  {lga && (
                    <Field label="Delivery area">
                      <select
                        required
                        value={form.zoneId}
                        onChange={(e) => field("zoneId", e.target.value)}
                      >
                        <option value="">Select an available area</option>
                        {zones
                          .filter((z) => z.lga === lga && z.enabled)
                          .map((z) => (
                            <option value={z.id} key={z.id}>
                              {z.neighbourhood || z.lga} · {money(z.fee)}
                            </option>
                          ))}
                      </select>
                      {!zones.some((z) => z.lga === lga && z.enabled) && (
                        <span className="error">
                          This area is not yet available. Contact us on WhatsApp.
                        </span>
                      )}
                    </Field>
                  )}
                  <Field label="Full address & landmark">
                    <textarea
                      required
                      minLength={4}
                      value={form.address}
                      autoComplete="street-address"
                      onChange={(e) => field("address", e.target.value)}
                    />
                  </Field>
                </>
              ) : (
                <p className="pickup-instructions">
                  {settings.pickupInstructions}
                  <br />
                  {settings.address}
                </p>
              )}
              {form.zoneId && form.zoneId !== "pickup" && (
                <p className="help">
                  {zones.find((z) => z.id === form.zoneId)?.eta}
                </p>
              )}
              <Field label="Order notes (optional)">
                <textarea
                  value={form.note}
                  onChange={(e) => field("note", e.target.value)}
                />
              </Field>
              {user?.wholesale_status === "approved" && (
                <Field label="Order pricing">
                  <select
                    value={form.pricing}
                    onChange={(e) => field("pricing", e.target.value)}
                  >
                    <option value="retail">Retail</option>
                    <option value="wholesale">
                      Wholesale (approved account)
                    </option>
                  </select>
                </Field>
              )}
              <fieldset className="coupon-box"><legend>Have a coupon code?</legend><p>Enter it here to see your discount before paying.</p><div className="coupon-entry"><input aria-label="Coupon code" placeholder="Enter code" value={offer} onChange={e=>{setOffer(e.target.value.toUpperCase());field('coupon','')}}/><button type="button" className="button" disabled={!offer.trim()} onClick={()=>field('coupon',offer.trim())}>Apply</button></div>{form.coupon&&currentQuote&&<p>Code applied: −{money(currentQuote.discount)}</p>}</fieldset>
              <h2>How would you like to order?</h2>
              <label className="payment-option">
                <input
                  type="radio"
                  name="channel"
                  checked={form.channel === "paystack"}
                  disabled={!paymentsConfigured || !form.email}
                  onChange={() => field("channel", "paystack")}
                />
                <div>
                  <b>Pay securely online</b>
                  <small>
                    {paymentsConfigured && !form.email
                      ? "Enter an email address for Paystack, or choose WhatsApp ordering."
                      : paymentsConfigured
                      ? "Card, transfer and available Paystack payment options"
                      : "Online payment setup is pending"}
                  </small>
                </div>
                <ShieldCheck />
              </label>
              <label className="payment-option">
                <input
                  type="radio"
                  name="channel"
                  checked={form.channel === "whatsapp"}
                  onChange={() => field("channel", "whatsapp")}
                />
                <div>
                  <b>Complete on WhatsApp</b>
                  <small>Your order is saved before you open the chat.</small>
                </div>
                <MessageCircle />
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  required
                  checked={form.ageConfirmed}
                  onChange={(e) => field("ageConfirmed", e.target.checked)}
                />{" "}
                I am 18 or older and agree to the{" "}
                <Link to="/policy/terms">store terms</Link>.
              </label>
              {fulfillment==="delivery"&&!form.zoneId&&<p className="help">Your item total is shown below. Choose a delivery area to add its fee.</p>}
              <ErrorBox>{error}</ErrorBox>
              <ErrorBox>{quoteError}</ErrorBox><Button disabled={!canPlaceOrder}>{busy?'Preparing your order…':form.channel==='paystack'?'Checkout with Paystack ↗':'Place WhatsApp order'}</Button>
            </div>
            <div className="mobile-total" aria-live="polite"><span>Order total</span><b>{currentQuote?money(currentQuote.total):"Calculating…"}</b></div>
            <aside className="summary">
              <p className="eyebrow">YOUR SELECTION</p>
              {cart.map((x) => (
                <div className="summary-line" key={x.id}>
                  <span>
                    {x.qty} × {x.name}
                  </span>
                </div>
              ))}
              <div aria-live="polite"><div className="summary-line"><span>Items</span><b>{money(currentQuote?.subtotal??cart.reduce((n,x)=>n+x.price*x.qty,0))}</b></div><div className="summary-line"><span>{fulfillment==="pickup"?"Pickup":"Delivery"}</span><b>{fulfillment==="pickup"?"Free":currentQuote&&form.zoneId?money(currentQuote.delivery):"Choose area"}</b></div>{!!currentQuote?.discount&&<div className="summary-line"><span>Coupon discount</span><b>−{money(currentQuote.discount)}</b></div>}<div className="summary-total"><span>Total</span><b>{currentQuote?money(currentQuote.total):'Calculating…'}</b></div></div>
            </aside>
          </form>
        )}
      </section>
    </main>
  );
}
function Account() {
  const { user, refresh, notify } = useStore();
  const [mode, setMode] = useState("login"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [orders, setOrders] = useState([]);
  const [params] = useSearchParams();
  useEffect(() => {
    let alive=true;
    if(user)(async()=>{
      const claims=Object.keys(localStorage).filter(k=>k.startsWith('lp_order_')).map(k=>({ref:k.slice(9),token:localStorage.getItem(k)})).filter(x=>/^[0-9a-f]{64}$/.test(x.token));
      for(let i=0;i<claims.length;i+=100)await api('/account/link-device',{method:'POST',body:{claims:claims.slice(i,i+100)}});
      const t=new URLSearchParams(location.hash.slice(1)).get('claim');
      if(t){await api('/account/confirm-link',{method:'POST',body:{token:t}});history.replaceState(null,'','/account');}
      const d=await api('/account/orders');if(alive)setOrders(d);
    })().catch(e=>alive&&setError(e.message));else setOrders([]);
    return()=>{alive=false};
  }, [user]);
  const reset = params.get("reset");
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const b = Object.fromEntries(new FormData(e.currentTarget));
    try {
      if (reset) {
        await api("/auth/reset", {
          method: "POST",
          body: { token: reset, password: b.password },
        });
        notify("Password updated. Sign in to continue.");
        location.assign("/account");
      } else if (mode === "forgot") {
        const d = await api("/auth/forgot", { method: "POST", body: b });
        notify(d.message);
      } else if (mode === "register") {
        await api("/auth/register", { method: "POST", body: b });
        await api("/auth/login", {
          method: "POST",
          body: { email: b.email, password: b.password },
        });
        await refresh();
        notify("Welcome to Liquor Plug.");
      } else {
        const d = await api("/auth/login", { method: "POST", body: b });
        setCsrf(d.csrf);
        await refresh();
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main>
      <Banner page="account" compact />
      <section className="container section">
        {user ? (
          <>
            <div className="section-title">
              <div>
                <p className="eyebrow">YOUR ACCOUNT</p>
                <h1>Hello, {user.name}.</h1>
                <p>{user.email}</p>
                <p>Wholesale access: {user.wholesale_status}</p>
              </div>
              <button
                className="button outline"
                onClick={async () => {
                  await api("/auth/logout", { method: "POST" });
                  await refresh();
                }}
              >
                Sign out <LogOut size={16} />
              </button>
            </div>
            {["developer","owner", "manager", "staff"].includes(user.role) && (
              <Link className="button" to={user.role==="developer"?"/developer":"/admin"}>
                Open store dashboard <ArrowUpRight size={16} />
              </Link>
            )}
            <div className="account-overview"><div><small>Order history</small><strong>{orders.length} orders</strong></div><div><small>Fully paid orders</small><strong>{money(orders.filter(o=>o.payment_status==='paid').reduce((a,o)=>a+o.total,0))}</strong></div></div>
            <h2 className="mt">Your orders</h2><ErrorBox>{error}</ErrorBox><p>Ordered as a guest on another device?</p><button className="button outline" onClick={async()=>{try{await api('/account/email-link',{method:'POST'});notify('Check your inbox for a secure link.')}catch(e){setError(e.message)}}}>Email me a link to recover past orders</button>
            {orders.length ? (
              orders.map((o) => (
                <Link
                  className="order-row"
                  to={"/track?ref=" + o.ref}
                  key={o.ref}
                >
                  <span>
                    <b>{o.ref}</b>
                    <small>{date(o.created_at)}</small>
                  </span>
                  <span>
                    {o.status} · {o.payment_status}
                  </span>
                  <strong>{money(o.total)}</strong>
                  <ArrowUpRight size={18} />
                </Link>
              ))
            ) : (
              <p>No orders yet. Your next great pour is waiting.</p>
            )}
          </>
        ) : (
          <div className="auth-panel">
            <p className="eyebrow">WELCOME TO THE GOOD COMPANY</p>
            <h1>
              {reset
                ? "Choose a new password"
                : mode === "login"
                  ? "Make yourself at home."
                  : mode === "register"
                    ? "Join the good company."
                    : "Let’s get you back in."}
            </h1>
            <form onSubmit={submit}>
              {!reset && mode === "register" && (
                <Field
                  label="Full name"
                  name="name"
                  required
                  autoComplete="name"
                />
              )}
              {!reset && (
                <Field
                  label="Email address"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                />
              )}
              {(reset || mode !== "forgot") && (
                <Field
                  label="Password (12+ characters)"
                  name="password"
                  type="password"
                  minLength={12}
                  required
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                />
              )}
              <ErrorBox>{error}</ErrorBox>
              <Button disabled={busy}>
                {busy
                  ? "Please wait…"
                  : reset
                    ? "Reset password"
                    : mode === "login"
                      ? "Sign in"
                      : mode === "register"
                        ? "Create account"
                        : "Send reset link"}
              </Button>
            </form>
            {!reset && (
              <div className="auth-links">
                <button
                  onClick={() => {
                    setError("");
                    setMode(mode === "register" ? "login" : "register");
                  }}
                >
                  {mode === "register"
                    ? "Already a member? Sign in"
                    : "Create an account"}
                </button>
                <button
                  onClick={() =>
                    setMode(mode === "forgot" ? "login" : "forgot")
                  }
                >
                  {mode === "forgot" ? "Back to sign in" : "Forgot password?"}
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
function Wholesale() {
  const { user, refresh, settings } = useStore();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/wholesale/apply", {
        method: "POST",
        body: Object.fromEntries(new FormData(e.currentTarget)),
      });
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main>
      <Banner page="wholesale" />
      <section className="container section wholesale-layout">
        <div>
          <p className="eyebrow">MORE IN GOOD COMPANY</p>
          <h2>
            Your business.
            <br />
            Our collection.
          </h2>
          <p>
            For bars, restaurants, hospitality and people who bring an occasion
            together. Apply for access to our wholesale prices.
          </p>
          <ul className="clean-list">
            <li>
              <Check /> One wholesale price per product.
            </li>
            <li>
              <Check /> Personal account approval.
            </li>
            <li>
              <Check /> Order online or continue on WhatsApp.
            </li>
          </ul>
          <p>
            {settings.wholesaleQuantityEnabled
              ? "Product minimum quantities apply. "
              : ""}
            {settings.wholesaleValueEnabled
              ? "Minimum order value: " + money(settings.wholesaleMinimum)
              : ""}
          </p>
        </div>
        <div className="form-panel">
          {!user ? (
            <>
              <h2>Let’s start with an account.</h2>
              <p>
                Register or sign in, then submit your business details for
                review.
              </p>
              <Link className="button" to="/account">
                Sign in or register <ArrowUpRight size={17} />
              </Link>
            </>
          ) : ["pending", "approved"].includes(user.wholesale_status) ? (
            <>
              <Check size={32} />
              <h2>
                {user.wholesale_status === "approved"
                  ? "You’re approved."
                  : "Application received."}
              </h2>
              <p>
                {user.wholesale_status === "approved"
                  ? "Your wholesale prices are available when you are signed in."
                  : "We will review your application. Check this account for updates."}
              </p>
              <Link className="button" to="/shop">
                Explore the collection
              </Link>
            </>
          ) : (
            <form onSubmit={submit}>
              <h2>Apply for wholesale</h2>
              <Field
                label="Business or organisation"
                name="business"
                required
              />
              <Field
                label="Contact phone number"
                name="phone"
                type="tel"
                required
              />
              <ErrorBox>{error}</ErrorBox>
              <Button disabled={busy}>
                {busy ? "Submitting…" : "Send application"}
              </Button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
function Track() {
  const { user, settings, notify } = useStore();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const [order, setOrder] = useState(null),
    [error, setError] = useState(""),
    [access, setAccess] = useState(""),
    [busy, setBusy] = useState(false);
  const ref = params.get("ref");
  const load = async (reference = ref) => {
    if (!reference || typeof reference !== "string") reference = ref;
    if (!reference) return;
    setBusy(true);
    try {
      const t = access || localStorage.getItem("lp_order_" + reference);
      const d = await api("/orders/" + encodeURIComponent(reference), {
        orderToken: t,
      });
      setOrder(d);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    load();
  }, [ref, user]);
  const verify = async () => {
    setBusy(true);
    try {
      await api("/orders/" + ref + "/verify", {
        method: "POST",
        orderToken: access || localStorage.getItem("lp_order_" + ref),
      });
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const verifiedCallback=useRef('');
  useEffect(()=>{const payment=params.get('reference')||params.get('trxref');if(ref&&payment&&verifiedCallback.current!==payment){verifiedCallback.current=payment;verify();}},[ref,params]);
  useEffect(()=>{const check=()=>{if(ref&&!document.hidden)load()};window.addEventListener('focus',check);return()=>window.removeEventListener('focus',check)},[ref,user]);
  return (
    <main>
      <Banner page="track" compact />
      <section className="container section">
        <h1>{order ? "Your order, in good hands." : "Track your order."}</h1>
        <form
          className="track-form"
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            setParams({ ref: d.get("ref") });
            setOrder(null);
            load(d.get("ref"));
          }}
        >
          <Field
            label="Order reference"
            name="ref"
            defaultValue={ref || ""}
            required
          />
          <Field
            label="Access token (if using a different device)"
            value={access}
            onChange={(e) => setAccess(e.target.value)}
          />
          <Button disabled={busy}>Find order</Button>
        </form>
        <p className="help">
          On the device used to order, access is saved automatically. Account
          orders are also available after signing in.
        </p>
        <ErrorBox>{error}</ErrorBox>
        {order && (
          <div className="checkout-layout mt">
            <div className="form-panel">
              <p className="eyebrow">{order.ref}</p>
              <h2>{order.status.replaceAll("_", " ")}</h2>
              <div className="status-pills">
                <span>{order.payment_status}</span>
                <span>{order.channel}</span>
                <span>{order.pricing}</span>
              </div>
              <p>
                {order.name} · {order.zone}
              </p>
              <p>{order.address}</p>
              {order.items.map((x) => (
                <div className="summary-line" key={x.id}>
                  <span>
                    {x.qty} × {x.name}
                  </span>
                  <b>{money(x.qty * x.unit_price)}</b>
                </div>
              ))}
              <h3>Order timeline</h3>
              {order.events.map((e) => (
                <div className="timeline" key={e.id}>
                  <span className="dot" />
                  <div>
                    {e.message}
                    <small>{date(e.created_at)}</small>
                  </div>
                </div>
              ))}
              <button className="text-link" onClick={load}>
                Refresh status
              </button>
            </div>
            <aside className="summary">
              <h2>{money(order.total)}</h2>
              <div className="summary-line">
                <span>Items</span>
                <span>{money(order.subtotal)}</span>
              </div>
              <div className="summary-line">
                <span>Discount</span>
                <span>−{money(order.discount)}</span>
              </div>
              <div className="summary-line">
                <span>Delivery</span>
                <span>{money(order.delivery)}</span>
              </div>
              {order.payment_status === "unpaid" && (
                <p>Stock reservation ends {date(order.expires_at)}.</p>
              )}
              {order.channel === "whatsapp" && (
                <a
                  className="button"
                  href={
                    location.state?.whatsappUrl ||
                    "https://wa.me/" +
                      settings.whatsapp +
                      "?text=" +
                      encodeURIComponent(
                        `Hello Liquor Plug! Order ${order.ref}\n${order.items.map((x) => `${x.qty} × ${x.name} (${x.size}): NGN ${(x.qty * x.unit_price) / 100}`).join("\n")}\nTotal: NGN ${order.total / 100}\nName: ${order.name}\nPhone: ${order.phone}\nArea: ${order.zone}\nAddress: ${order.address}\nPlease confirm my order.`,
                      )
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  Open WhatsApp to send order <MessageCircle size={18} />
                </a>
              )}
              {!user && (access || localStorage.getItem("lp_order_" + ref)) && (
                <details className="private-token">
                  <summary>Private access token</summary>
                  <p>
                    Keep this private. It grants access to this order on another
                    device.
                  </p>
                  <code>
                    {access || localStorage.getItem("lp_order_" + ref)}
                  </code>
                </details>
              )}
              {order.channel === "paystack" &&
                order.payment_status === "unpaid" &&
                order.stock_state === "reserved" && (
                  <button
                    className="button outline"
                    disabled={busy}
                    onClick={async () => {
                      const tab=window.open('about:blank','_blank');if(!tab){setError('Allow a payment tab, then try again.');return}tab.opener=null;setBusy(true);
                      try {
                        const p = await api("/orders/" + ref + "/pay", {
                          method: "POST",
                          orderToken:
                            access || localStorage.getItem("lp_order_" + ref),
                        });
                        tab.location.replace(p.url);setBusy(false);
                      } catch (e) {
                        tab.close();setError(e.message);
                        setBusy(false);
                      }
                    }}
                  >
                    Continue payment
                  </button>
                )}
              {order.channel === "whatsapp" && (
                <p className="help">
                  WhatsApp opening does not confirm that a message was sent or
                  payment received.
                </p>
              )}
              {order.channel === "paystack" &&
                order.payment_status === "unpaid" && (
                  <button className="button" disabled={busy} onClick={verify}>
                    Check payment status
                  </button>
                )}
              <button className="button outline" onClick={() => window.print()}>
                Print order summary
              </button>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}
function Contact() {
  const { settings } = useStore();
  return (
    <main>
      <Banner page="contact" />
      <section className="container section wholesale-layout">
        <div>
          <p className="eyebrow">LET’S TALK GOOD TASTE</p>
          <h1>
            <Copy name="contactTitle">Your next occasion starts here.</Copy>
          </h1>
          <p>
            <Copy name="contactIntro">
              Questions about a bottle, a bulk order or delivery? We’re a
              message away.
            </Copy>
          </p>
          <a
            className="button"
            href={"https://wa.me/" + settings.whatsapp}
            target="_blank"
            rel="noreferrer"
          >
            Chat on WhatsApp <MessageCircle size={18} />
          </a>
        </div>
        <div className="form-panel">
          <h2>Find your plug.</h2>
          
          {settings.email && (
            <p>
              <a href={"mailto:" + settings.email}>{settings.email}</a>
            </p>
          )}
          {settings.address && (
            <p>
              <MapPin size={16} /> {settings.address}
            </p>
          )}
          <p>{settings.hours}</p>
          <Link className="text-link" to="/policy/delivery">
            Delivery information <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>
    </main>
  );
}
function Policy() {
  const { settings } = useStore();
  const type = useLocation().pathname.split("/").pop();
  return (
    <main>
      <Banner page="policy" compact />
      <article className="container section policy">
        <h1>
          {{
            privacy: "Privacy policy",
            returns: "Returns & refunds",
            delivery: "Delivery policy",
            terms: "Store terms",
          }[type] || "Store policy"}
        </h1>
        <p>
          {settings.policies[type] || "Please contact the store for details."}
        </p>
      </article>
    </main>
  );
}
function AgeGate() {
  const { settings } = useStore();
  const [ok, setOk] = useState(
      () => localStorage.getItem("lp_adult") === "yes",
    ),
    [under, setUnder] = useState(false);
  if (ok || !settings.ageCheck) return null;
  return (
    <div className="age-overlay">
      <section
        className="age-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="age-title"
      >
        <img className="age-crest" src="/media/identity/crest.webp" alt=""/>
        <p className="eyebrow">LIQUOR PLUG</p>
        <h1 id="age-title">
          Good taste.
          <br />
          Grown company.
        </h1>
        <p>
          {under
            ? "Alcohol purchases are for adults only. Please close this page."
            : "You must be 18 or older to browse and purchase alcohol. Please confirm your age."}
        </p>
        {!under && (
          <>
            <button
              className="button cream"
              onClick={() => {
                localStorage.setItem("lp_adult", "yes");
                window.dispatchEvent(new Event('lp:adult'));setOk(true);
              }}
            >
              I am 18 or older <ArrowRight size={17} />
            </button>
            <button className="age-no" onClick={() => setUnder(true)}>
              I am under 18
            </button>
          </>
        )}
        <small>
          Enjoy responsibly. Proof of age may be required on delivery.
        </small>
      </section>
    </div>
  );
}
function Footer() {
  const { settings } = useStore();
  return (
    <footer>
      <div className="container footer-main">
        <div>
          <Brand />
          <p className="footer-tagline">{settings.tagline}</p>
          <p>
            <Copy name="footerNote">Good taste. Delivered with care.</Copy>
          </p>
          <small>18+ only. Please drink responsibly.</small>
        </div>
        <div>
          <h3>Explore</h3>
          {settings.navigation.map((x, i) => (
            <Link key={i} to={x.href}>
              {x.label}
            </Link>
          ))}
        </div>
        <div>
          <h3>A little information</h3>
          {settings.footerLinks.map((x, i) => (
            <Link key={i} to={x.href}>
              {x.label}
            </Link>
          ))}
          <Link to="/track">Track your order</Link>
        </div>
        <div>
          <h3>Keep good company</h3>
          <a href={"https://wa.me/" + settings.whatsapp}>
            Message us on WhatsApp
          </a>
          {settings.email && (
            <a href={"mailto:" + settings.email}>{settings.email}</a>
          )}
          <SocialLinks placement="bottom"/>
          <Link to="/admin">Store dashboard</Link>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>
          © {new Date().getFullYear()} {settings.brand}
        </span>
        <span>Secure payments with Paystack · Built for good company</span>
      </div>
      <img className="footer-wordmark" src={settings.logo||"/media/identity/wordmark.webp"} alt={settings.brand}/>
    </footer>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
