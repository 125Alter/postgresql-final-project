// Ошибка с HTTP-кодом: сервисы и контроллеры бросают её, а app.js превращает в ответ
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
