import { HttpError } from './httpError.js';

// Проверка :id в адресе — положительное целое
export function validateId(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return next(new HttpError(400, 'id должен быть положительным целым числом'));
  }
  req.params.id = id;
  next();
}

// Проверка обязательных полей тела запроса
export const requireFields = (...fields) => (req, res, next) => {
  const missing = fields.filter((f) => req.body?.[f] === undefined || req.body[f] === null);
  if (missing.length) {
    return next(new HttpError(400, `Не заполнены поля: ${missing.join(', ')}`));
  }
  next();
};
