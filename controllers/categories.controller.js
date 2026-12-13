import * as service from '../services/categories.service.js';

export const getAll = async (req, res) => res.json(await service.getAll());
export const getById = async (req, res) => res.json(await service.getById(req.params.id));
export const create = async (req, res) => res.status(201).json(await service.create(req.body));
