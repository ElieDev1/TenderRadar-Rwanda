"""What an account may use.

Every limit goes through `limits_for`, so paid plans can be added later by changing this file
alone: look up the person's plan here and return its limits.
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class Limits:
    saved_opportunities: int
    alerts: int


FREE = Limits(saved_opportunities=500, alerts=10)


def limits_for(user) -> Limits:
    return FREE
