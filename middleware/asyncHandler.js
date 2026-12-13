// Передаёт ошибки async-контроллеров в общий обработчик в app.js
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
