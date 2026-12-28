const dayjs = require('dayjs');
const { getPrisma } = require('../utils/prismaClient');
const { normalizeName, matchesVi } = require('../utils/textSearch');

const DEFAULT_CUSTOMER_NAME = 'Khách lẻ';

function validateAndPrepareItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    const err = new Error('Hóa đơn phải có ít nhất một mặt hàng.');
    err.statusCode = 400;
    throw err;
  }

  const prepared = [];
  for (let i = 0; i < rawItems.length; i += 1) {
    const item = rawItems[i] || {};
    const productName = normalizeName(item.productName);
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice);

    if (!productName) {
      const err = new Error(`Dòng ${i + 1}: Tên hàng không được để trống.`);
      err.statusCode = 400;
      throw err;
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
      const err = new Error(`Dòng ${i + 1}: Số lượng phải lớn hơn 0.`);
      err.statusCode = 400;
      throw err;
    }
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      const err = new Error(`Dòng ${i + 1}: Đơn giá không hợp lệ.`);
      err.statusCode = 400;
      throw err;
    }

    const lineTotal = Math.round(quantity * unitPrice);
    prepared.push({
      productId: Number.isInteger(Number(item.productId)) && Number(item.productId) > 0
        ? Number(item.productId)
        : null,
      productName,
      quantity,
      unitPrice: Math.round(unitPrice),
      lineTotal,
    });
  }

  const totalAmount = prepared.reduce((sum, row) => sum + row.lineTotal, 0);
  return { prepared, totalAmount };
}

async function syncItemProducts(tx, preparedItems) {
  const existingProducts = await tx.product.findMany();
  const byId = new Map(existingProducts.map((p) => [p.id, p]));
  const byLowerName = new Map(existingProducts.map((p) => [p.name.toLowerCase(), p]));

  const resolved = [];
  for (const item of preparedItems) {
    let productId = null;

    if (item.productId && byId.has(item.productId)) {
      productId = item.productId;
    } else {
      const lower = item.productName.toLowerCase();
      const matched = byLowerName.get(lower);
      if (matched) {
        productId = matched.id;
      } else {
        const created = await tx.product.create({
          data: {
            name: item.productName,
            defaultPrice: 0,
            unit: '',
          },
        });
        byId.set(created.id, created);
        byLowerName.set(lower, created);
        productId = created.id;
      }
    }

    resolved.push({
      productId,
      productName: item.productName,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
    });
  }

  return resolved;
}

async function generateNextInvoiceCode(tx, now = new Date()) {
  const prefix = `HD${dayjs(now).format('YYYYMMDD')}-`;
  const latest = await tx.invoice.findFirst({
    where: {
      invoiceCode: {
        startsWith: prefix,
      },
    },
    orderBy: {
      invoiceCode: 'desc',
    },
    select: {
      invoiceCode: true,
    },
  });

  let nextNumber = 1;
  if (latest && latest.invoiceCode) {
    const suffix = latest.invoiceCode.slice(prefix.length);
    const parsed = parseInt(suffix, 10);
    if (Number.isFinite(parsed) && parsed >= 1) {
      nextNumber = parsed + 1;
    }
  }

  return `${prefix}${String(nextNumber).padStart(3, '0')}`;
}

async function listCustomers(req, res, next) {
  try {
    const prisma = getPrisma();
    const search = req.query.search ? String(req.query.search) : '';
    const rows = await prisma.invoice.findMany({
      orderBy: { createdAt: 'desc' },
      select: { customerName: true },
    });

    const seen = new Set();
    const customers = [];
    for (const row of rows) {
      const name = normalizeName(row.customerName);
      if (!name || name.toLowerCase() === DEFAULT_CUSTOMER_NAME.toLowerCase()) {
        continue;
      }
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);

      if (!search || matchesVi(name, search)) {
        customers.push(name);
      }
      if (customers.length >= 30) break;
    }

    res.json(customers);
  } catch (err) {
    next(err);
  }
}

async function createInvoice(req, res, next) {
  try {
    const prisma = getPrisma();
    const customerName = normalizeName(req.body.customerName) || DEFAULT_CUSTOMER_NAME;
    const isPaid = Boolean(req.body.isPaid);
    const note = req.body.note ? String(req.body.note).trim() : null;
    const { prepared, totalAmount } = validateAndPrepareItems(req.body.items);

    const now = new Date();
    let createdInvoice = null;

    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        createdInvoice = await prisma.$transaction(async (tx) => {
          const resolvedItems = await syncItemProducts(tx, prepared);
          const invoiceCode = await generateNextInvoiceCode(tx, now);

          return tx.invoice.create({
            data: {
              invoiceCode,
              customerName,
              totalAmount,
              isPaid,
              paidAt: isPaid ? now : null,
              note,
              createdAt: now,
              items: {
                create: resolvedItems,
              },
            },
            include: {
              items: {
                orderBy: { id: 'asc' },
              },
            },
          });
        });
        break;
      } catch (err) {
        if (err && err.code === 'P2002' && attempt < 4) {
          continue;
        }
        throw err;
      }
    }

    return res.status(201).json(createdInvoice);
  } catch (err) {
    next(err);
  }
}

async function listInvoices(req, res, next) {
  try {
    const prisma = getPrisma();
    const { customerName, isPaid, fromDate, toDate } = req.query;

    const where = {};

    if (isPaid === 'true') {
      where.isPaid = true;
    } else if (isPaid === 'false') {
      where.isPaid = false;
    }

    if (fromDate || toDate) {
      where.createdAt = {};
      if (fromDate && dayjs(fromDate).isValid()) {
        where.createdAt.gte = dayjs(fromDate).startOf('day').toDate();
      }
      if (toDate && dayjs(toDate).isValid()) {
        where.createdAt.lte = dayjs(toDate).endOf('day').toDate();
      }
    }

    const invoices = await prisma.invoice.findMany({
      where,
      include: {
        items: {
          orderBy: { id: 'asc' },
        },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });

    const keyword = customerName ? String(customerName).trim() : '';
    const filtered = keyword
      ? invoices.filter(
          (inv) =>
            matchesVi(inv.customerName, keyword) ||
            matchesVi(inv.invoiceCode, keyword)
        )
      : invoices;

    const summary = filtered.reduce(
      (acc, inv) => {
        const amount = Math.round(Number(inv.totalAmount) || 0);
        acc.count += 1;
        acc.totalAmount += amount;
        if (inv.isPaid) {
          acc.paidAmount += amount;
        } else {
          acc.unpaidAmount += amount;
        }
        return acc;
      },
      { count: 0, totalAmount: 0, paidAmount: 0, unpaidAmount: 0 }
    );

    res.json({
      invoices: filtered,
      summary,
    });
  } catch (err) {
    next(err);
  }
}

async function getInvoiceById(req, res, next) {
  try {
    const prisma = getPrisma();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Mã hóa đơn không hợp lệ.' });
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: {
        items: {
          orderBy: { id: 'asc' },
        },
      },
    });

    if (!invoice) {
      return res.status(404).json({ error: 'Không tìm thấy hóa đơn.' });
    }

    return res.json(invoice);
  } catch (err) {
    next(err);
  }
}

async function updateInvoice(req, res, next) {
  try {
    const prisma = getPrisma();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Mã hóa đơn không hợp lệ.' });
    }

    const existing = await prisma.invoice.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Không tìm thấy hóa đơn.' });
    }

    const customerName = normalizeName(req.body.customerName) || DEFAULT_CUSTOMER_NAME;
    const isPaid =
      req.body.isPaid !== undefined ? Boolean(req.body.isPaid) : existing.isPaid;
    const note =
      req.body.note !== undefined
        ? req.body.note
          ? String(req.body.note).trim()
          : null
        : existing.note;

    const { prepared, totalAmount } = validateAndPrepareItems(req.body.items);

    let paidAt = existing.paidAt;
    if (isPaid && !existing.isPaid) {
      paidAt = new Date();
    } else if (!isPaid) {
      paidAt = null;
    } else if (isPaid && !paidAt) {
      paidAt = new Date();
    }

    const updated = await prisma.$transaction(async (tx) => {
      const resolvedItems = await syncItemProducts(tx, prepared);

      await tx.invoiceItem.deleteMany({
        where: { invoiceId: id },
      });

      return tx.invoice.update({
        where: { id },
        data: {
          customerName,
          totalAmount,
          isPaid,
          paidAt,
          note,
          items: {
            create: resolvedItems,
          },
        },
        include: {
          items: {
            orderBy: { id: 'asc' },
          },
        },
      });
    });

    return res.json(updated);
  } catch (err) {
    next(err);
  }
}

async function togglePayment(req, res, next) {
  try {
    const prisma = getPrisma();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Mã hóa đơn không hợp lệ.' });
    }

    const existing = await prisma.invoice.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Không tìm thấy hóa đơn.' });
    }

    const nextIsPaid =
      typeof req.body?.isPaid === 'boolean' ? req.body.isPaid : !existing.isPaid;

    const updated = await prisma.invoice.update({
      where: { id },
      data: {
        isPaid: nextIsPaid,
        paidAt: nextIsPaid ? new Date() : null,
      },
      include: {
        items: {
          orderBy: { id: 'asc' },
        },
      },
    });

    return res.json(updated);
  } catch (err) {
    next(err);
  }
}

async function deleteInvoice(req, res, next) {
  try {
    const prisma = getPrisma();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Mã hóa đơn không hợp lệ.' });
    }

    const existing = await prisma.invoice.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Không tìm thấy hóa đơn.' });
    }

    await prisma.invoice.delete({ where: { id } });
    return res.json({ success: true, id });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listCustomers,
  createInvoice,
  listInvoices,
  getInvoiceById,
  updateInvoice,
  togglePayment,
  deleteInvoice,
};
