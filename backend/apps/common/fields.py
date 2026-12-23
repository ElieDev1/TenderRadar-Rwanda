import secrets

from django.core.validators import RegexValidator
from django.db import models
from django.utils.text import slugify

_SLUG_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"


class CountryField(models.CharField):
    """ISO 3166-1 alpha-2 code. Names are produced by the frontend."""

    def __init__(self, **kwargs):
        kwargs["max_length"] = 2
        kwargs.setdefault(
            "validators", [RegexValidator(r"^[A-Z]{2}$", "Use a two-letter code such as RW.")]
        )
        kwargs.setdefault("help_text", "Two-letter country code, for example RW.")
        super().__init__(**kwargs)


def unique_slug(text):
    """Readable slug with a random ending. Many notices share the same title."""
    suffix = "".join(secrets.choice(_SLUG_ALPHABET) for _ in range(6))
    return f"{slugify(text)[:80].strip('-') or 'item'}-{suffix}"
