/**
 * Runs a validator function against req.body and responds with 400
 * containing structured validation errors if invalid.
 */
function validateBody(validatorFn) {
  return (req, res, next) => {
    const errors = validatorFn(req.body);
    if (errors && errors.length > 0) {
      return res.status(400).json({
        message: errors[0],
        errors,
      });
    }
    next();
  };
}

module.exports = { validateBody };
