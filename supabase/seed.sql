-- Create temporary IDs for Universities
DO $$ 
DECLARE
    uni_harvard uuid := gen_random_uuid();
    uni_kaust uuid := gen_random_uuid();
    uni_tum uuid := gen_random_uuid();
    uni_eth uuid := gen_random_uuid();
    uni_nus uuid := gen_random_uuid();
    
    prog_harvard_cs uuid := gen_random_uuid();
    prog_kaust_ms uuid := gen_random_uuid();
    prog_tum_cs uuid := gen_random_uuid();
    prog_eth_cs uuid := gen_random_uuid();
    prog_nus_cs uuid := gen_random_uuid();
BEGIN

-- 1. Insert Universities
INSERT INTO universities (id, slug, name, city, country, global_ranking, ecosystem, image_url) VALUES
(uni_harvard, 'harvard', 'Harvard University', 'Cambridge', 'USA', 1, 'global_hub', 'https://picsum.photos/seed/harvard/1200/800'),
(uni_kaust, 'kaust', 'KAUST', 'Thuwal', 'Saudi Arabia', 100, 'emerging_frontier', 'https://picsum.photos/seed/kaust/1200/800'),
(uni_tum, 'tu-munich', 'TU Munich', 'Munich', 'Germany', 37, 'global_hub', 'https://picsum.photos/seed/tum/1200/800'),
(uni_eth, 'eth-zurich', 'ETH Zurich', 'Zurich', 'Switzerland', 7, 'global_hub', 'https://picsum.photos/seed/eth/1200/800'),
(uni_nus, 'nus', 'National University of Singapore', 'Singapore', 'Singapore', 8, 'global_hub', 'https://picsum.photos/seed/nus/1200/800');

-- 2. Insert Programs
INSERT INTO programs (id, university_id, title, degree_level, duration_months, tuition_per_year, instruction_language, core_disciplines) VALUES
(prog_harvard_cs, uni_harvard, 'B.A. in Computer Science', 'Bachelor''s', 48, 60000, 'English', '{"Computer Science", "Engineering"}'),
(prog_kaust_ms, uni_kaust, 'M.S. in Computer Science', 'Master''s', 24, 0, 'English', '{"Computer Science", "Engineering", "Data Science"}'),
(prog_tum_cs, uni_tum, 'B.Sc. in Informatics', 'Bachelor''s', 36, 4000, 'English', '{"Computer Science", "Informatics"}'),
(prog_eth_cs, uni_eth, 'B.Sc. in Computer Science', 'Bachelor''s', 36, 1500, 'German', '{"Computer Science"}'),
(prog_nus_cs, uni_nus, 'B.Comp. in Computer Science', 'Bachelor''s', 48, 30000, 'English', '{"Computer Science"}');

-- 3. Insert Scholarships
INSERT INTO scholarships (program_id, university_id, name, funding_type, monthly_stipend_eur, eligible_citizenships, extracurricular_requirements) VALUES
(prog_harvard_cs, uni_harvard, 'Need-Blind Financial Aid', 'Fully Funded', 0, '{"ALL"}', '{"Leadership", "Extracurricular Excellence"}'),
(prog_kaust_ms, uni_kaust, 'KAUST Fellowship', 'Fully Funded', 2500, '{"ALL"}', '{"Research Experience"}'),
(prog_tum_cs, uni_tum, 'State Subsidized Tuition', 'Zero Tuition', 0, '{"ALL"}', '{}'),
(prog_eth_cs, uni_eth, 'Swiss Subsidized Tuition', 'Partial', 0, '{"ALL"}', '{}'),
(prog_nus_cs, uni_nus, 'ASEAN Undergraduate Scholarship', 'Fully Funded', 400, '{"Indonesia", "Malaysia", "Philippines", "Thailand", "Vietnam"}', '{"Leadership"}');

END $$;
