/**
 * Validate `req[source]` against a Joi schema. Unknown keys are stripped and the
 * converted value replaces the original, so controllers only ever see clean,
 * typed input. `schema` may be a function of `req` to pick a schema per request.
 */
const validate = (schema, source = 'body') => (req, res, next) => {
    const resolved = typeof schema === 'function' && !schema.validate ? schema(req) : schema;
    const { error, value } = resolved.validate(req[source] ?? {}, {
        abortEarly: false,
        stripUnknown: true,
        convert: true
    });

    if (error) {
        const message = error.details.map((detail) => detail.message.replace(/"/g, '')).join(', ');
        return res.status(400).json({ success: false, message });
    }

    if (source === 'query') {
        // req.query is a getter on newer Express versions; keep a typed copy instead.
        req.validatedQuery = value;
    } else {
        req[source] = value;
    }
    return next();
};

module.exports = validate;
