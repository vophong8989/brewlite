// Run only against a dedicated local demo DB. No production accounts or payments.
const { chromium } = require(process.env.BREWLITE_PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const env = Object.fromEntries(fs.readFileSync(process.env.BREWLITE_DEMO_ENV || '.env.demo', 'utf8').split(/\r?\n/).filter(s => s.includes('=')).map(s => [s.slice(0,s.indexOf('=')),s.slice(s.indexOf('=')+1)]));
const web = `http://localhost:${env.DEMO_WEB_PORT || 3000}`;
const api = `http://localhost:${env.DEMO_API_PORT || 3001}`;
const password = `LocalTest${Date.now()}a`;
const email = `e2e-${Date.now()}@example.test`;
function authForm(page, title) {
  return page.locator('form.auth-form:visible').filter({has:page.getByRole('heading',{name:title,exact:true})});
}
async function run() {
  const browser = await chromium.launch();
  try {
    const customer = await browser.newContext({ viewport: { width:375, height:812 } });
    const page = await customer.newPage();
    let stage = 'menu';
    try {
    page.setDefaultTimeout(20000);
    await page.goto(web+'/menu');
    await page.getByRole('link',{name:'Xem chi tiết'}).first().click();
    await page.waitForURL('**/product?id=*');
    stage = 'product options'; console.log('STEP product options');
    await page.getByRole('button',{name:'Thêm vào giỏ'}).waitFor();
    const product = page.locator('form:visible').filter({has:page.getByRole('button',{name:'Thêm vào giỏ',exact:true})});
    await product.getByRole('radio').last().check();
    await product.getByRole('checkbox').first().check();
    await product.locator('input[type=number]:visible').fill('2');
    await product.locator('textarea:visible').fill('Ít đá');
    await page.getByRole('button',{name:'Thêm vào giỏ'}).click();
    await product.getByText('Đã thêm vào giỏ hàng.',{exact:true}).waitFor();
    await product.getByRole('link',{name:'Xem giỏ hàng'}).click();
    await page.waitForURL('**/cart');
    stage = 'cart reload'; console.log('STEP cart reload');
    const quantity = page.locator('.cart-line select:visible');
    await quantity.waitFor();
    assert.equal(await quantity.inputValue(),'2');
    await page.reload();
    await quantity.waitFor();
    assert.equal(await quantity.inputValue(),'2');
    await quantity.selectOption('1');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    console.log('PASS menu/detail/cart/reload/mobile width');
    stage = 'guest login'; console.log('STEP guest login');
    await page.getByRole('link',{name:'Đăng nhập để đặt đơn'}).click();
    await page.waitForURL('**/login?next=cart');
    await page.getByRole('link',{name:'Chưa có tài khoản? Đăng ký'}).click();
    await page.waitForURL('**/register?next=cart');
    // Cached Next.js routes may retain hidden forms in the DOM.
    stage = 'register'; console.log('STEP register');
    const registration = authForm(page, 'Đăng ký');
    await registration.getByLabel('Họ tên',{exact:true}).fill('Khách E2E');
    await registration.getByLabel('Email',{exact:true}).fill(email);
    await registration.getByLabel('Mật khẩu',{exact:true}).fill(password);
    await registration.getByRole('button',{name:'Tạo tài khoản',exact:true}).click();
    await page.waitForURL('**/login?next=cart');
    stage = 'customer login'; console.log('STEP customer login');
    const login = authForm(page, 'Đăng nhập');
    await login.getByLabel('Email',{exact:true}).fill(email);
    await login.getByLabel('Mật khẩu',{exact:true}).fill(password);
    await login.getByRole('button',{name:'Đăng nhập',exact:true}).click();
    await page.waitForURL('**/cart');
    stage = 'create order'; console.log('STEP create order');
    await page.getByRole('button',{name:'Đặt đơn',exact:true}).click();
    await page.waitForURL('**/order?id=*');
    const orderId = new URL(page.url()).searchParams.get('id');
    await page.getByRole('heading',{name:'Thanh toán mô phỏng'}).waitFor();
    assert.ok(orderId);
    console.log('PASS guest login/register/cart return/create PENDING');
    stage = 'payment lost response'; console.log('STEP payment lost response');
    const payment = page.locator('section.panel:visible').filter({has:page.getByRole('heading',{name:'Thanh toán mô phỏng',exact:true})});
    const result = payment.locator('select:visible').filter({has:page.locator('option[value=FAILED]')});
    await result.selectOption('FAILED');
    let firstKey, firstBody, replayKey, replayBody, declineStatus, routeError;
    const capture = req => { if (req.url()===api+'/payments' && req.method()==='POST') { if (!firstKey) { firstKey=req.headers()['idempotency-key']; firstBody=req.postData(); } else { replayKey=req.headers()['idempotency-key']; replayBody=req.postData(); } } };
    page.on('request',capture);
    // Server records a decline, but the browser loses its response.
    await page.route(api+'/payments', async route => { if(route.request().method()!=='POST') return route.continue(); try { const res=await route.fetch(); declineStatus=res.status(); } catch(e) { routeError=e.message; } finally { await route.abort(); } });
    await page.getByRole('button',{name:'Thanh toán',exact:true}).click();
    await page.getByRole('button',{name:'Gửi lại giao dịch trước'}).waitFor();
    assert.equal(routeError,undefined,'Request interception failed');
    assert.equal(declineStatus,402,'Server must persist a declined payment');
    await page.unroute(api+'/payments');
    stage = 'payment replay'; console.log('STEP payment replay');
    await page.getByRole('button',{name:'Gửi lại giao dịch trước'}).click();
    await payment.getByRole('alert').filter({hasText:'Thanh toán thất bại. Bạn có thể thử lại bằng giao dịch mới.'}).waitFor();
    assert.ok(firstKey); assert.equal(replayKey,firstKey); assert.equal(replayBody,firstBody);
    page.off('request',capture);
    stage = 'payment success'; console.log('STEP payment success');
    await result.selectOption('SUCCESS');
    const paymentRequest = page.waitForRequest(r=>r.url()===api+'/payments' && r.method()==='POST');
    await page.getByRole('button',{name:'Thanh toán',exact:true}).click();
    assert.notEqual((await paymentRequest).headers()['idempotency-key'],firstKey);
    const orderCard = page.locator('article:visible').filter({hasText:orderId});
    await orderCard.locator('strong:visible').filter({hasText:/^Đã thanh toán$/}).waitFor();
    console.log('PASS lost response/replay exact key/402/new key/SUCCESS');
    stage = 'RBAC and history'; console.log('STEP RBAC and history');
    await page.goto(web+'/staff');
    await page.getByRole('alert').filter({hasText:'Tài khoản không có quyền truy cập trang này.'}).waitFor();
    await page.goto(web+'/orders');
    await page.getByRole('link',{name:'Chi tiết và theo dõi'}).waitFor();
    assert.equal(await page.getByRole('link',{name:'Chi tiết và theo dõi'}).count(),1);
    await page.getByRole('link',{name:'Chi tiết và theo dõi'}).click();
    await page.waitForURL('**/order?id=*');
    assert.equal(new URL(page.url()).searchParams.get('id'),orderId);
    stage = 'staff login and order updates'; console.log('STEP staff login and order updates');
    const employee = await browser.newContext(); const staff = await employee.newPage(); staff.setDefaultTimeout(20000);
    await staff.goto(web+'/login'); const staffLogin = authForm(staff, 'Đăng nhập'); await staffLogin.getByLabel('Email',{exact:true}).fill('staff@brewlite.local'); await staffLogin.getByLabel('Mật khẩu',{exact:true}).fill(env.DEMO_STAFF_PASSWORD); await staffLogin.getByRole('button',{name:'Đăng nhập',exact:true}).click(); await staff.waitForURL('**/staff');
    const card = staff.locator('article:visible').filter({hasText:orderId});
    await card.getByRole('button',{name:'Đang pha chế',exact:true}).click();
    await orderCard.locator('strong:visible').filter({hasText:/^Đang pha chế$/}).waitFor();
    await card.getByRole('button',{name:'Sẵn sàng nhận món',exact:true}).click();
    await orderCard.getByRole('status').filter({hasText:'Đồ uống đã sẵn sàng. Vui lòng đến quầy nhận món!'}).waitFor();
    await card.getByRole('button',{name:'Hoàn thành',exact:true}).click();
    await orderCard.locator('strong:visible').filter({hasText:/^Hoàn thành$/}).waitFor();
    let polls=0; page.on('request',r=>{if(r.url()===api+'/orders/'+orderId && r.method()==='GET') polls++;});
    await new Promise(r=>setTimeout(r,5500)); assert.equal(polls,0);
    console.log('PASS RBAC/history/staff workflow/5s polling/terminal stop');
    await customer.close(); await employee.close();
    console.log('E2E SMOKE PASS');
    } catch(e) {
      console.error('FAILED STEP: '+stage);
      console.error('CUSTOMER PATH: '+new URL(page.url()).pathname);
      // Do not print form values, credentials, cookies or local/session storage.
      try { console.error('VISIBLE CONTROLS: '+JSON.stringify(await page.locator('input:visible, select:visible, textarea:visible, button:visible').evaluateAll(nodes=>nodes.map(n=>({tag:n.tagName,type:n.getAttribute('type'),label:n.closest('label')?.childNodes[0]?.textContent?.trim()||null,disabled:n.disabled}))))); } catch {}
      throw e;
    }
  } finally { await browser.close(); }
}
run().catch(e=>{ console.error(e.message); process.exitCode=1; });
