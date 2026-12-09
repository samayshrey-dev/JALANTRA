"""Logging filters preventing leakage of JWT tokens, secrets, or passwords."""
import logging
import re

_BEARER_RE = re.compile(r'(Bearer\s+)[A-Za-z0-9\-_\.=]+', re.IGNORECASE)
_SECRET_KV_RE = re.compile(
    r'((?:password|secret|token|refresh|access|authorization)["\']?\s*[:=]\s*["\']?)([^"\'\s,}]+)',
    re.IGNORECASE,
)


def redact_sensitive_text(text: str) -> str:
    """Mask bearer tokens and credential values in log messages cleanly."""
    if not isinstance(text, str):
        return text
    masked = _BEARER_RE.sub(r'\1[REDACTED]', text)
    masked = _SECRET_KV_RE.sub(r'\1[REDACTED]', masked)
    return masked


class SensitiveDataFilter(logging.Filter):
    """Apply token/password redaction before emitting application log records."""

    def filter(self, record):
        if isinstance(record.msg, str):
            record.msg = redact_sensitive_text(record.msg)
        if record.args:
            if isinstance(record.args, tuple):
                record.args = tuple(
                    redact_sensitive_text(arg) if isinstance(arg, str) else arg
                    for arg in record.args
                )
            elif isinstance(record.args, dict):
                record.args = {
                    k: redact_sensitive_text(v) if isinstance(v, str) else v
                    for k, v in record.args.items()
                }
        return True
