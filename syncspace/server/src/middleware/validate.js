// Zod validation middleware. Pass a schema keyed by request part.
// Usage: router.post("/x", validate({ body: schema }), handler)
export const validate = (schemas) => (req, res, next) => {
  try {
    for (const key of ["body", "query", "params"]) {
      if (schemas[key]) req[key] = schemas[key].parse(req[key]);
    }
    next();
  } catch (err) {
    return res.status(400).json({ error: "ValidationError", details: err.errors ?? String(err) });
  }
};
