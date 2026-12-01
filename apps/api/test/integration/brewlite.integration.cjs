/* Real NestJS + PostgreSQL integration. No mocks, no reset, no shared DB. */
const { randomUUID } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const { NestFactory } = require('@nestjs/core');
const { ValidationPipe } = require('@nestjs/common');
const { JwtService } = require('@nestjs/jwt');

// Guard before importing AppModule (ConfigModule reads dotenv at import time).
const raw = process.env.DATABASE_URL;
const url = new URL(raw || 'http://invalid');
if (process.env.BREWLITE_INTEGRATION_ACTIVE !== '1' || process.env.NODE_ENV !== 'test' ||
    !['postgres:', 'postgresql:'].includes(url.protocol) || !['127.0.0.1', 'localhost'].includes(url.hostname) ||
    !['5432', '55433'].includes(url.port) || url.pathname !== '/brewlite_integration' ||
    url.searchParams.get('schema') !== 'public' || [...url.searchParams.keys()].some(k => k !== 'schema') || url.hash) {
  throw Error('Integration requires the guarded runner and dedicated database');
}
const { AppModule } = require('../../dist/app.module');
const { PrismaService } = require('../../dist/prisma/prisma.service');
const { OrdersService } = require('../../dist/orders/orders.service');
const { GlobalExceptionFilter } = require('../../dist/common/filters/http-exception.filter');
const { installHttpSecurity } = require('../../dist/common/security/http-security');
const { validateStartupEnvironment, parseCorsOrigins } = require('../../dist/config/env.validation');

let app, db, jwt, staff, manager;
const tag = randomUUID();
const fixtures = [];
const coffeeId = '6b3d8d25-b9a4-4c1f-909c-d9c9162ec640';
const pearlId = '0d680c3d-e957-4c5b-b789-24fb43edbd5e';

function http(method, path, body, token, key) {
  let req = request(app.getHttpServer())[method](path).timeout({ response: 25000, deadline: 30000 });
  if (token) req = req.set('Authorization', `Bearer ${token}`);
  if (key !== undefined) req = req.set('Idempotency-Key', key);
  if (body !== undefined) req = req.send(body);
  return req;
}
function status(r, expected, code) {
  expect(r.status).toBe(expected);
  if (code) expect(r.body.code).toBe(code);
  return r.body;
}
function credentials(label) {
  return { name: `INT ${label}`, email: `int-${randomUUID()}@example.com`, password: `Test1-${randomUUID()}` };
}
async function login(c, role = 'CUSTOMER') {
  const r = await http('post', '/auth/login', { email: c.email, password: c.password });
  expect(r.status).toBe(200);
  expect(r.body.user?.role).toBe(role);
  expect(typeof r.body.accessToken).toBe('string');
  expect(Object.hasOwn(r.body.user, 'passwordHash')).toBe(false);
  return { id: r.body.user.id, token: r.body.accessToken, ...c };
}
async function customer(label = 'customer') {
  const c = credentials(label);
  const r = await http('post', '/auth/register', c);
  expect(r.status).toBe(201);
  return login(c);
}
async function product(stock = 10, opts = {}) {
  const p = await db.product.create({ data: {
    name: `INT-${tag}-${randomUUID()}`, description: 'Dedicated integration fixture', category: 'coffee',
    basePrice: 10000, stock, available: true,
    sizes: { create: [{ size: 'S', extraPrice: 0 }, { size: 'M', extraPrice: 5000 }] }, ...opts,
  } });
  fixtures.push(p.id);
  return p;
}
function line(p, quantity = 1, extra = {}) {
  return { productId: p.id, size: 'S', quantity, ...extra };
}
async function order(c, items) {
  return status(await http('post', '/orders', { items }, c.token), 201);
}
async function stock(p) {
  return (await db.product.findUniqueOrThrow({ where: { id: p.id } })).stock;
}
async function stored(id) {
  return db.order.findUniqueOrThrow({ where: { id }, include: { items: { include: { toppings: true } }, payments: true } });
}
function pay(c, id, key, simulate = 'SUCCESS', method = 'CARD') {
  return http('post', '/payments', { orderId: id, method, simulate }, c.token, key);
}
function sortedStatuses(rs) { return rs.map(r => r.status).sort((a,b) => a-b); }
function expectOneSuccess(o) {
  expect(o.status).toBe('PAID');
  expect(o.payments.filter(p => p.status === 'SUCCESS')).toHaveLength(1);
  expect(o.payments.find(p => p.status === 'SUCCESS').amount).toBe(o.totalAmount);
}

beforeAll(async () => {
  validateStartupEnvironment();
  app = await NestFactory.create(AppModule, { logger: false });
  app.enableCors({ origin: parseCorsOrigins(process.env.CORS_ORIGIN), methods: ['GET','POST','PATCH','DELETE','OPTIONS'], allowedHeaders: ['Content-Type','Authorization','Idempotency-Key'] });
  installHttpSecurity(app, {loginLimit: 200, registerLimit: 200});
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new GlobalExceptionFilter());
  await app.listen(0, '127.0.0.1');
  db = app.get(PrismaService);
  jwt = app.get(JwtService);
  staff = await login({ email: process.env.SEED_STAFF_EMAIL, password: process.env.SEED_STAFF_PASSWORD }, 'STAFF');
  manager = await login({ email: process.env.SEED_MANAGER_EMAIL, password: process.env.SEED_MANAGER_PASSWORD }, 'MANAGER');
  expect(status(await http('get', '/health'), 200)).toEqual({status:'ok',db:'up'});
  console.log('Real AppModule + seeded STAFF/MANAGER ready');
});
afterAll(async () => {
  try {
    if (db && fixtures.length) await db.product.updateMany({ where: { id: { in: fixtures } }, data: { available: false } });
  } finally { if (app) await app.close(); }
});

test('INT-X01 FR-01/03: seed catalog, public menu and detail', async () => {
  const menu = status(await http('get', '/products'), 200);
  expect(Array.isArray(menu)).toBe(true);
  const ids = ['6b3d8d25-b9a4-4c1f-909c-d9c9162ec640','449c4a1e-0695-4e3e-9331-420516de51b0','c629f191-7aae-45af-b83b-5237f689f14c','59b06b02-57ea-4744-90ef-488114e99fca','4252f4cb-235e-4f28-9225-b8a1a1b86ffd','e4605e47-62a6-48ea-899b-50e7badc041a','f6f36062-6361-44d5-8fbb-39fa02f0a2ec','03641a70-b29a-4926-8a7b-85870b19f7f7','e4b222e8-7592-4e64-a873-a24fda03625c'];
  expect(menu.map(p => p.id)).toEqual(expect.arrayContaining(ids));
  expect(menu.find(p => p.id === ids[3]).available).toBe(false);
  expect(menu.find(p => p.id === ids[5]).available).toBe(false);
  const detail = status(await http('get', `/products/${coffeeId}`), 200);
  expect(detail.basePrice).toBe(29000);
  expect(status(await http('get', `/products/${coffeeId.toUpperCase()}`), 200)).toEqual(detail);
  expect(detail.sizes).toEqual([{code:'S',extraPrice:0},{code:'M',extraPrice:5000},{code:'L',extraPrice:10000}]);
  expect(detail.toppings).toEqual(expect.arrayContaining([expect.objectContaining({id:pearlId,price:5000})]));
  expect(Object.hasOwn(detail, 'stock')).toBe(false);
  status(await http('get', '/products/not-uuid'),400,'VALIDATION_ERROR');
  status(await http('get', `/products/${randomUUID()}`),404,'PRODUCT_NOT_FOUND');
});

test('INT-T01 FR-05-AC1/2: normalized duplicate registration race', async () => {
  const c = credentials('duplicate');
  const responses = await Promise.all([http('post','/auth/register',c),http('post','/auth/register',{...c,email:` ${c.email.toUpperCase()} `})]);
  expect(sortedStatuses(responses)).toEqual([201,409]);
  status(responses.find(r=>r.status===409),409,'EMAIL_TAKEN');
  const rows = await db.user.findMany({where:{email:c.email}});
  expect(rows).toHaveLength(1);
  expect(rows[0].role).toBe('CUSTOMER');
  expect(await bcrypt.compare(c.password,rows[0].passwordHash)).toBe(true);
  expect(rows[0].passwordHash === c.password).toBe(false);
  expect(Object.hasOwn(responses.find(r=>r.status===201).body,'passwordHash')).toBe(false);
  status(await http('post','/auth/register',{...credentials('role injection'),role:'MANAGER'}),400,'VALIDATION_ERROR');
});

test('INT-T02 FR-05/NFR-02: real JWT expiry, current DB role, deleted account and exact email', async () => {
  const c = await customer('role');
  status(await http('post','/auth/login',{email:c.email,password:'Wrong1-password'}),401,'INVALID_CREDENTIALS');
  status(await http('get','/orders'),401,'UNAUTHORIZED');
  status(await http('get','/orders',undefined,'invalid.jwt.token'),401,'UNAUTHORIZED');
  const expired = jwt.sign({sub:c.id,role:'CUSTOMER'},{expiresIn:-1});
  status(await http('get','/orders',undefined,expired),401,'UNAUTHORIZED');
  status(await http('get','/orders',undefined,c.token),200);
  status(await http('get','/staff/orders',undefined,c.token),403,'FORBIDDEN');
  try {
    await db.user.update({where:{id:c.id},data:{role:'STAFF'}});
    status(await http('get','/staff/orders',undefined,c.token),200);
    status(await http('get','/orders',undefined,c.token),403,'FORBIDDEN');
    await db.user.update({where:{id:c.id},data:{role:'MANAGER'}});
    status(await http('get','/staff/orders',undefined,c.token),200);
  } finally { await db.user.update({where:{id:c.id},data:{role:'CUSTOMER'}}); }
  status(await http('get','/staff/orders',undefined,c.token),403,'FORBIDDEN');
  status(await http('get','/orders',undefined,c.token),200);
  // Delete only this newly registered fixture account, never existing test users.
  const deleted = await customer('deleted');
  await db.user.delete({where:{id:deleted.id}});
  status(await http('get','/orders',undefined,deleted.token),401,'UNAUTHORIZED');
  const special = credentials('special email');
  special.email = `int_${randomUUID()}%x@example.com`;
  status(await http('post','/auth/register',special),201);
  await login({...special,email:special.email.toUpperCase()});
  status(await http('post','/auth/login',{email:special.email.replace('%','a'),password:special.password}),401,'INVALID_CREDENTIALS');
  expect(jwt.decode(c.token).sub).toBe(c.id);
  expect(jwt.decode(c.token).exp-jwt.decode(c.token).iat).toBe(3600);
});

test('INT-T03 FR-06-AC1/5: server price, size/topping, snapshot and stock', async () => {
  const c = await customer('pricing');
  const p = await product(5,{basePrice:29000,productToppings:{create:[{topping:{connect:{id:pearlId}}}]}});
  const o = await order(c,[line(p,2,{size:'M',toppingIds:[pearlId],note:'Less ice'}),line(p)]);
  expect(o).toMatchObject({status:'PENDING',subtotal:107000,discountAmount:0,totalAmount:107000});
  expect(new Date(o.expiresAt)-new Date(o.createdAt)).toBe(1800000);
  const row = await stored(o.id);
  expect(row.items).toHaveLength(2);
  expect(row.items.find(i=>i.size==='M')).toMatchObject({productId:p.id,productName:p.name,quantity:2,note:'Less ice',unitPrice:39000,lineTotal:78000,toppings:[expect.objectContaining({toppingId:pearlId,price:5000})]});
  expect(await stock(p)).toBe(2);
  await db.product.update({where:{id:p.id},data:{basePrice:31000,name:`${p.name}-changed`}});
  const snapshot = status(await http('get',`/orders/${o.id}`,undefined,c.token),200);
  expect(snapshot.totalAmount).toBe(107000);
  expect(snapshot.items.every(i=>i.productName===p.name)).toBe(true);
  status(await http('post','/orders',{items:[line(p)],totalAmount:1},c.token),400,'VALIDATION_ERROR');
  expect(await stock(p)).toBe(2);
});

test('INT-T04 FR-06-AC2: multi-line insufficient stock is atomic', async () => {
  const c = await customer('insufficient');
  const a = await product(5), b = await product(0);
  status(await http('post','/orders',{items:[line(a,2),line(b)]},c.token),409,'OUT_OF_STOCK');
  expect(await stock(a)).toBe(5); expect(await stock(b)).toBe(0);
  expect(await db.order.count({where:{userId:c.id}})).toBe(0);
  expect(await db.orderItem.count({where:{productId:{in:[a.id,b.id]}}})).toBe(0);
});

test('INT-T05 FR-06-AC2: 10 concurrent requests, oversell and reversed product order', async () => {
  const customers = [];
  for(let i=0;i<10;i++) customers.push(await customer(`race ${i}`));
  for (const scenario of ['enough','limited','reversed','aggregate']) {
    const a = await product(scenario==='limited'?4:scenario==='aggregate'?4:10);
    const b = scenario==='reversed'?await product(10):null;
    const rs = await Promise.all(customers.map((c,i)=>{
      let items = b ? (i%2?[line(b),line(a)]:[line(a),line(b)]) : [line(a)];
      if (scenario==='aggregate') items=[line(a),line(a)];
      return http('post','/orders',{items},c.token);
    }));
    const n = scenario==='limited'?4:scenario==='aggregate'?2:10;
    expect(sortedStatuses(rs)).toEqual([...Array(n).fill(201),...Array(10-n).fill(409)]);
    for(const r of rs.filter(r=>r.status===409)) status(r,409,'OUT_OF_STOCK');
    expect(await stock(a)).toBe(0); if(b) expect(await stock(b)).toBe(0);
    const orders = await db.order.findMany({where:{items:{some:{productId:a.id}}},include:{items:true}});
    expect(orders).toHaveLength(n);
    expect(new Set(orders.map(o=>o.id))).toEqual(new Set(rs.filter(r=>r.status===201).map(r=>r.body.id)));
    for(const o of orders) {
      expect(o.status).toBe('PENDING');
      expect(o.totalAmount).toBe(b||scenario==='aggregate'?20000:10000);
      expect(o.items.reduce((sum,i)=>sum+i.quantity,0)).toBe(b||scenario==='aggregate'?2:1);
    }
    console.log(`INT-T05 ${scenario}: ${n} created, ${10-n} conflicts, stock=0`);
  }
});

test('INT-X02 FR-06: real service rollback after stock decrement and failed relation connect', async () => {
  const p = await product(5);
  const missing = randomUUID();
  expect(await db.user.findUnique({where:{id:missing}})).toBeNull();
  const service = app.get(OrdersService);
  await expect(service.create(missing,{items:[line(p,2,{toppingIds:[]})]})).rejects.toMatchObject({code:'P2025'});
  expect(await stock(p)).toBe(5);
  expect(await db.orderItem.count({where:{productId:p.id}})).toBe(0);
  expect(await db.order.count({where:{items:{some:{productId:p.id}}}})).toBe(0);
});

test('INT-T06 FR-07-AC1: SUCCESS persists once, stock is not charged twice', async () => {
  const c=await customer('success'), p=await product(5);
  const o=await order(c,[line(p,2)]), key=randomUUID();
  const body=status(await pay(c,o.id,key),200);
  expect(body).toMatchObject({orderId:o.id,status:'SUCCESS',orderStatus:'PAID'});
  const row=await stored(o.id); expectOneSuccess(row);
  expect(row.payments).toHaveLength(1); expect(row.payments[0].id).toBe(body.paymentId);
  expect(await stock(p)).toBe(3);
});

test('INT-T07 FR-07-AC2/3: FAILED persists, exact replay and new-key SUCCESS', async () => {
  const c=await customer('decline'), p=await product(5);
  const o=await order(c,[line(p)]), key=randomUUID();
  const fail=status(await pay(c,o.id,key,'FAILED'),402,'PAYMENT_DECLINED');
  let row=await stored(o.id); expect(row.status).toBe('PENDING');
  expect(row.payments).toHaveLength(1); expect(row.payments[0].status).toBe('FAILED');
  expect(status(await pay(c,o.id,key,'FAILED'),402)).toEqual(fail);
  status(await pay(c,o.id,key,'SUCCESS'),422,'IDEMPOTENCY_KEY_REUSED');
  status(await pay(c,o.id,randomUUID()),200);
  expect(status(await pay(c,o.id,key,'FAILED'),402)).toEqual(fail);
  row=await stored(o.id); expectOneSuccess(row); expect(row.payments).toHaveLength(2);
  expect(await stock(p)).toBe(4);
});

test('INT-T08 FR-07-AC3: idempotency scope is user plus key', async () => {
  const a=await customer('key owner'), b=await customer('other key owner'), p=await product(5);
  const oa=await order(a,[line(p)]), ob=await order(b,[line(p)]), key=randomUUID();
  const pa=status(await pay(a,oa.id,key),200);
  status(await pay(a,oa.id,key,'SUCCESS','WALLET'),422,'IDEMPOTENCY_KEY_REUSED');
  status(await pay(b,oa.id,key),404);
  const pb=status(await pay(b,ob.id,key),200);
  expect(pb.paymentId).not.toBe(pa.paymentId);
  expect(await db.payment.count({where:{idempotencyKey:key}})).toBe(2);
  expectOneSuccess(await stored(oa.id)); expectOneSuccess(await stored(ob.id));
});

test('INT-T09 FR-07-AC1/3/4: same-order concurrent same key and different keys', async () => {
  const c=await customer('payment race'), p=await product(5);
  const a=await order(c,[line(p)]), b=await order(c,[line(p)]), key=randomUUID();
  const same=await Promise.all([pay(c,a.id,key),pay(c,a.id,key)]);
  expect(sortedStatuses(same)).toEqual([200,200]); expect(same[0].body).toEqual(same[1].body);
  const distinct=await Promise.all([pay(c,b.id,randomUUID()),pay(c,b.id,randomUUID())]);
  expect(sortedStatuses(distinct)).toEqual([200,409]);
  status(distinct.find(r=>r.status===409),409,'ORDER_NOT_PAYABLE');
  for(const o of [a,b]) {const row=await stored(o.id); expectOneSuccess(row); expect(row.payments).toHaveLength(1);}
  expect(await stock(p)).toBe(3);
});

test('INT-X03 FR-07: concurrent same user/key on two different orders', async () => {
  const c=await customer('cross order'), p=await product(5);
  const a=await order(c,[line(p)]), b=await order(c,[line(p)]), key=randomUUID();
  const ids=[a.id,b.id], rs=await Promise.all(ids.map(id=>pay(c,id,key)));
  expect(sortedStatuses(rs)).toEqual([200,422]);
  const win=rs.findIndex(r=>r.status===200), lose=1-win;
  status(rs[lose],422,'IDEMPOTENCY_KEY_REUSED');
  expectOneSuccess(await stored(ids[win]));
  const pending=await stored(ids[lose]); expect(pending.status).toBe('PENDING'); expect(pending.payments).toHaveLength(0);
  expect(await db.payment.count({where:{userId:c.id,idempotencyKey:key}})).toBe(1);
  expect(status(await pay(c,ids[win],key),200)).toEqual(rs[win].body);
  status(await pay(c,ids[lose],key),422,'IDEMPOTENCY_KEY_REUSED');
  status(await pay(c,ids[lose],randomUUID()),200);
  for(const id of ids){const row=await stored(id);expectOneSuccess(row);expect(row.payments).toHaveLength(1);}
  expect(await stock(p)).toBe(3);
});

test('INT-T10 FR-07/08: required key, ownership and history sorting', async () => {
  const c=await customer('history'), other=await customer('foreign'), p=await product(6);
  const a=await order(c,[line(p)]), b=await order(c,[line(p)]), x=await order(other,[line(p)]);
  status(await pay(c,a.id,undefined),400,'VALIDATION_ERROR');
  status(await pay(c,a.id,'bad key'),400,'VALIDATION_ERROR');
  status(await pay(other,a.id,randomUUID()),404);
  status(await http('get',`/orders/${x.id}`,undefined,c.token),404);
  status(await http('get',`/orders/${randomUUID()}`,undefined,c.token),404);
  const history=status(await http('get','/orders',undefined,c.token),200);
  const expected=await db.order.findMany({where:{userId:c.id},orderBy:[{createdAt:'desc'},{id:'desc'}],select:{id:true}});
  expect(history.map(o=>o.id)).toEqual(expected.map(o=>o.id));
  expect(new Set(history.map(o=>o.id))).toEqual(new Set([a.id,b.id]));
  status(await http('get',`/orders/${a.id}`,undefined,c.token),200);
  expect((await stored(a.id)).payments).toHaveLength(0);
});

test('INT-T11 FR-09: staff queue, RBAC, adjacent state transitions and race', async () => {
  const c=await customer('staff flow'), p=await product(5);
  const o=await order(c,[line(p)]), pending=await order(c,[line(p)]);
  status(await pay(c,o.id,randomUUID()),200);
  const route=`/staff/orders/${o.id}/status`;
  const queue=async user=>status(await http('get','/staff/orders',undefined,user.token),200);
  const q=await queue(staff); expect(q.some(x=>x.id===o.id)).toBe(true); expect(q.some(x=>x.id===pending.id)).toBe(false);
  expect(q.every(x=>['PAID','PREPARING','READY'].includes(x.status))).toBe(true);
  for(let i=1;i<q.length;i++) expect(new Date(q[i].createdAt).getTime()).toBeGreaterThanOrEqual(new Date(q[i-1].createdAt).getTime());
  expect((await queue(manager)).some(x=>x.id===o.id)).toBe(true);
  status(await http('get','/staff/orders',undefined,c.token),403,'FORBIDDEN');
  status(await http('patch',route,{status:'PREPARING'},c.token),403,'FORBIDDEN');
  for(const s of ['READY','CANCELLED']) status(await http('patch',route,{status:s},staff.token),409,'INVALID_STATUS_TRANSITION');
  const race=await Promise.all([http('patch',route,{status:'PREPARING'},staff.token),http('patch',route,{status:'PREPARING'},manager.token)]);
  expect(sortedStatuses(race)).toEqual([200,409]);
  status(await http('patch',route,{status:'READY'},manager.token),200);
  expect(status(await http('get',`/orders/${o.id}`,undefined,c.token),200).status).toBe('READY');
  status(await http('patch',route,{status:'COMPLETED'},staff.token),200);
  expect((await stored(o.id)).status).toBe('COMPLETED');
  expect(status(await http('get',`/orders/${o.id}`,undefined,c.token),200).status).toBe('COMPLETED');
  status(await http('patch',route,{status:'PREPARING'},staff.token),409,'INVALID_STATUS_TRANSITION');
  expect((await queue(staff)).some(x=>x.id===o.id)).toBe(false);
  status(await http('post','/orders',{items:[line(p)]},staff.token),403,'FORBIDDEN');
  status(await pay(manager,pending.id,randomUUID()),403,'FORBIDDEN');
});

test('INT-X04 FR-07: disabled simulation ignores FAILED and replays once', async () => {
  const c=await customer('disabled simulation'), p=await product(5);
  const o=await order(c,[line(p)]), key=randomUUID();
  const previous=process.env.PAYMENT_ALLOW_SIMULATE;
  try {
    process.env.PAYMENT_ALLOW_SIMULATE='false';
    const first=status(await pay(c,o.id,key,'FAILED'),200);
    const replay=status(await http('post','/payments',{orderId:o.id,method:'CARD'},c.token,key),200);
    expect(replay).toEqual(first);
    expect(status(await pay(c,o.id,key,'SUCCESS'),200)).toEqual(first);
    const row=await stored(o.id);expectOneSuccess(row);expect(row.payments).toHaveLength(1);
    expect(await stock(p)).toBe(4);
  } finally { process.env.PAYMENT_ALLOW_SIMULATE=previous; }
});

test('INT-X05 NFR-02: auth rate limiting and security headers on real Nest app', async () => {
  const securityApp = await NestFactory.create(AppModule, {logger: false});
  try {
    installHttpSecurity(securityApp);
    securityApp.useGlobalFilters(new GlobalExceptionFilter());
    await securityApp.listen(0, '127.0.0.1');
    const server = request(securityApp.getHttpServer());
    for (let i=0;i<10;i++) {
      const r = await server.post('/auth/login').send({});
      expect(r.status).toBe(400);
    }
    const limited = await server.post('/AUTH/LOGIN/').set('X-Forwarded-For','203.0.113.7').send({});
    expect(limited.status).toBe(429);
    expect(limited.body.code).toBe('RATE_LIMITED');
    expect(Number(limited.headers['retry-after'])).toBeGreaterThan(0);
    expect(limited.headers['cache-control']).toBe('no-store');
    expect(limited.headers['x-content-type-options']).toBe('nosniff');
    expect(limited.headers['x-frame-options']).toBe('DENY');
    expect(limited.headers['referrer-policy']).toBe('no-referrer');
    expect(limited.headers['x-powered-by']).toBeUndefined();
    for (let i=0;i<5;i++) expect((await server.post('/auth/register').send({})).status).toBe(400);
    expect((await server.post('/auth/register').send({})).status).toBe(429);
    expect((await server.get('/health')).status).toBe(200);
  } finally { await securityApp.close(); }
});

// CI external service is not stopped. Only the explicitly managed, labeled local container may be stopped.
const outageTest = process.env.BREWLITE_INTEGRATION_DOCKER ? test : test.skip;
outageTest('INT-T12 NFR-03: real database down and recovery, health 200/503/200', async () => {
  const name=process.env.BREWLITE_INTEGRATION_DOCKER;
  if(name!=='brewlite-integration-db'||url.hostname!=='127.0.0.1'||url.port!=='55433') throw Error('Unsafe outage target');
  const info=JSON.parse(execFileSync('docker',['inspect',name],{encoding:'utf8',timeout:10000}))[0];
  const binding=info.HostConfig.PortBindings?.['5432/tcp'];
  if(info.Config.Labels?.['brewlite.integration']!=='v1'||info.Config.Image!=='postgres:16-alpine'||binding?.length!==1||binding[0].HostIp!=='127.0.0.1'||binding[0].HostPort!=='55433') throw Error('Unexpected outage container');
  expect(status(await http('get','/health'),200)).toEqual({status:'ok',db:'up'});
  let coldApp;
  try {
    execFileSync('docker',['stop','-t','5',name],{timeout:30000,stdio:'ignore'});
    expect(status(await http('get','/health'),503)).toEqual({status:'error',db:'down'});
    console.log('INT-T12: 200 -> 503');
    coldApp = await NestFactory.create(AppModule, {logger:false, abortOnError:false});
    await coldApp.listen(0,'127.0.0.1');
    const cold = await request(coldApp.getHttpServer()).get('/health').timeout({deadline:10000});
    expect(cold.status).toBe(503);
    expect(cold.body).toEqual({status:'error',db:'down'});
    console.log('INT-T12: fresh API started while DB down, HTTP 503');
  } finally {
    try { execFileSync('docker',['start',name],{timeout:30000,stdio:'ignore'}); }
    finally { if(coldApp) await coldApp.close(); }
  }
  let recovery;
  for(let i=0;i<20;i++) {
    try { recovery=await http('get','/health'); if(recovery.status===200) break; } catch { /* wait for DB recovery */ }
    await delay(500);
  }
  expect(recovery?.status).toBe(200);
  expect(recovery.body).toEqual({status:'ok',db:'up'});
  console.log('INT-T12: recovered 200');
});
