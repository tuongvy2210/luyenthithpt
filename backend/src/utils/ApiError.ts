export class ApiError extends Error {
  statusCode: number;
  errors: Record<string, string> | null;
  isOperational: boolean;

  constructor(statusCode: number, message: string, errors?: Record<string, string> | null) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors ?? null;
    this.isOperational = true;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export default ApiError;
