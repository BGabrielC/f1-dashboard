// Next replaces the message of server errors with a generic one in production
// but keeps a pre-set `digest`, so it is how the error boundary tells them apart.
export const RATE_LIMIT_DIGEST = "JOLPICA_RATE_LIMITED";
