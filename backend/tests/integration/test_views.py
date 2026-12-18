"""Every view in the public schema must run with the caller's permissions.

A view without security_invoker runs as its owner (postgres), which bypasses
Row Level Security on the tables it reads. One such view in an exposed schema
would hand every user's trips to anyone with the anon key, while every RLS test
on the tables themselves keeps passing.

Reads the catalog of the local stack directly; it never writes.
"""

import os

import psycopg
import pytest

pytestmark = [pytest.mark.integration, pytest.mark.enable_socket]

DB_URL = os.environ.get(
    "SUPABASE_TEST_DB_URL", "postgresql://postgres:postgres@127.0.0.1:54322/postgres"
)

# Views in public whose reloptions have no security_invoker=true/on. Postgres
# stores the option as written, so both spellings are accepted.
VIEWS_WITHOUT_SECURITY_INVOKER = """
    select c.relname
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'v'
      and not exists (
        select 1
        from unnest(coalesce(c.reloptions, '{}'::text[])) as option
        where lower(option) in ('security_invoker=true', 'security_invoker=on')
      )
    order by c.relname
"""


@pytest.fixture
def catalog():
    with psycopg.connect(DB_URL) as conn:
        conn.read_only = True
        with conn.cursor() as cursor:
            yield cursor


def test_catalog_is_the_app_database(catalog):
    """Guards the test below: an empty or wrong database has no views either."""
    catalog.execute(
        "select 1 from pg_catalog.pg_tables"
        " where schemaname = 'public' and tablename = 'itineraries'"
    )
    assert catalog.fetchone() is not None


def test_every_public_view_uses_security_invoker(catalog):
    catalog.execute(VIEWS_WITHOUT_SECURITY_INVOKER)
    offenders = [name for (name,) in catalog.fetchall()]
    assert offenders == [], (
        f"Views in public without security_invoker (they bypass RLS): {offenders}. "
        "Create them WITH (security_invoker = true)."
    )
