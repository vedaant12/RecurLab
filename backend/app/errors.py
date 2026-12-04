"""Errors whose message is safe to show to the user."""


class SolverError(ValueError):
    """Raised for invalid input; FastAPI turns it into a 422 with the message as `detail`."""
