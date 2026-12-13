import { Router } from 'express';
import * as c from '../controllers/products.controller.js';
import { asyncHandler as h } from '../middleware/asyncHandler.js';
import { validateId, requireFields } from '../middleware/validate.js';

const router = Router();

router.get('/', h(c.getAll));
router.get('/:id', validateId, h(c.getById));
router.post('/', requireFields('category_id', 'name', 'price'), h(c.create));
router.patch('/:id', validateId, h(c.update));
router.delete('/:id', validateId, h(c.remove));

export default router;
