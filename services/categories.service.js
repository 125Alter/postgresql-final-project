import { prisma } from '../config/db.js';
import { HttpError } from '../middleware/httpError.js';

export const getAll = () =>
  prisma.categories.findMany({
    orderBy: { category_id: 'asc' },
    include: { _count: { select: { products: true } } },
  });

export async function getById(id) {
  const category = await prisma.categories.findUnique({
    where: { category_id: id },
    include: { products: { orderBy: { name: 'asc' } } },
  });
  if (!category) throw new HttpError(404, 'Категория не найдена');
  return category;
}

export const create = ({ name, description }) =>
  prisma.categories.create({ data: { name, description } });
