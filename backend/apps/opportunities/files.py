"""Checks for uploaded documents. The content decides the type; the name must agree."""

import hashlib
import uuid
import zipfile
from pathlib import PurePath

from django.conf import settings
from django.core.exceptions import ValidationError

PDF = "application/pdf"
DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
EXTENSIONS = {".pdf": PDF, ".docx": DOCX, ".xlsx": XLSX}


def attachment_path(instance, filename):
    # Never use the uploader's name on disk.
    return f"attachments/{uuid.uuid4().hex}{PurePath(filename).suffix.lower()}"


def sniff_content_type(file):
    file.seek(0)
    try:
        head = file.read(5)
        if head == b"%PDF-":
            return PDF
        if head.startswith(b"PK\x03\x04"):
            file.seek(0)
            with zipfile.ZipFile(file) as archive:
                names = set(archive.namelist())
            if "word/document.xml" in names:
                return DOCX
            if "xl/workbook.xml" in names:
                return XLSX
    except zipfile.BadZipFile:
        pass
    finally:
        file.seek(0)
    return ""


def sha256_of(file):
    digest = hashlib.sha256()
    for chunk in file.chunks():
        digest.update(chunk)
    file.seek(0)
    return digest.hexdigest()


def validate_document(file):
    if getattr(file, "_committed", False):
        return  # Already checked when it was uploaded.
    if file.size > settings.MAX_UPLOAD_BYTES:
        limit = settings.MAX_UPLOAD_BYTES // (1024 * 1024)
        raise ValidationError(f"The file is larger than {limit} MB.")
    expected = EXTENSIONS.get(PurePath(file.name).suffix.lower())
    if expected is None:
        raise ValidationError("Upload a PDF, Word (.docx) or Excel (.xlsx) file.")
    if sniff_content_type(file) != expected:
        raise ValidationError("The file is damaged or its type does not match its name.")
