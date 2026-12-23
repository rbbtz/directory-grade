-- Compares where Medicare says each clinician works with where the national registry says they work.
-- medicare: the CMS "National Downloadable File" of doctors and clinicians.
-- registry: practice locations from the NPPES monthly file, main offices plus the secondary location file.
-- Both hold: npi, address, city, state, zip (first five digits), phone (digits only).
CREATE OR REPLACE TABLE per_clinician AS
SELECT m.npi,
       max((r.zip = m.zip)::INT)                                                      AS same_zip,
       max((r.zip = m.zip AND regexp_extract(r.address, '(\d+)', 1) <> ''
            AND regexp_extract(r.address, '(\d+)', 1) = regexp_extract(m.address, '(\d+)', 1))::INT) AS same_address,
       max((upper(r.city) = upper(m.city) AND r.state = m.state)::INT)                AS same_city,
       coalesce(max((r.phone = m.phone AND m.phone <> '')::INT), 0)                   AS same_phone,
       max((r.state = m.state)::INT)                                                  AS same_state
FROM medicare m JOIN registry r USING (npi)
GROUP BY m.npi;

-- A clinician counts as a match when any one of their Medicare offices matches any one of their registry offices.
SELECT count(*)                                                        AS clinicians,
       sum((same_zip = 0)::INT)                                        AS no_shared_zip,
       sum((same_address = 0)::INT)                                    AS no_shared_address,
       sum((same_zip = 0 AND same_city = 0 AND same_phone = 0)::INT)   AS nothing_in_common,
       sum((same_state = 0)::INT)                                      AS different_states
FROM per_clinician;
