#!/usr/bin/env python
import os
import sys


def main():
    running_tests = len(sys.argv) > 1 and sys.argv[1] == "test"
    os.environ.setdefault(
        "DJANGO_SETTINGS_MODULE",
        "config.settings_test" if running_tests else "config.settings",
    )
    from django.core.management import execute_from_command_line

    execute_from_command_line(sys.argv)


if __name__ == "__main__":
    main()
