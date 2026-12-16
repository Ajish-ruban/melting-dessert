const IMG = import.meta.env.BASE_URL + 'images/'
// Static sample data — replaced by Firebase later.
const d = (offset) => {
  const t = new Date()
  t.setDate(t.getDate() - offset)
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
}
const ago = (mins) => Date.now() - mins * 60000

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
      { id: 'b1', name: 'Sri Krishna Bakery', owner: 'Ravi', phone: '9876543210', area: 'Anna Nagar', address: '12, 2nd Avenue, Anna Nagar, Chennai 600040', rate: 40, photo: `${IMG}bakery-1.jpg` },
      { id: 'b2', name: 'Golden Crust', owner: 'Meena', phone: '9876501234', area: 'T. Nagar', address: '48, Usman Road, T. Nagar, Chennai 600017', rate: 45, photo: `${IMG}bakery-2.jpg` },
      { id: 'b3', name: 'Ammas Bakes', owner: 'Lakshmi', phone: '9840012345', area: 'Velachery', address: '7, 100 Feet Road, Velachery, Chennai 600042', rate: 40, photo: `${IMG}bakery-3.jpg` },
      { id: 'b4', name: 'Royal Bakery', owner: 'Imran', phone: '9003312345', area: 'Adyar', address: '21, LB Road, Adyar, Chennai 600020', rate: 50, photo: `${IMG}bakery-4.jpg` },
      { id: 'b5', name: 'Fresh Oven', owner: 'Suresh', phone: '9444098765', area: 'Porur', address: '3, Arcot Road, Porur, Chennai 600116', rate: 42, photo: `${IMG}bakery-5.jpg` },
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
      { id: 'p7', bakeryId: 'b2', amount: 900, method: 'UPI', date: d(0), status: 'unverified', by: 'u7', note: 'Paid via GPay', proof: '', at: ago(20) },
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
      { id: 'n3', at: ago(40), roles: [], users: ['u4'], title: 'New delivery assigned', body: 'Ammas Bakes · 25 pcs · Velachery', orderId: 'o4', from: 'u3', readBy: [] },
      { id: 'n4', at: ago(30), roles: [], users: ['u8'], title: 'Out for delivery', body: 'Rahul is on the way with your order', orderId: 'o5', from: 'u5', readBy: [] },
      { id: 'n5', at: ago(170), roles: ['chef'], users: [], title: 'Order accepted · Fresh Oven', body: '20 pcs — start baking', orderId: 'o2', from: 'u2', readBy: [] },
      { id: 'n6', at: ago(200), roles: ['superadmin', 'admin', 'chef'], users: [], title: 'Low stock · Eggs', body: '60 pcs left (min 90)', link: '/stock', from: 'u3', readBy: [] },
    ],
  }
}
