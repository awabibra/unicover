-- Migration SQL Block
DROP TABLE IF EXISTS scholarships CASCADE;
DROP TABLE IF EXISTS programs CASCADE;
DROP TABLE IF EXISTS universities CASCADE;

CREATE TABLE universities (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug text UNIQUE NOT NULL,
    name text NOT NULL,
    country text NOT NULL,
    city text NOT NULL,
    lat numeric,
    lng numeric,
    global_ranking integer DEFAULT 9999,
    ecosystem text CHECK (ecosystem IN ('global_hub', 'traditional_crucible', 'emerging_frontier')),
    image_url text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE programs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id uuid REFERENCES universities(id) ON DELETE CASCADE NOT NULL,
    title text NOT NULL,
    degree_level text NOT NULL CHECK (degree_level IN ('Bachelor''s', 'Master''s', 'PhD')),
    duration_months integer,
    tuition_per_year integer NOT NULL,
    instruction_language text NOT NULL DEFAULT 'English',
    core_disciplines text[] NOT NULL DEFAULT '{}',
    accepted_curriculums text[] DEFAULT '{}',
    min_gpa_us numeric(3,2),
    min_ib_score integer,
    min_alevel_points integer,
    requires_sat boolean DEFAULT false,
    requires_gmat_gre boolean DEFAULT false,
    min_undergrad_gpa numeric(3,2),
    requires_research_proposal boolean DEFAULT false,
    max_age_limit integer DEFAULT NULL,
    target_intakes text[] DEFAULT '{"September", "Spring"}',
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE scholarships (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id uuid REFERENCES programs(id) ON DELETE CASCADE,
    university_id uuid REFERENCES universities(id) ON DELETE CASCADE NOT NULL,
    name text NOT NULL,
    funding_type text NOT NULL CHECK (funding_type IN ('Fully Funded', 'Zero Tuition', 'Partial')),
    monthly_stipend_eur integer DEFAULT 0,
    eligible_citizenships text[] DEFAULT '{"ALL"}',
    eligible_residencies text[] DEFAULT '{"ALL"}',
    extracurricular_requirements text[] DEFAULT '{}',
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE OR REPLACE FUNCTION match_unicover_programs(
    p_degree_level text,
    p_citizenship text,
    p_residency text,
    p_target_intake text,
    p_user_age integer,
    p_languages_spoken text[],
    p_willing_to_learn_b2 boolean,
    p_curriculum text,
    p_financial_reality text,
    p_gpa numeric DEFAULT NULL,
    p_ib_score integer DEFAULT NULL,
    p_alevel_points integer DEFAULT NULL,
    p_has_sat boolean DEFAULT false,
    p_undergrad_gpa numeric DEFAULT NULL,
    p_has_gmat_gre boolean DEFAULT false,
    p_dealbreakers text DEFAULT ''
)
RETURNS TABLE (
    program_id uuid,
    program_title text,
    degree_level text,
    tuition_per_year integer,
    instruction_language text,
    university_name text,
    university_country text,
    university_city text,
    matching_scholarship_name text,
    funding_type text,
    monthly_stipend_eur integer
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id AS program_id,
        p.title AS program_title,
        p.degree_level,
        p.tuition_per_year,
        p.instruction_language,
        u.name AS university_name,
        u.country AS university_country,
        u.city AS university_city,
        s.name AS matching_scholarship_name,
        COALESCE(s.funding_type, 'None') AS funding_type,
        COALESCE(s.monthly_stipend_eur, 0) AS monthly_stipend_eur
    FROM programs p
    JOIN universities u ON p.university_id = u.id
    LEFT JOIN scholarships s ON s.program_id = p.id OR (s.university_id = u.id AND s.program_id IS NULL)
    WHERE 
        p.degree_level = p_degree_level
        AND (p_target_intake = ANY (p.target_intakes) OR p.target_intakes = '{}')
        AND (p.max_age_limit IS NULL OR p_user_age <= p.max_age_limit)
        AND (s.id IS NULL OR 'ALL' = ANY(s.eligible_citizenships) OR p_citizenship = ANY(s.eligible_citizenships))
        AND (s.id IS NULL OR 'ALL' = ANY(s.eligible_residencies) OR p_residency = ANY(s.eligible_residencies))
        AND (p.instruction_language = ANY(p_languages_spoken) OR (p_willing_to_learn_b2 = true AND u.country IN ('Germany', 'Austria', 'Norway')))
        AND (p_degree_level IN ('Master''s', 'PhD') OR p.accepted_curriculums = '{}' OR p_curriculum = ANY(p.accepted_curriculums))
        AND (p_gpa IS NULL OR p.min_gpa_us IS NULL OR p_gpa >= p.min_gpa_us)
        AND (p_ib_score IS NULL OR p.min_ib_score IS NULL OR p_ib_score >= p.min_ib_score)
        AND (p_alevel_points IS NULL OR p.min_alevel_points IS NULL OR p_alevel_points >= p.min_alevel_points)
        AND (p.requires_sat = false OR p_has_sat = true)
        AND (p_degree_level = 'Bachelor''s' OR p_undergrad_gpa IS NULL OR p.min_undergrad_gpa IS NULL OR p_undergrad_gpa >= p.min_undergrad_gpa)
        AND (p_degree_level = 'Bachelor''s' OR p.requires_gmat_gre = false OR p_has_gmat_gre = true)
        AND (
            p_financial_reality = 'Moderate Budget' AND p.tuition_per_year <= 15000
            OR p_financial_reality = 'Strict Budget' AND p.tuition_per_year <= 5000
            OR p_financial_reality = 'Zero Tuition' AND (p.tuition_per_year = 0 OR s.funding_type = 'Zero Tuition')
            OR p_financial_reality = 'Fully Funded' AND s.funding_type = 'Fully Funded'
        )
        AND (p_dealbreakers = '' OR NOT (u.city ILIKE '%' || p_dealbreakers || '%' OR u.country ILIKE '%' || p_dealbreakers || '%' OR p.title ILIKE '%' || p_dealbreakers || '%'));
END;
$$ LANGUAGE plpgsql;
