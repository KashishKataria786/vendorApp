import { AppError } from './error.js';

export function validate(schemas) {
  return (req, _res, next) => {
    try {
      if (schemas.body) {
        const parsed = schemas.body.safeParse(req.body);
        if (!parsed.success) {
          const first = parsed.error.issues[0];
          const path = first?.path?.join('.') || 'input';
          throw new AppError(400, 'VALIDATION_ERROR', `${path}: ${first?.message || 'Invalid input'}`);
        }
        req.body = parsed.data;
      }
      if (schemas.query) {
        const parsed = schemas.query.safeParse(req.query);
        if (!parsed.success) {
          const first = parsed.error.issues[0];
          throw new AppError(400, 'VALIDATION_ERROR', first?.message || 'Invalid query');
        }
        req.query = parsed.data;
      }
      if (schemas.params) {
        const parsed = schemas.params.safeParse(req.params);
        if (!parsed.success) {
          const first = parsed.error.issues[0];
          throw new AppError(400, 'VALIDATION_ERROR', first?.message || 'Invalid parameter');
        }
        req.params = parsed.data;
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}
