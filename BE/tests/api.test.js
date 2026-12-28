const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const testDbFile = path.resolve(__dirname, `../prisma/test_api_${process.pid}.db`);
process.env.DATABASE_URL = `file:${testDbFile.replace(/\\/g, '/')}`;

const createApp = require('../src/app');
const { disconnectPrisma } = require('../src/utils/prismaClient');

let server;
let baseUrl;

async function api(urlPath, options = {}) {
  const res = await fetch(`${baseUrl}${urlPath}`, options);
  const contentType = res.headers.get('content-type') || '';
  const body = contentType.includes('application/json')
    ? await res.json()
    : Buffer.from(await res.arrayBuffer());
  return { status: res.status, headers: res.headers, body };
}

test.before(async () => {
  // Push schema to isolated test DB
  const prismaBin = path.resolve(__dirname, '../node_modules/.bin/prisma.cmd');
  execFileSync('cmd.exe', ['/c', prismaBin, 'db', 'push', '--skip-generate'], {
    cwd: path.resolve(__dirname, '..'),
    env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL },
    stdio: 'pipe',
  });

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectPrisma();

  for (const suffix of ['', '-wal', '-shm', '-journal']) {
    const f = `${testDbFile}${suffix}`;
    if (fs.existsSync(f)) {
      try {
        fs.unlinkSync(f);
      } catch {
        // ignore
      }
    }
  }
});

test('Health endpoint & Product CRUD with Vietnamese search', async () => {
  const health = await api('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.status, 'ok');

  const p1 = await api('/api/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Gạo ST25' }),
  });
  assert.equal(p1.status, 201);
  assert.equal(p1.body.name, 'Gạo ST25');

  // Case-insensitive duplicate returns existing product (200)
  const dup = await api('/api/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'gạo st25' }),
  });
  assert.equal(dup.status, 200);
  assert.equal(dup.body.id, p1.body.id);

  // Diacritic-insensitive search
  const search = await api('/api/products?search=gao st');
  assert.equal(search.status, 200);
  assert.equal(search.body.length, 1);
  assert.equal(search.body[0].name, 'Gạo ST25');

  // Rename product
  const renamed = await api(`/api/products/${p1.body.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Gạo ST25 Đặc Biệt' }),
  });
  assert.equal(renamed.status, 200);
  assert.equal(renamed.body.name, 'Gạo ST25 Đặc Biệt');
});

test('Invoice create, auto-product sync, edit, payment toggle, Vietnamese filter & delete', async () => {
  // Create invoice with blank customer -> defaults to "Khách lẻ", and a brand new product name
  const inv1 = await api('/api/invoices', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: '   ',
      isPaid: true,
      items: [
        { productName: 'Gạo ST25 Đặc Biệt', quantity: 2.5, unitPrice: 24000 },
        { productName: 'Lưới cước 2m', quantity: 3, unitPrice: 15000 },
      ],
    }),
  });
  assert.equal(inv1.status, 201);
  assert.equal(inv1.body.customerName, 'Khách lẻ');
  assert.match(inv1.body.invoiceCode, /^HD\d{8}-001$/);
  assert.equal(inv1.body.totalAmount, 105000);
  assert.equal(inv1.body.isPaid, true);
  assert.ok(inv1.body.paidAt);

  // Verify "Lưới cước 2m" was automatically added to product catalog
  const prodCheck = await api('/api/products?search=luoi cuoc');
  assert.equal(prodCheck.body.length, 1);
  assert.equal(prodCheck.body[0].name, 'Lưới cước 2m');

  // Create unpaid invoice for named customer
  const inv2 = await api('/api/invoices', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Nguyễn Văn Bảy',
      isPaid: false,
      note: 'Hẹn cuối tuần trả',
      items: [{ productName: 'Tấm', quantity: 50, unitPrice: 12000 }],
    }),
  });
  assert.equal(inv2.status, 201);
  assert.match(inv2.body.invoiceCode, /^HD\d{8}-002$/);
  assert.equal(inv2.body.totalAmount, 600000);
  assert.equal(inv2.body.isPaid, false);
  assert.equal(inv2.body.paidAt, null);

  // Customers autocomplete returns Nguyễn Văn Bảy and excludes Khách lẻ
  const custRes = await api('/api/invoices/customers?search=nguyen');
  assert.equal(custRes.status, 200);
  assert.deepEqual(custRes.body, ['Nguyễn Văn Bảy']);

  // Edit saved invoice (preserves invoiceCode & createdAt)
  const edited = await api(`/api/invoices/${inv2.body.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Nguyễn Văn Bảy',
      isPaid: false,
      items: [
        { productName: 'Tấm', quantity: 50, unitPrice: 12000 },
        { productName: 'Cám', quantity: 10, unitPrice: 8000 },
      ],
    }),
  });
  assert.equal(edited.status, 200);
  assert.equal(edited.body.invoiceCode, inv2.body.invoiceCode);
  assert.equal(edited.body.createdAt, inv2.body.createdAt);
  assert.equal(edited.body.totalAmount, 680000);
  assert.equal(edited.body.items.length, 2);

  // Filter by Vietnamese name without diacritics & unpaid status
  const listUnpaid = await api('/api/invoices?customerName=van bay&isPaid=false');
  assert.equal(listUnpaid.status, 200);
  assert.equal(listUnpaid.body.invoices.length, 1);
  assert.equal(listUnpaid.body.summary.unpaidAmount, 680000);

  // Deleting a product from catalog preserves historical invoice items
  const tamProduct = (await api('/api/products?search=tam')).body[0];
  const delProd = await api(`/api/products/${tamProduct.id}`, { method: 'DELETE' });
  assert.equal(delProd.status, 200);
  const inv2After = await api(`/api/invoices/${inv2.body.id}`);
  assert.equal(inv2After.body.items[0].productName, 'Tấm');
  assert.equal(inv2After.body.items[0].productId, null);

  // Toggle payment to paid
  const toggled = await api(`/api/invoices/${inv2.body.id}/payment`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isPaid: true }),
  });
  assert.equal(toggled.status, 200);
  assert.equal(toggled.body.isPaid, true);
  assert.ok(toggled.body.paidAt);

  // Toggle back to unpaid for report check
  await api(`/api/invoices/${inv2.body.id}/payment`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isPaid: false }),
  });
});

test('Revenue report summary (week, month, year) satisfies total = paid + unpaid', async () => {
  for (const period of ['week', 'month', 'year']) {
    const res = await api(`/api/reports/summary?period=${period}`);
    assert.equal(res.status, 200);
    const { kpi, series, topDebtors } = res.body;
    assert.equal(kpi.totalInvoices, 2);
    assert.equal(kpi.totalRevenue, 785000);
    assert.equal(kpi.paidAmount, 105000);
    assert.equal(kpi.unpaidAmount, 680000);
    assert.equal(kpi.totalRevenue, kpi.paidAmount + kpi.unpaidAmount);
    assert.ok(Array.isArray(series) && series.length > 0);
    assert.equal(topDebtors[0].customerName, 'Nguyễn Văn Bảy');
    assert.equal(topDebtors[0].unpaidAmount, 680000);
  }
});

test('Backup download (VACUUM INTO) & Restore (valid file + invalid rollback)', async () => {
  // Download valid snapshot
  const dl = await api('/api/backup/download');
  assert.equal(dl.status, 200);
  assert.ok(Buffer.isBuffer(dl.body));
  assert.equal(dl.body.subarray(0, 16).toString('utf8'), 'SQLite format 3\0');
  const snapshotBuffer = dl.body;

  // Reject non-SQLite file safely
  const badForm = new FormData();
  badForm.append('file', new Blob(['not a sqlite file at all'.repeat(10)]), 'bad.db');
  const badRes = await api('/api/backup/restore', { method: 'POST', body: badForm });
  assert.equal(badRes.status, 400);

  // Delete an invoice, then restore snapshot -> invoice comes back!
  const beforeList = await api('/api/invoices');
  const idToDelete = beforeList.body.invoices[0].id;
  await api(`/api/invoices/${idToDelete}`, { method: 'DELETE' });
  const afterDelete = await api('/api/invoices');
  assert.equal(afterDelete.body.invoices.length, 1);

  const restoreForm = new FormData();
  restoreForm.append('file', new Blob([snapshotBuffer]), 'backup.db');
  const restoreRes = await api('/api/backup/restore', {
    method: 'POST',
    body: restoreForm,
  });
  assert.equal(restoreRes.status, 200);
  assert.equal(restoreRes.body.counts.invoices, 2);

  // Clean up pre-restore snapshot created by this test
  if (restoreRes.body.backupFile) {
    const preRestorePath = path.resolve(
      __dirname,
      '../prisma/backups',
      restoreRes.body.backupFile
    );
    if (fs.existsSync(preRestorePath)) {
      fs.unlinkSync(preRestorePath);
    }
  }

  const afterRestore = await api('/api/invoices');
  assert.equal(afterRestore.body.invoices.length, 2);
});
