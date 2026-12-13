import { prisma } from '../config/db.js';
import { HttpError } from '../middleware/httpError.js';

export const getAll = () =>
  prisma.customers.findMany({
    orderBy: { customer_id: 'asc' },
    include: { _count: { select: { orders: true } } },
  });

export async function getById(id) {
  const customer = await prisma.customers.findUnique({
    where: { customer_id: id },
    include: { orders: { orderBy: { order_date: 'desc' } } },
  });
  if (!customer) throw new HttpError(404, 'Клиент не найден');
  return customer;
}

export const create = (data) => prisma.customers.create({ data });

export const update = (id, data) =>
  prisma.customers.update({ where: { customer_id: id }, data });

export const remove = (id) => prisma.customers.delete({ where: { customer_id: id } });
