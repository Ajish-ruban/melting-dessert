const IMG = import.meta.env.BASE_URL + 'images/'
// Static sample data — replaced by Firebase later.
const d = (offset) => {
  const t = new Date()
  t.setDate(t.getDate() - offset)
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
}
const ago = (mins) => Date.now() - mins * 60000

/* Demo-only payment screenshot: a generic, unbranded "UPI payment successful" receipt (SVG). */
const demoReceipt = ({ amount, to, from, ref }) => {
  const when = new Date(ago(22)).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
  const row = (y, k, v) => `<text x="40" y="${y}" font-size="22" fill="#7b8794">${k}</text><text x="500" y="${y}" font-size="22" fill="#1f2933" text-anchor="end" font-weight="600">${v}</text>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="960" viewBox="0 0 540 960" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif">
<rect width="540" height="960" fill="#f4f6f8"/>
<rect width="540" height="380" fill="#1e8e5a"/>
<text x="40" y="50" font-size="20" fill="#fff" opacity=".85">9:41</text>
<circle cx="270" cy="150" r="56" fill="#fff"/>
<path d="M243 151l18 18 36-38" stroke="#1e8e5a" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<text x="270" y="250" font-size="26" fill="#fff" text-anchor="middle" opacity=".9">Payment successful</text>
<text x="270" y="318" font-size="60" fill="#fff" text-anchor="middle" font-weight="700">₹${amount.toLocaleString('en-IN')}</text>
<rect x="24" y="410" width="492" height="420" rx="24" fill="#fff"/>
${row(470, 'To', to)}
${row(530, 'From', from)}
${row(590, 'Paid via', 'UPI')}
${row(650, 'Date', when)}
${row(710, 'UPI Ref No.', ref)}
<line x1="40" y1="750" x2="500" y2="750" stroke="#e4e7eb" stroke-dasharray="6 6"/>
<text x="270" y="796" font-size="20" fill="#1e8e5a" text-anchor="middle" font-weight="600">✓ Completed</text>
<text x="270" y="900" font-size="18" fill="#9aa5b1" text-anchor="middle">Demo screenshot · sample data</text>
</svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

const P = {
  p1: { name: 'Classic Fudge Brownie', price: 40 },
  p2: { name: 'Walnut Brownie', price: 50 },
  p3: { name: 'Nutella Brownie', price: 60 },
  p4: { name: 'Red Velvet Brownie', price: 55 },
  p5: { name: 'Blondie', price: 45 },
  p6: { name: 'Brownie Box (6 pcs)', price: 220 },
}
const item = (productId, qty) => ({ productId, qty, ...P[productId] })
const hist = (...steps) => steps.map(([s, m, by]) => ({ s, at: ago(m), by }))

export function initial() {
  return {
    v: 3,
    users: [
      { id: 'u1', name: 'Karthik', role: 'superadmin', phone: '9840000001' },
      { id: 'u2', name: 'Priya', role: 'admin', phone: '9840000002' },
      { id: 'u3', name: 'Arun', role: 'chef', phone: '9840000003' },
      { id: 'u4', name: 'Vijay', role: 'delivery', phone: '9840000004' },
      { id: 'u5', name: 'Rahul', role: 'delivery', phone: '9840000005' },
      { id: 'u6', name: 'Ravi', role: 'user', phone: '9876543210', bakeryId: 'b1' },
      { id: 'u7', name: 'Meena', role: 'user', phone: '9876501234', bakeryId: 'b2' },
      { id: 'u8', name: 'Imran', role: 'user', phone: '9003312345', bakeryId: 'b4' },
    ],

    bakeries: [
      { id: 'b1', name: 'Sri Krishna Bakery', owner: 'Ravi', phone: '9876543210', area: 'RS Puram', address: '12, DB Road, RS Puram, Coimbatore 641002', rate: 40, photo: `${IMG}bakery-1.jpg` },
      { id: 'b2', name: 'Golden Crust', owner: 'Meena', phone: '9876501234', area: 'Gandhipuram', address: '48, Cross Cut Road, Gandhipuram, Coimbatore 641012', rate: 45, photo: `${IMG}bakery-2.jpg` },
      { id: 'b3', name: 'Ammas Bakes', owner: 'Lakshmi', phone: '9840012345', area: 'Peelamedu', address: '7, Avinashi Road, Peelamedu, Coimbatore 641004', rate: 40, photo: `${IMG}bakery-3.jpg` },
      { id: 'b4', name: 'Royal Bakery', owner: 'Imran', phone: '9003312345', area: 'Saibaba Colony', address: '21, NSR Road, Saibaba Colony, Coimbatore 641011', rate: 50, photo: `${IMG}bakery-4.jpg` },
      { id: 'b5', name: 'Fresh Oven', owner: 'Suresh', phone: '9444098765', area: 'Singanallur', address: '3, Trichy Road, Singanallur, Coimbatore 641005', rate: 42, photo: `${IMG}bakery-5.jpg` },
    ],

    leads: [
      { id: 'l1', name: 'Cake Corner', owner: 'Farhan', phone: '9840123456', area: 'Saravanampatti', address: '15, Sathy Road, Saravanampatti, Coimbatore 641035', note: 'Busy shop near the bus stand, sells ~60 cakes a day',
        status: 'waiting', followUp: d(0), addedBy: 'u4', at: ago(6 * 1440),
        history: [{ at: ago(6 * 1440), by: 'u4', text: 'Lead added' }, { at: ago(6 * 1440 - 5), by: 'u4', text: 'Asked to call back next week', note: 'Owner wants to taste samples first' }] },
      { id: 'l2', name: 'Bun & Bread', owner: 'Selvi', phone: '9791012345', area: 'Race Course', address: '9, Race Course Road, Coimbatore 641018', note: '',
        status: 'ready', addedBy: 'u2', at: ago(10 * 1440),
        history: [{ at: ago(10 * 1440), by: 'u2', text: 'Lead added' }, { at: ago(10 * 1440 - 3), by: 'u2', text: 'Asked to call back next week' }, { at: ago(120), by: 'u5', text: 'Ready to join — waiting for approval', note: 'Wants 30 pcs to start' }] },
      { id: 'l3', name: 'Daily Delights', owner: 'Prakash', phone: '9884455667', area: 'Vadavalli', address: '', note: 'Opening a second branch in Jan',
        status: 'waiting', followUp: d(-12), addedBy: 'u5', at: ago(3 * 1440),
        history: [{ at: ago(3 * 1440), by: 'u5', text: 'Lead added' }, { at: ago(3 * 1440 - 4), by: 'u5', text: 'Asked to call back in 2 weeks' }] },
      { id: 'l4', name: 'Sweet Street', owner: 'Anitha', phone: '9600123123', area: 'Ukkadam', address: '2, Palakkad Road, Ukkadam, Coimbatore 641001', note: '',
        status: 'new', addedBy: 'u4', at: ago(90), history: [{ at: ago(90), by: 'u4', text: 'Lead added' }] },
      { id: 'l5', name: 'Hot Breads Express', owner: 'Ramesh', phone: '9445566778', area: 'Ramanathapuram', address: '', note: '',
        status: 'waiting', followUp: d(3), addedBy: 'u1', at: ago(20 * 1440),
        history: [{ at: ago(20 * 1440), by: 'u1', text: 'Lead added' }, { at: ago(20 * 1440 - 2), by: 'u1', text: 'Interested later (a month or more)' }, { at: ago(2 * 1440), by: 'u1', text: 'Call back on a set date', note: 'Asked us to come after their renovation' }] },
    ],

    products: [
      { id: 'p1', ...P.p1, cat: 'Classic', desc: 'Dense, gooey dark-chocolate fudge', tone: 'lavender', photo: `${IMG}classic.jpg`, active: true },
      { id: 'p2', ...P.p2, cat: 'Nutty', desc: 'Loaded with toasted walnuts', tone: 'lime', photo: `${IMG}walnut.jpg`, active: true },
      { id: 'p3', ...P.p3, cat: 'Special', desc: 'Swirled with Nutella, crackly top', tone: 'salmon', photo: `${IMG}nutella.jpg`, active: true },
      { id: 'p4', ...P.p4, cat: 'Special', desc: 'Cocoa red velvet with cream-cheese swirl', tone: 'salmon', photo: `${IMG}chocolate-pour.jpg`, active: true },
      { id: 'p5', ...P.p5, cat: 'Classic', desc: 'White-chocolate vanilla bar', tone: 'lime', photo: `${IMG}blondie.jpg`, active: false },
      { id: 'p6', ...P.p6, cat: 'Boxes', desc: 'Assorted gift box, ready to sell', tone: 'lavender', photo: `${IMG}box.jpg`, active: true },
    ],

    ingredients: [
      { id: 'i1', name: 'Dark chocolate', unit: 'kg', qty: 6, min: 3, cost: 650 },
      { id: 'i2', name: 'Butter', unit: 'kg', qty: 4, min: 2, cost: 520 },
      { id: 'i3', name: 'Sugar', unit: 'kg', qty: 12, min: 5, cost: 45 },
      { id: 'i4', name: 'Maida (flour)', unit: 'kg', qty: 3, min: 4, cost: 40 },
      { id: 'i5', name: 'Eggs', unit: 'pcs', qty: 60, min: 90, cost: 7 },
      { id: 'i6', name: 'Walnuts', unit: 'kg', qty: 1.5, min: 1, cost: 900 },
      { id: 'i7', name: 'Cocoa powder', unit: 'kg', qty: 1.5, min: 1, cost: 480 },
      { id: 'i8', name: 'Brownie boxes', unit: 'pcs', qty: 120, min: 100, cost: 6 },
      { id: 'i9', name: 'Butter paper', unit: 'roll', qty: 4, min: 2, cost: 150 },
    ],
    stockLog: [
      { id: 'sl1', ingredientId: 'i1', delta: -2, reason: 'Morning batch', by: 'u3', at: ago(300) },
      { id: 'sl2', ingredientId: 'i5', delta: -30, reason: 'Morning batch', by: 'u3', at: ago(300) },
      { id: 'sl3', ingredientId: 'i3', delta: 10, reason: 'Restock', by: 'u2', at: ago(1500) },
    ],

    orders: [
      { id: 'o1', bakeryId: 'b1', items: [item('p1', 30), item('p2', 10)], dueDate: d(-1), note: 'Walnut ones in a separate box', status: 'placed', history: hist(['placed', 25, 'u6']), payment: { mode: 'now' } },
      { id: 'o2', bakeryId: 'b5', items: [item('p1', 20)], dueDate: d(-1), note: '', status: 'accepted', history: hist(['placed', 180, 'u2'], ['accepted', 170, 'u2']), payment: { mode: 'later', dueDate: d(-8) } },
      { id: 'o3', bakeryId: 'b2', items: [item('p3', 15), item('p1', 10)], dueDate: d(0), note: 'Deliver before 10am', status: 'preparing', history: hist(['placed', 600, 'u7'], ['accepted', 580, 'u2'], ['preparing', 90, 'u3']), payment: { mode: 'next' } },
      { id: 'o4', bakeryId: 'b3', items: [item('p1', 25)], dueDate: d(0), note: '', status: 'ready', deliveryId: 'u4', history: hist(['placed', 900, 'u2'], ['accepted', 880, 'u2'], ['preparing', 300, 'u3'], ['ready', 40, 'u3']), payment: { mode: 'now' } },
      { id: 'o5', bakeryId: 'b4', items: [item('p4', 20), item('p6', 3)], dueDate: d(0), note: '', status: 'out', deliveryId: 'u5', history: hist(['placed', 1400, 'u8'], ['accepted', 1380, 'u1'], ['preparing', 500, 'u3'], ['ready', 120, 'u3'], ['out', 30, 'u5']), payment: { mode: 'now' } },
      { id: 'o6', bakeryId: 'b4', items: [item('p1', 40)], dueDate: d(2), note: '', status: 'delivered', deliveryId: 'u4', proof: '', deliveredAt: ago(2 * 1440), history: hist(['placed', 4400, 'u8'], ['accepted', 4380, 'u2'], ['preparing', 3500, 'u3'], ['ready', 3000, 'u3'], ['out', 2900, 'u4'], ['delivered', 2880, 'u4']), payment: { mode: 'later', dueDate: d(-5) } },
    ],

    deliveries: [
      { id: 'd1', bakeryId: 'b1', qty: 30, rate: 40, date: d(0) },
      { id: 'd2', bakeryId: 'b2', qty: 20, rate: 45, date: d(0) },
      { id: 'd3', bakeryId: 'b3', qty: 25, rate: 40, date: d(1) },
      { id: 'd4', bakeryId: 'b4', qty: 40, rate: 50, date: d(2), orderId: 'o6' },
      { id: 'd5', bakeryId: 'b1', qty: 30, rate: 40, date: d(3) },
      { id: 'd6', bakeryId: 'b5', qty: 15, rate: 42, date: d(5) },
      { id: 'd7', bakeryId: 'b2', qty: 25, rate: 45, date: d(9) },
      { id: 'd8', bakeryId: 'b4', qty: 35, rate: 50, date: d(15) },
      { id: 'd9', bakeryId: 'b3', qty: 20, rate: 40, date: d(40) },
      { id: 'd10', bakeryId: 'b5', qty: 18, rate: 42, date: d(1) },
      { id: 'd11', bakeryId: 'b2', qty: 22, rate: 45, date: d(2) },
      { id: 'd12', bakeryId: 'b1', qty: 26, rate: 40, date: d(4) },
      { id: 'd13', bakeryId: 'b4', qty: 30, rate: 50, date: d(6) },
    ],

    payments: [
      { id: 'p1', bakeryId: 'b1', amount: 1200, method: 'Cash', date: d(0), status: 'unverified', by: 'u4', note: 'Collected on delivery', at: ago(50) },
      { id: 'p7', bakeryId: 'b2', amount: 900, method: 'UPI', date: d(0), status: 'unverified', by: 'u7', note: 'Paid via UPI', proof: demoReceipt({ amount: 900, to: 'Melting Dessert', from: 'Golden Crust', ref: '4127 8830 5619' }), at: ago(20) },
      { id: 'p2', bakeryId: 'b4', amount: 2000, method: 'UPI', date: d(1), status: 'verified' },
      { id: 'p3', bakeryId: 'b3', amount: 800, method: 'Cash', date: d(2), status: 'verified' },
      { id: 'p4', bakeryId: 'b2', amount: 1125, method: 'UPI', date: d(9), status: 'verified' },
      { id: 'p5', bakeryId: 'b4', amount: 1750, method: 'Cash', date: d(14), status: 'verified' },
      { id: 'p6', bakeryId: 'b3', amount: 800, method: 'UPI', date: d(38), status: 'verified' },
    ],

    expenses: [
      { id: 'e1', category: 'Ingredients', amount: 3900, date: d(1), note: 'Chocolate 6 kg', by: 'u2', receipt: '' },
      { id: 'e2', category: 'Packaging', amount: 720, date: d(2), note: 'Boxes ×120', by: 'u2', receipt: '' },
      { id: 'e3', category: 'Fuel', amount: 600, date: d(0), note: 'Delivery bikes', by: 'u4', receipt: '' },
      { id: 'e4', category: 'Gas', amount: 1150, date: d(5), note: 'Commercial cylinder', by: 'u1', receipt: '' },
      { id: 'e5', category: 'Salary', amount: 6000, date: d(8), note: 'Helper weekly', by: 'u1', receipt: '' },
      { id: 'e6', category: 'Ingredients', amount: 2080, date: d(10), note: 'Butter 4 kg', by: 'u2', receipt: '' },
    ],

    notifications: [
      { id: 'n1', at: ago(25), roles: ['superadmin', 'admin', 'chef'], users: [], title: 'New order · Sri Krishna Bakery', body: '40 pcs · ₹1,700', orderId: 'o1', from: 'u6', readBy: [] },
      { id: 'n2', at: ago(20), roles: ['superadmin', 'admin'], users: [], title: 'Payment to verify · Golden Crust', body: '₹900 via UPI · screenshot attached', link: '/payments', from: 'u7', readBy: [] },
      { id: 'n3', at: ago(40), roles: [], users: ['u4'], title: 'New delivery assigned', body: 'Ammas Bakes · 25 pcs · Peelamedu', orderId: 'o4', from: 'u3', readBy: [] },
      { id: 'n4', at: ago(30), roles: [], users: ['u8'], title: 'Out for delivery', body: 'Rahul is on the way with your order', orderId: 'o5', from: 'u5', readBy: [] },
      { id: 'n5', at: ago(170), roles: ['chef'], users: [], title: 'Order accepted · Fresh Oven', body: '20 pcs — start baking', orderId: 'o2', from: 'u2', readBy: [] },
      { id: 'n6', at: ago(200), roles: ['superadmin', 'admin', 'chef'], users: [], title: 'Low stock · Eggs', body: '60 pcs left (min 90)', link: '/stock', from: 'u3', readBy: [] },
    ],
  }
}
