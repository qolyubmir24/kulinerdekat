-- M0-03: ekstensi PostGIS (spasial) + pg_trgm (pencarian nama fuzzy)
create extension if not exists postgis;
create extension if not exists pg_trgm;
