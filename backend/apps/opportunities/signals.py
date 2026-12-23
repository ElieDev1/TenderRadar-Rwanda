from django.dispatch import Signal

# Sent inside the transaction that changes the status. Arguments: opportunity, previous, actor.
status_changed = Signal()
