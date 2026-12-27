"""The app's settings, each from the environment with what a developer's machine has."""

import os

DATABASE_URL = os.environ.get(
    "DATABASE_URL", "postgresql+asyncpg://skelett:skelett@localhost:5436/reference"
)
# Unpooled for the tests, which serve the app on a loop of its own beside theirs.
DATABASE_POOLED = os.environ.get("DATABASE_POOLED", "true") == "true"
# Whether the app starts with two people and a few customers, as the browser test and a
# developer's first look want it.
SEED = os.environ.get("REFERENCE_SEED", "false") == "true"
# Where the pages are served, for the links the app mails.
PAGES_URL = os.environ.get("PAGES_URL", "http://localhost:5176")
# Whether the app has anything to mail with. This one has a stand-in, which keeps what it
# would mail. Without, whoever looks after people is handed a link to pass on, as on a
# machine or in an installation whose mailbox is not set up yet.
MAILS = os.environ.get("REFERENCE_MAILS", "true") == "true"
