-- Migration to add Wikipedia-style rich text fields to universities

ALTER TABLE universities 
ADD COLUMN overview_description text,
ADD COLUMN atmosphere text,
ADD COLUMN requirements_summary text,
ADD COLUMN known_for text;
