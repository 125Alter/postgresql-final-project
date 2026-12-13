import { prisma } from '../config/db.js';
import { HttpError } from '../middleware/httpError.js';

const STATUSES = ['new', 'paid', 'delivered', 'cancelled'];

const withItems = {
  customer: { select: { full_name: true, email: true } },
  order_items: { include: { product: { select: { name: true, unit: true } } } },
};

export const getAll = ({ status, customerId }) =>
  prisma.orders.findMany({
    where: {
      ...(status && { status }),
      ...(customerId && { customer_id: Number(customerId) }),
    },
    orderBy: { order_date: 'desc' },
    include: { customer: { select: { full_name: true } } },
  });

export async function getById(id) {
  const order = await prisma.orders.findUnique({ where: { order_id: id }, include: withItems });
  if (!order) throw new HttpError(404, 'Заказ не найден');
  return order;
}

// Создание заказа одной транзакцией: позиции + списание остатков.
// Цена фиксируется в unit_price на момент покупки.
export function create({ customer_id, delivery_address, items }) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new HttpError(400, 'items должен быть непустым массивом');
  }
  const ids = items.map((i) => i.product_id);
  if (new Set(ids).size !== ids.length) {
    throw new HttpError(400, 'Товар не может повторяться в заказе');
  }
  if (items.some((i) => !Number.isInteger(i.quantity) || i.quantity <= 0)) {
    throw new HttpError(400, 'quantity должен быть положительным целым числом');
  }

  return prisma.$transaction(async (tx) => {
    const products = await tx.products.findMany({ where: { product_id: { in: ids } } });
    if (products.length !== ids.length) throw new HttpError(400, 'Некоторые товары не найдены');

    for (const item of items) {
      const product = products.find((p) => p.product_id === item.product_id);
      if (product.stock_quantity < item.quantity) {
        throw new HttpError(409, `Недостаточно товара на складе: ${product.name}`);
      }
    }

    const order = await tx.orders.create({
      data: {
        customer_id,
        delivery_address,
        order_items: {
          create: items.map((item) => ({
            product_id: item.product_id,
            quantity: item.quantity,
            unit_price: products.find((p) => p.product_id === item.product_id).price,
          })),
        },
      },
      include: { order_items: true },
    });

    for (const item of items) {
      await tx.products.update({
        where: { product_id: item.product_id },
        data: { stock_quantity: { decrement: item.quantity } },
      });
    }
    return order;
  });
}

export function updateStatus(id, status) {
  if (!STATUSES.includes(status)) {
    throw new HttpError(400, `status должен быть одним из: ${STATUSES.join(', ')}`);
  }
  return prisma.orders.update({ where: { order_id: id }, data: { status } });
}

export const remove = (id) => prisma.orders.delete({ where: { order_id: id } });
