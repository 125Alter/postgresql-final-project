import { prisma } from '../config/db.js';
import { HttpError } from '../middleware/httpError.js';

export function getAll({ categoryId, minPrice, maxPrice, search }) {
  const where = {};
  if (categoryId) where.category_id = Number(categoryId);
  if (minPrice || maxPrice) {
    where.price = {};
    if (minPrice) where.price.gte = minPrice;
    if (maxPrice) where.price.lte = maxPrice;
  }
  if (search) where.name = { contains: search, mode: 'insensitive' };

  return prisma.products.findMany({
    where,
    orderBy: { product_id: 'asc' },
    include: { category: { select: { name: true } } },
  });
}

export async function getById(id) {
  const product = await prisma.products.findUnique({
    where: { product_id: id },
    include: { category: true },
  });
  if (!product) throw new HttpError(404, 'Товар не найден');
  return product;
}

export const create = (data) => prisma.products.create({ data });

export const update = (id, data) =>
  prisma.products.update({ where: { product_id: id }, data });

export const remove = (id) => prisma.products.delete({ where: { product_id: id } });
