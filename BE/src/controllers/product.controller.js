const { getPrisma } = require('../utils/prismaClient');
const { normalizeName, matchesVi } = require('../utils/textSearch');

async function listProducts(req, res, next) {
  try {
    const prisma = getPrisma();
    const search = req.query.search ? String(req.query.search) : '';
    const products = await prisma.product.findMany({
      orderBy: { name: 'asc' },
    });

    const filtered = search
      ? products.filter((p) => matchesVi(p.name, search))
      : products;

    res.json(filtered);
  } catch (err) {
    next(err);
  }
}

async function createProduct(req, res, next) {
  try {
    const prisma = getPrisma();
    const name = normalizeName(req.body.name);
    if (!name) {
      return res.status(400).json({ error: 'Tên hàng hóa không được để trống.' });
    }

    const defaultPrice = Number.isFinite(Number(req.body.defaultPrice))
      ? Math.max(0, Number(req.body.defaultPrice))
      : 0;
    const unit = req.body.unit ? normalizeName(req.body.unit) : '';

    const allProducts = await prisma.product.findMany();
    const existing = allProducts.find(
      (p) => p.name.toLowerCase() === name.toLowerCase()
    );
    if (existing) {
      return res.status(200).json(existing);
    }

    const created = await prisma.product.create({
      data: {
        name,
        defaultPrice,
        unit,
      },
    });

    return res.status(201).json(created);
  } catch (err) {
    next(err);
  }
}

async function updateProduct(req, res, next) {
  try {
    const prisma = getPrisma();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Mã mặt hàng không hợp lệ.' });
    }

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Không tìm thấy mặt hàng.' });
    }

    const name =
      req.body.name !== undefined ? normalizeName(req.body.name) : existing.name;
    if (!name) {
      return res.status(400).json({ error: 'Tên hàng hóa không được để trống.' });
    }

    const allProducts = await prisma.product.findMany();
    const duplicate = allProducts.find(
      (p) => p.id !== id && p.name.toLowerCase() === name.toLowerCase()
    );
    if (duplicate) {
      return res.status(409).json({ error: 'Tên hàng hóa này đã tồn tại trong danh mục.' });
    }

    const defaultPrice =
      req.body.defaultPrice !== undefined && Number.isFinite(Number(req.body.defaultPrice))
        ? Math.max(0, Number(req.body.defaultPrice))
        : existing.defaultPrice;

    const unit =
      req.body.unit !== undefined ? normalizeName(req.body.unit) : existing.unit;

    const updated = await prisma.product.update({
      where: { id },
      data: { name, defaultPrice, unit },
    });

    return res.json(updated);
  } catch (err) {
    next(err);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const prisma = getPrisma();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Mã mặt hàng không hợp lệ.' });
    }

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Không tìm thấy mặt hàng.' });
    }

    await prisma.product.delete({ where: { id } });
    return res.json({ success: true, id });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listProducts,
  createProduct,
  updateProduct,
  deleteProduct,
};
