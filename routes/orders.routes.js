import { Router } from 'express';
import * as c from '../controllers/orders.controller.js';
import { asyncHandler as h } from '../middleware/asyncHandler.js';
import { validateId, requireFields } from '../middleware/validate.js';

const router = Router();

router.get('/', h(c.getAll));
router.get('/:id', validateId, h(c.getById));
router.post('/', requireFields('customer_id', 'items'), h(c.create));
router.patch('/:id/status', validateId, requireFields('status'), h(c.updateStatus));
router.delete('/:id', validateId, h(c.remove));

export default router;
