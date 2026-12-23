from django.conf import settings
from django.core.mail import EmailMessage

# Settings for Celery tasks that send email: retry when the mail server is unreachable.
RETRY = {"autoretry_for": (OSError,), "retry_backoff": True, "max_retries": 5}


def send_text_email(to, subject, paragraphs, *, name="", headers=None):
    greeting = f"Hello {name}," if name else "Hello,"
    body = "\n\n".join([greeting, *paragraphs, "TenderRadar Rwanda"])
    # Header values cannot contain line breaks, and titles come from users.
    subject = " ".join(subject.split())
    EmailMessage(subject, body, settings.DEFAULT_FROM_EMAIL, [to], headers=headers).send()
