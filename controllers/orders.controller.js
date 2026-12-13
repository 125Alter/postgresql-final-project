import * as service from '../services/orders.service.js';

export const getAll = async (req, res) => res.json(await service.getAll(req.query));
export const getById = async (req, res) => res.json(await service.getById(req.params.id));
export const create = async (req, res) => res.status(201).json(await service.create(req.body));
export const updateStatus = async (req, res) =>
  res.json(await service.updateStatus(req.params.id, req.body.status));
export const remove = async (req, res) => {
  await service.remove(req.params.id);
  res.status(204).end();
};
