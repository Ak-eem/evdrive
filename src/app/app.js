/* The EVDrive rider app: the screens people see after downloading it.
   Home, Services, Activity and Account on a tab bar, plus trip details and the wallet.
   Booking, driving and the business profile open the working flows from the demo inside the app.
   Routes live in the hash (#home, #trip/t1, #wallet) so any screen can be linked or exported. */
import { gsap } from 'gsap';
import { PICKUP, place, CLASSES, DRIVER, PAYMENT, KM_PER_BLOCK, KWH_PER_KM, LITRES_PER_KM, fare, minutes, naira } from '../demo/data.js';
import { routeL, blocks } from '../demo/phonemap.js';

const EMBED = new URLSearchParams(location.search).has('embed');
document.documentElement.classList.toggle('is-embed', EMBED);
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const view = $('[data-view]'), app = $('[data-app]'), toastEl = $('[data-toast]');

/* ---------- Sample rider data (see the page around the phone) ---------- */
const USER = { name: 'Ada Okafor', first: 'Ada', initials: 'AO', rating: '4.92' };
const TRIPS = [
  { id: 't1', dest: 'work', when: 'Today, 08:14', klass: 'go', done: true },
  { id: 't2', dest: 'mall', when: 'Yesterday, 18:40', klass: 'comfort', done: true },
  { id: 't3', dest: 'station', when: 'Mon 7 Dec, 07:55', klass: 'go', done: true },
  { id: 't4', dest: 'park', when: 'Sat 5 Dec, 16:20', klass: 'xl', done: false },
  { id: 't5', dest: 'hospital', when: 'Thu 3 Dec, 11:05', klass: 'go', done: true }
];
const UPCOMING = { dest: 'hospital', when: 'Tomorrow, 07:30', klass: 'comfort' };
const tripOf = (t) => {
  const d = place(t.dest), k = CLASSES.find((c) => c.id === t.klass);
  const nodes = routeL(PICKUP.node, d.node), km = blocks(nodes) * KM_PER_BLOCK;
  return { ...t, d, k, nodes, km, min: minutes(km), price: fare(km, k.factor) };
};
const trips = TRIPS.map(tripOf);
const done = trips.filter((t) => t.done);
const monthKm = done.reduce((s, t) => s + t.km, 0);
const km1 = (n) => n.toFixed(1).replace(/\.0$/, '');

/* ---------- Drawings ---------- */
const ic = (d, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  search: ic('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>'),
  clock: ic('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  home: ic('<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  brief: ic('<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 7V5h7v2"/>'),
  bell: ic('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0"/>'),
  chev: ic('<path d="m9 5 7 7-7 7"/>', 'ic--sm'),
  back: ic('<path d="M15 5 8 12l7 7"/>'),
  close: ic('<path d="M6 6l12 12M18 6 6 18"/>'),
  star: ic('<path d="m12 3.5 2.6 5.4 5.9.7-4.4 4 1.2 5.9L12 16.6l-5.3 2.9 1.2-5.9-4.4-4 5.9-.7z"/>', 'ic--fill'),
  wallet: ic('<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M16 13h2M3 9h15a3 3 0 0 0-3-3"/>'),
  help: ic('<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.5a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2-2.4 3.6M12 17v.5"/>'),
  list: ic('<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="M8 8.5h8M8 12.5h8M8 16.5h5"/>'),
  shield: ic('<path d="M12 3 19 6v5c0 4.6-3 7.8-7 9-4-1.2-7-4.4-7-9V6z"/><path d="m9 12 2 2 4-4"/>'),
  lock: ic('<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
  gear: ic('<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>'),
  wheel: ic('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M3.8 10.5 10 12M20.2 10.5 14 12M12 14v6.5"/>'),
  building: ic('<path d="M4 20.5V5a1.5 1.5 0 0 1 1.5-1.5h8A1.5 1.5 0 0 1 15 5v15.5M15 9.5h3.5A1.5 1.5 0 0 1 20 11v9.5M3 20.5h18M8 8h3M8 12h3M8 16h3"/>'),
  pin: ic('<path d="M12 21s6.5-5.8 6.5-11a6.5 6.5 0 0 0-13 0c0 5.2 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'),
  card: ic('<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M2.5 9.5h19M6 15h4"/>'),
  cash: ic('<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>'),
  plus: ic('<path d="M12 5v14M5 12h14"/>'),
  check: ic('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  receipt: ic('<path d="M6 3.5h12v17l-2.5-1.5-2 1.5-1.5-1.5-1.5 1.5-2-1.5L6 20.5z"/><path d="M9 8.5h6M9 12h6"/>'),
  flag: ic('<path d="M5 21V4M5 4.5h11l-2 4 2 4H5"/>'),
  leaf: ic('<path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15M5 19l7-7"/>'),
  bolt: ic('<path d="M13 2.5 5.5 13H11l-1 8.5L17.5 11H12z"/>', 'ic--fill'),
  info: ic('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.5v.5"/>')
};
/* Car and service illustrations, drawn in the brand colours */
const ill = (inner) => `<svg class="ill" viewBox="0 0 72 44" aria-hidden="true"><ellipse class="ill__shadow" cx="36" cy="39" rx="28" ry="3"/>${inner}</svg>`;
const wheels = (a, b) => `<circle class="ill__tyre" cx="${a}" cy="32" r="5.5"/><circle class="ill__hub" cx="${a}" cy="32" r="2"/><circle class="ill__tyre" cx="${b}" cy="32" r="5.5"/><circle class="ill__hub" cx="${b}" cy="32" r="2"/>`;
const ILL = {
  go: ill(`<path class="ill__body" d="M8 32v-7c0-2.2 1.5-4 3.6-4.5L21 18l7.5-7.3c1-1 2.4-1.6 3.9-1.6H43c1.7 0 3.3.8 4.3 2.2L53 18l7.4 1.8c2 .5 3.6 2.3 3.6 4.5V32z"/><path class="ill__glass" d="M25 18l6.3-6.2h6.2V18zM40.5 11.8h3.2c1 0 1.9.5 2.5 1.3l3.6 4.9h-9.3z"/>${wheels(20, 52)}<path class="ill__bolt" d="M37 21.5 33.5 27h3l-1 4.5 4-6h-3z"/>`),
  comfort: ill(`<path class="ill__body" d="M5 32v-6c0-2 1.3-3.6 3.2-4.1L19 19.5l8-6.6c1.1-.9 2.5-1.4 4-1.4h11.5c1.6 0 3.1.6 4.2 1.7L54 19.5l9.6 2c2 .4 3.4 2.2 3.4 4.3V32z"/><path class="ill__glass" d="M23 19.5l6.7-5.4h6.5v5.4zM39 14.1h3.4c1 0 2 .4 2.7 1.1l4.3 4.3H39z"/>${wheels(18, 55)}<path class="ill__bolt" d="M37.5 22.5 34 28h3l-1 4.5 4-6h-3z"/>`),
  xl: ill(`<path class="ill__body" d="M7 32V16c0-3 2.4-5.5 5.5-5.5h33c1.8 0 3.4.8 4.4 2.2L57 21l5 1.2c1.8.5 3 2 3 3.8V32z"/><path class="ill__glass" d="M13 14h9v6h-9zM25 14h9v6h-9zM37 14h8.5c.8 0 1.5.4 2 1l3.5 5H37z"/>${wheels(19, 54)}<path class="ill__bolt" d="M31 22.5 27.5 28h3l-1 4.5 4-6h-3z"/>`),
  reserve: ill(`<rect class="ill__card" x="20" y="6" width="32" height="28" rx="4"/><path class="ill__body" d="M20 13h32V10a4 4 0 0 0-4-4H24a4 4 0 0 0-4 4z"/><path class="ill__line" d="M27 3.5v6M45 3.5v6"/><circle class="ill__dot" cx="29" cy="21" r="2.2"/><circle class="ill__dot" cx="36" cy="21" r="2.2"/><circle class="ill__bolt" cx="43" cy="21" r="2.6"/><circle class="ill__dot" cx="29" cy="28" r="2.2"/><circle class="ill__dot" cx="36" cy="28" r="2.2"/>`),
  package: ill(`<path class="ill__card" d="M18 14 36 6l18 8v18l-18 8-18-8z"/><path class="ill__body" d="M18 14l18 8 18-8M36 22v18"/><path class="ill__line" d="m27 10 18 8"/><path class="ill__bolt" d="M45 25.5 42 30h2.5l-.8 3.8 3.3-5h-2.5z"/>`),
  business: ill(`<rect class="ill__card" x="16" y="8" width="26" height="28" rx="2"/><rect class="ill__body" x="42" y="16" width="14" height="20" rx="2"/><path class="ill__glass" d="M21 13h5v5h-5zM31 13h5v5h-5zM21 22h5v5h-5zM31 22h5v5h-5zM46 21h6v4h-6z"/><rect class="ill__bolt" x="26" y="30" width="6" height="6" rx="1"/>`),
  drive: ill(`<circle class="ill__card" cx="36" cy="21" r="16"/><circle class="ill__ring" cx="36" cy="21" r="15"/><circle class="ill__bolt" cx="36" cy="21" r="4"/><path class="ill__line" d="M21 18 32 21M51 18 40 21M36 25v11"/>`),
  charge: ill(`<rect class="ill__body" x="24" y="5" width="20" height="31" rx="4"/><rect class="ill__glass" x="28" y="9" width="12" height="9" rx="2"/><path class="ill__bolt" d="M35.5 21 31 28h3.5l-1 5 5-7.5H35z"/><path class="ill__line" d="M44 26h4a3 3 0 0 1 3 3v3a3 3 0 0 0 6 0V18"/>`)
};
/* A small street map with the trip's route, for activity rows and the receipt */
function routeMap(t, { w = 120, h = 80 } = {}) {
  const X = (i) => (i - 0.2) * (w / 5.6), Y = (j) => (j + 0.1) * (h / 5);
  const grid = [...Array(7).keys()].map((i) => `<line x1="${X(i)}" y1="0" x2="${X(i)}" y2="${h}"/>`).join('') + [...Array(6).keys()].map((j) => `<line x1="0" y1="${Y(j)}" x2="${w}" y2="${Y(j)}"/>`).join('');
  const pts = t.nodes.map(([i, j]) => `${X(i).toFixed(1)},${Y(j).toFixed(1)}`).join(' ');
  const [a, b] = [t.nodes[0], t.nodes.at(-1)];
  return `<svg class="rmap" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g class="rmap__grid">${grid}</g><polyline class="rmap__route${t.done === false ? ' rmap__route--off' : ''}" points="${pts}"/><circle class="rmap__from" cx="${X(a[0])}" cy="${Y(a[1])}" r="${w / 40}"/><rect class="rmap__to" x="${X(b[0]) - w / 40}" y="${Y(b[1]) - w / 40}" width="${w / 20}" height="${w / 20}" rx="1.5"/></svg>`;
}

/* ---------- Screens ---------- */
const row = (href, icon, title, sub = '', end = I.chev, attrs = '') => `
  <a class="row" href="${href}" ${attrs}><span class="row__icon">${icon}</span><span class="row__text"><span class="row__title">${title}</span>${sub ? `<span class="row__sub">${sub}</span>` : ''}</span><span class="row__end">${end}</span></a>`;
const tile = (href, art, label, attrs = '') => `<a class="tile" href="${href}" ${attrs}>${art}<span>${label}</span></a>`;
const tripRow = (t) => `
  <a class="trip" href="#trip/${t.id}">
    ${routeMap(t)}
    <span class="trip__text"><span class="row__title">${t.d.name}</span><span class="row__sub">${t.when}</span><span class="row__sub">${t.done ? naira(t.price) : 'Cancelled'}</span></span>
    <span class="trip__again" role="presentation">${t.done ? 'Rebook' : ''}</span>
  </a>`;
const hour = new Date().getHours();
const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

const SCREENS = {
  splash: { tabs: false, html: () => `
    <div class="splash"><span class="splash__mark">${I.bolt}</span><span class="splash__word">EVDrive</span><span class="splash__line">Every ride electric</span></div>` },

  home: { tab: 'home', html: () => `
    <header class="top"><span class="top__word">EVDrive</span><button class="icon-btn" type="button" data-toast-msg="No new notifications" aria-label="Notifications">${I.bell}</button></header>
    <p class="hello">${hello}, ${USER.first}</p>
    <a class="where" href="#book"><span class="where__q">${I.search}<span>Where to?</span></span><span class="where__when">${I.clock}Now</span></a>
    <div class="saved">${row('#book?dest=work', I.brief, 'Work', 'Glassworks Hub, Harbour Road')}${row('#book?dest=station', I.clock, 'Central Station', 'Market Square')}</div>
    <div class="sec-head"><h2>Suggestions</h2><a href="#services">See all</a></div>
    <div class="tiles tiles--4">${tile('#book', ILL.go, 'Ride')}${tile('#book', ILL.comfort, 'Comfort')}${tile('#book', ILL.xl, 'XL')}${tile('#book', ILL.reserve, 'Reserve')}</div>
    <div class="promos" tabindex="0" aria-label="Ways to use EVDrive">
      <a class="promo promo--green" href="#book"><span class="promo__title">Every ride is electric</span><span class="promo__line">Quiet, cool, and no exhaust on your street.</span><span class="promo__cta">Book a ride</span>${ILL.go}</a>
      <a class="promo" href="#book"><span class="promo__title">Plan ahead</span><span class="promo__line">Reserve a ride for later today.</span><span class="promo__cta">Reserve</span>${ILL.reserve}</a>
      <a class="promo promo--lime" href="#drive"><span class="promo__title">Drive with EVDrive</span><span class="promo__line">Earn in an electric car, charge between trips.</span><span class="promo__cta">Learn more</span>${ILL.drive}</a>
    </div>
    <section class="impact" aria-label="Your electric month">
      <span class="impact__icon">${I.leaf}</span>
      <span class="impact__text"><span class="row__sub">Your electric month</span><span class="impact__big">${km1(monthKm * LITRES_PER_KM)} L</span><span class="row__sub">of petrol not burned across ${done.length} trips, ${km1(monthKm * LITRES_PER_KM * 2.3)} kg of CO₂ kept out of the air</span></span>
    </section>
    <div class="sec-head"><h2>Recent</h2><a href="#activity">Activity</a></div>
    ${tripRow(trips[0])}` },

  services: { tab: 'services', html: () => `
    <h1 class="title">Services</h1>
    <h2 class="sub-title">Go anywhere</h2>
    <div class="tiles tiles--2 tiles--big">
      ${tile('#book', ILL.go, '<b>Ride</b><small>Everyday trips, 4 seats</small>')}
      ${tile('#book', ILL.comfort, '<b>Comfort</b><small>Newer cars, more legroom</small>')}
      ${tile('#book', ILL.xl, '<b>XL</b><small>Up to 6 people</small>')}
      ${tile('#book', ILL.reserve, '<b>Reserve</b><small>Book for later</small>')}
    </div>
    <h2 class="sub-title">More from EVDrive</h2>
    <div class="tiles tiles--3">
      ${tile('#', ILL.package, 'Package', 'data-toast-msg="Package delivery is coming soon"')}
      ${tile('#business', ILL.business, 'Business')}
      ${tile('#drive', ILL.drive, 'Drive')}
    </div>
    <a class="banner" href="#drive"><span>${ILL.charge}</span><span class="banner__text"><span class="row__title">Charge, don’t queue</span><span class="row__sub">Every EVDrive car runs on a battery. No fuel queues, ever.</span></span></a>` },

  activity: { tab: 'activity', html: () => {
    const u = tripOf({ ...UPCOMING, id: 'up', done: true });
    return `
    <h1 class="title">Activity</h1>
    <h2 class="sub-title">Upcoming</h2>
    <div class="upcoming">${routeMap(u, { w: 320, h: 120 })}<div class="upcoming__body"><span class="row__title">${u.d.name}</span><span class="row__sub">${u.when}, ${u.k.name}</span><span class="upcoming__actions"><button class="chip" type="button" data-toast-msg="Ride time can be changed up to an hour before">Change time</button><button class="chip chip--quiet" type="button" data-toast-msg="Reservation cancelled">Cancel</button></span></div></div>
    <h2 class="sub-title">Past</h2>
    <div class="trips">${trips.map(tripRow).join('')}</div>`; } },

  trip: { tab: 'activity', back: '#activity', html: (id) => {
    const t = trips.find((x) => x.id === id) || trips[0];
    const kwh = t.km * KWH_PER_KM, litres = t.km * LITRES_PER_KM;
    return `
    <div class="hero-map">${routeMap(t, { w: 390, h: 190 })}</div>
    <div class="sheet-card">
      <h1 class="title title--sm">${t.d.name}</h1>
      <p class="row__sub">${t.when}, ${t.k.name}, ${km1(t.km)} km${t.done ? `, ${t.min} min` : ''}</p>
      ${t.done ? `
      <div class="driver"><span class="avatar">${DRIVER.initials}</span><span class="row__text"><span class="row__title">${DRIVER.name} <span class="rating">${I.star}${DRIVER.rating}</span></span><span class="row__sub">${DRIVER.car}</span></span><span class="plate">${DRIVER.plate}</span></div>
      <dl class="bill">
        <div><dt>Base fare</dt><dd>${naira(Math.round(500 * t.k.factor / 50) * 50)}</dd></div>
        <div><dt>Distance, ${km1(t.km)} km</dt><dd>${naira(t.price - Math.round(500 * t.k.factor / 50) * 50)}</dd></div>
        <div class="bill__total"><dt>Total</dt><dd>${naira(t.price)}</dd></div>
        <div><dt>Paid with</dt><dd>${PAYMENT.card}</dd></div>
      </dl>
      <div class="green-note">${I.leaf}<span>This trip used about ${kwh.toFixed(1)} kWh. A petrol car would have burned ${litres.toFixed(1)} litres.</span></div>` : `<p class="cancelled">You cancelled this ride before the driver arrived. No fee was charged.</p>`}
      <div class="actions">
        <a class="btn" href="#book?dest=${t.dest}">Rebook</a>
        ${t.done ? `<button class="btn btn--quiet" type="button" data-toast-msg="Receipt sent to your email">${I.receipt}Receipt</button>` : ''}
      </div>
      ${row('#', I.flag, 'Report an issue with this trip', '', I.chev, 'data-toast-msg="Our support team will reply in the app"')}
    </div>`; } },

  account: { tab: 'account', html: () => `
    <header class="me"><span class="me__text"><span class="title">${USER.name}</span><span class="rating rating--lg">${I.star}${USER.rating}</span></span><span class="avatar avatar--lg">${USER.initials}</span></header>
    <div class="quick">${tile('#', I.help, 'Help', 'data-toast-msg="Help opens chat with our team"')}${tile('#wallet', I.wallet, 'Wallet')}${tile('#activity', I.list, 'Activity')}</div>
    <a class="banner banner--green" href="#account" data-toast-msg="Safety check-up complete: trusted contacts set">${`<span class="banner__icon">${I.shield}</span>`}<span class="banner__text"><span class="row__title">Safety check-up</span><span class="row__sub">Add trusted contacts who can follow your trips.</span></span></a>
    <div class="list">
      ${row('#', I.pin, 'Saved places', 'Home, Work', I.chev, 'data-toast-msg="Saved places: Home and Work"')}
      ${row('#', I.lock, 'Privacy', 'Who can see your trips', I.chev, 'data-toast-msg="Only you and your trusted contacts see your trips"')}
      ${row('#', I.gear, 'Settings', 'Notifications, language, app theme', I.chev, 'data-toast-msg="Settings saved"')}
      ${row('#drive', I.wheel, 'Earn by driving', 'Drive an electric car with EVDrive')}
      ${row('#business', I.building, 'Business profile', 'Rides billed to your company')}
      ${row('#', I.info, 'About', 'Terms, privacy policy, licences', I.chev, 'data-toast-msg="EVDrive 1.0.0"')}
    </div>
    <p class="version">EVDrive 1.0.0</p>` },

  wallet: { tab: 'account', back: '#account', html: () => `
    <h1 class="title">Wallet</h1>
    <div class="cashcard"><span class="row__sub">EVDrive Cash</span><span class="cashcard__big">${naira(4500)}</span><button class="btn btn--lime" type="button" data-toast-msg="Add funds by card or bank transfer">${I.plus}Add funds</button></div>
    <h2 class="sub-title">Payment methods</h2>
    <div class="list">
      ${row('#', I.card, PAYMENT.card, 'Default', I.check, 'data-toast-msg="Card ending 4242 is your default"')}
      ${row('#', I.cash, 'Cash', 'Pay your driver at the end', '', 'data-toast-msg="Cash is ready to use"')}
      ${row('#', I.plus, 'Add payment method', '', I.chev, 'data-toast-msg="Add a card or bank account"')}
    </div>
    <h2 class="sub-title">Ride profiles</h2>
    <div class="list">
      ${row('#', I.home, 'Personal', 'Card ending 4242', I.check, 'data-toast-msg="Personal profile in use"')}
      ${row('#business', I.building, 'Business', 'Palmline Studio')}
    </div>` },

  /* The working flows from the demo, opened inside the app */
  book: { tabs: false, flow: (q) => `./demo.html?embed${q.dest ? `&dest=${encodeURIComponent(q.dest)}` : ''}#ride/${q.dest ? 'choose' : 'search'}`, title: 'Book a ride' },
  drive: { tabs: false, flow: () => './demo.html?embed#drive/offline', title: 'Driver mode' },
  business: { tabs: false, flow: () => './demo.html?embed#teams/overview', title: 'Business profile' }
};
const NAMES = { splash: 'Opening screen', home: 'Home', services: 'Services', activity: 'Activity', trip: 'Trip receipt', account: 'Account', wallet: 'Wallet', book: 'Book a ride', drive: 'Driver mode', business: 'Business profile' };

/* ---------- Router ---------- */
const parse = () => {
  const [path, qs = ''] = location.hash.slice(1).split('?');
  const [name, id] = path.split('/');
  return { name: SCREENS[name] ? name : null, id, q: Object.fromEntries(new URLSearchParams(qs)) };
};
let splashTimer;
function render({ name, id, q }, { first = false } = {}) {
  const sc = SCREENS[name];
  app.dataset.screen = name;
  app.toggleAttribute('data-bare', sc.tabs === false);
  $$('[data-tab]').forEach((a) => (a.dataset.tab === sc.tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  if (sc.flow) {
    view.innerHTML = `<div class="flow"><iframe title="${sc.title}" src="${sc.flow(q)}"></iframe><a class="flow__close" href="#home" aria-label="Close ${sc.title}">${I.close}</a></div>`;
  } else {
    view.innerHTML = (sc.back ? `<a class="back" href="${sc.back}" aria-label="Back">${I.back}</a>` : '') + `<div class="screen">${sc.html(id)}</div>`;
    view.scrollTop = 0;
  }
  $$('[data-toast-msg]', view).forEach((el) => el.addEventListener('click', (e) => { e.preventDefault(); toast(el.dataset.toastMsg); }));
  if (!first && !still() && !sc.flow) gsap.from(view.firstElementChild?.classList.contains('back') ? view.children[1] : view.firstElementChild, { opacity: 0, y: 10, duration: 0.24, ease: 'power2.out' });
  const h = $('h1, .title', view); if (h && !first && app.contains(document.activeElement)) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  $$('[data-jump] a').forEach((a) => (a.hash === `#${name}` || (name === 'trip' && a.hash.startsWith('#trip')) ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')));
}
function go(first = false) {
  clearTimeout(splashTimer);
  const r = parse();
  if (!r.name) { history.replaceState(null, '', '#splash'); return go(first); }
  render(r, { first });
  if (r.name === 'splash' && !EMBED) splashTimer = setTimeout(() => { location.hash = '#home'; }, still() ? 600 : 1600);
}
addEventListener('hashchange', () => go());

let toastT;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('is-on');
  clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove('is-on'), 2600);
}

/* The list of screens beside the phone */
$('[data-jump]').innerHTML = ['splash', 'home', 'services', 'activity', 'trip/t1', 'account', 'wallet', 'book', 'drive', 'business']
  .map((r) => `<li><a href="#${r}">${NAMES[r.split('/')[0]]}</a></li>`).join('');

go(true);
