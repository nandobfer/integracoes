// src/core/errors.ts
var DomainError = class extends Error {
  constructor(status, message, code, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.name = "DomainError";
  }
  status;
  code;
  details;
};

export { DomainError };
