import { Router } from 'express';
import * as c from '../controllers/categories.controller.js';
import { asyncHandler as h } from '../middleware/asyncHandler.js';
import { validateId, requireFields } from '../middleware/validate.js';

const router = Router();

router.get('/', h(c.getAll));
router.get('/:id', validateId, h(c.getById));
router.post('/', requireFields('name'), h(c.create));

export default router;
