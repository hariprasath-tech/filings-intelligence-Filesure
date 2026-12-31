export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.type === 'entity.too.large' || err?.status === 413) {
    return res.status(413).json({
      error: 'Payload too large. Maximum allowed size is 1 MB.',
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Invalid JSON body. Please check your JSON syntax.',
    });
  }

  if (err?.status && err.status >= 400 && err.status < 600) {
    return res.status(err.status).json({
      error: err.message || 'Request could not be processed.',
    });
  }

  return res.status(500).json({
    error: 'Internal server error. Please try again later.',
  });
}
