// Error reporting to Sentry without leaking request content.

/**
 * Send one exception to Sentry. The payload carries an allowlist of headers and
 * a redacted path: query strings, referrers, cookies and bodies never leave the
 * worker, because they can hold student data or session tokens.
 */
/** The exception payload: an allowlisted request view and nothing else. */
function buildPayload(err, request, env) {
  const requestUrl = new URL(request.url);
  return {
    event_id: crypto.randomUUID().replace(/-/g, ''),
    timestamp: new Date().toISOString().split('.')[0],
    platform: 'javascript',
    exception: {
      values: [
        {
          type: err.name || 'Error',
          value: err.message || String(err),
          stacktrace: err.stack
            ? { frames: err.stack.split('\n').slice(1).map((line) => ({ filename: line.trim() })) }
            : undefined,
        },
      ],
    },
    request: {
      url: `${requestUrl.origin}${requestUrl.pathname.startsWith('/api/') ? '/api/[redacted]' : '/'}`,
      method: request.method,
      headers: {
        'user-agent': request.headers.get('user-agent') || '',
        'content-type': request.headers.get('content-type') || '',
      },
    },
    environment: env.ENVIRONMENT || 'production',
  };
}

export async function reportErrorToSentry(err, request, env) {
  const dsn = env.SENTRY_DSN || '';
  if (!dsn) {
    return;
  }
  try {
    const dsnUrl = new URL(dsn);
    const projectId = dsnUrl.pathname.replace('/', '');
    const sentryUrl = `${dsnUrl.protocol}//${dsnUrl.host}/api/${projectId}/store/`;
    await fetch(sentryUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Sentry-Auth': `Sentry sentry_version=7,sentry_client=cloudflare-worker-custom/1.0.0,sentry_key=${dsnUrl.username}`,
      },
      body: JSON.stringify(buildPayload(err, request, env)),
    });
  } catch (sentryErr) {
    console.error('Failed to send error to Sentry:', sentryErr);
  }
}
