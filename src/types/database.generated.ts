export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

type DatabaseTable<
  Row,
  RequiredInsert extends keyof Row = never,
> = {
  Row: Row
  Insert: Omit<Partial<Row>, RequiredInsert> & Pick<Row, RequiredInsert>
  Update: Partial<Row>
  Relationships: []
}

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      applicant_assessment_attempts: DatabaseTable<{
        applicant_confirmed_at: string | null
        assessment_definition_id: string | null
        attempt_status: string
        capture_method: string
        category: string
        created_at: string
        grading_scale_id: string | null
        id: string
        overall_numeric_score: number | null
        raw_overall_score: string | null
        raw_test_name: string
        result_kind: string
        test_date: string | null
        updated_at: string
        user_id: string
      }, 'attempt_status' | 'category' | 'raw_test_name' | 'user_id'>
      applicant_assessment_scores: DatabaseTable<{
        assessment_component_id: string
        attempt_id: string
        grading_scale_id: string
        id: string
        numeric_score: number
        raw_score: string
        user_id: string
      }, 'assessment_component_id' | 'attempt_id' | 'grading_scale_id' | 'numeric_score' | 'raw_score' | 'user_id'>
      applicant_credential_mappings: DatabaseTable<{
        confidence: string
        credential_id: string
        mapping_method: string
        notes: string | null
        qualification_system_id: string | null
        review_state: string
        reviewed_at: string | null
        source_alias_id: string | null
        user_id: string
      }, 'confidence' | 'credential_id' | 'mapping_method' | 'review_state' | 'user_id'>
      applicant_credential_subjects: DatabaseTable<{
        created_at: string
        credential_id: string
        grade_band_id: string | null
        grading_scale_id: string | null
        id: string
        numeric_grade: number | null
        raw_grade: string
        raw_level: string | null
        raw_subject_name: string
        secondary_subject_id: string | null
        subject_level_id: string | null
        updated_at: string
        user_id: string
      }, 'credential_id' | 'raw_grade' | 'raw_subject_name' | 'user_id'>
      applicant_secondary_credentials: DatabaseTable<{
        applicant_confirmed_at: string | null
        awarding_body_id: string | null
        awarding_body_name_raw: string | null
        awarding_body_unknown: boolean
        capture_method: string
        claimed_qualification_system_id: string | null
        completion_status: string
        created_at: string
        diploma_country_code: string
        exact_credential_name: string
        graduation_year: number
        id: string
        is_primary: boolean
        original_scale_name: string
        overall_grade_band_id: string | null
        overall_grading_scale_id: string | null
        overall_numeric_value: number | null
        raw_result: string
        result_kind: string
        school_city: string | null
        school_country_code: string | null
        school_name: string | null
        school_website_url: string | null
        updated_at: string
        user_id: string
      }, 'completion_status' | 'diploma_country_code' | 'exact_credential_name' | 'graduation_year' | 'original_scale_name' | 'raw_result' | 'result_kind' | 'user_id'>
      assessment_components: DatabaseTable<{
        assessment_definition_id: string
        code: string
        grading_scale_id: string
        id: string
        name: string
      }, 'assessment_definition_id' | 'code' | 'grading_scale_id' | 'name'>
      assessment_definitions: DatabaseTable<{
        awarding_body_name: string
        canonical_name: string
        category: string
        code: string
        id: string
        language_tag: string | null
        last_verified_at: string
        source_id: string
        validity_months: number | null
        verification_status: string
      }, 'awarding_body_name' | 'canonical_name' | 'category' | 'code' | 'last_verified_at' | 'source_id'>
      assessment_scales: DatabaseTable<{
        assessment_definition_id: string
        code: string
        direction: string
        id: string
        increment: number | null
        name: string
        numeric_max: number
        numeric_min: number
      }, 'assessment_definition_id' | 'code' | 'name' | 'numeric_max' | 'numeric_min'>
      awarding_bodies: DatabaseTable<{
        canonical_name: string
        code: string
        country_code: string | null
        id: string
        is_global: boolean
        last_verified_at: string
        official_website_url: string
        source_id: string
        verification_status: string
      }, 'canonical_name' | 'code' | 'last_verified_at' | 'official_website_url' | 'source_id'>
      catalog_evidence: DatabaseTable<{
        claim_type: string
        cost_period_id: string | null
        evidence_locator: string | null
        id: string
        intake_id: string | null
        offering_id: string | null
        program_id: string | null
        requirement_set_id: string | null
        source_id: string
        university_id: string | null
        verified_at: string
      }, 'claim_type' | 'source_id' | 'verified_at'>
      catalog_sources: DatabaseTable<{
        authority_type: string
        canonical_url: string
        content_hash: string | null
        id: string
        is_official: boolean
        last_checked_at: string | null
        publisher: string
        retrieved_at: string
        source_kind: string
        title: string | null
        verification_status: string
      }, 'authority_type' | 'canonical_url' | 'is_official' | 'publisher' | 'source_kind'>
      catalog_verification_events: DatabaseTable<{
        id: string
        notes: string | null
        outcome: string
        program_id: string | null
        requirement_set_id: string | null
        source_id: string | null
        university_id: string | null
        verified_at: string
        verifier_type: string
      }, 'outcome' | 'verifier_type'>
      country_taxonomy: {
        Row: {
          destination_allowed: boolean
          destination_region: string | null
          iso_alpha2: string
          iso_alpha3: string
          iso_numeric: string
          name: string
          region: string | null
          region_code: string | null
          subregion: string | null
          subregion_code: string | null
        }
        Insert: {
          destination_allowed: boolean
          destination_region?: string | null
          iso_alpha2: string
          iso_alpha3: string
          iso_numeric: string
          name: string
          region?: string | null
          region_code?: string | null
          subregion?: string | null
          subregion_code?: string | null
        }
        Update: {
          destination_allowed?: boolean
          destination_region?: string | null
          iso_alpha2?: string
          iso_alpha3?: string
          iso_numeric?: string
          name?: string
          region?: string | null
          region_code?: string | null
          subregion?: string | null
          subregion_code?: string | null
        }
        Relationships: []
      }
      qualification_aliases: DatabaseTable<{
        alias: string
        diploma_country_code: string | null
        id: string
        is_official: boolean
        language_tag: string | null
        normalized_alias: string
        qualification_system_id: string
        source_id: string
      }, 'alias' | 'qualification_system_id' | 'source_id'>
      qualification_equivalencies: DatabaseTable<{
        confidence: string
        effective_from: string | null
        effective_to: string | null
        evidence_date: string
        id: string
        jurisdiction_country_code: string
        notes: string
        recognition_decision: string
        recognition_scope: string
        reference_qualification_system_id: string | null
        review_status: string
        source_id: string
        source_qualification_system_id: string
      }, 'confidence' | 'evidence_date' | 'jurisdiction_country_code' | 'notes' | 'recognition_decision' | 'recognition_scope' | 'review_status' | 'source_id' | 'source_qualification_system_id'>
      qualification_grade_bands: DatabaseTable<{
        code: string
        grading_scale_id: string
        id: string
        is_passing: boolean | null
        label: string
        sort_rank: number
      }, 'code' | 'grading_scale_id' | 'label' | 'sort_rank'>
      qualification_grading_scales: DatabaseTable<{
        applies_to: string
        code: string
        direction: string
        id: string
        last_verified_at: string
        name: string
        numeric_max: number | null
        numeric_min: number | null
        passing_numeric: number | null
        qualification_system_id: string
        source_id: string
        value_type: string
        verification_status: string
      }, 'applies_to' | 'code' | 'direction' | 'last_verified_at' | 'name' | 'qualification_system_id' | 'source_id' | 'value_type'>
      qualification_sources: DatabaseTable<{
        canonical_url: string
        id: string
        is_official: boolean
        jurisdiction_country_code: string | null
        last_checked_at: string
        publisher: string
        retrieved_at: string
        source_date: string | null
        title: string
        verification_status: string
      }, 'canonical_url' | 'last_checked_at' | 'publisher' | 'title'>
      qualification_subject_levels: DatabaseTable<{
        code: string
        id: string
        name: string
        qualification_system_id: string
        sort_rank: number | null
      }, 'code' | 'name' | 'qualification_system_id'>
      qualification_system_countries: DatabaseTable<{
        country_code: string
        qualification_system_id: string
        relationship: string
      }, 'country_code' | 'qualification_system_id' | 'relationship'>
      program_academic_requirements: DatabaseTable<{
        comparator: string
        grading_scale_id: string | null
        id: string
        required_subject_count: number | null
        requirement_kind: string
        requirement_set_id: string
        requirement_text: string | null
        threshold_grade_band_id: string | null
        threshold_numeric: number | null
      }, 'comparator' | 'requirement_kind' | 'requirement_set_id'>
      program_assessment_component_requirements: DatabaseTable<{
        assessment_component_id: string
        assessment_requirement_id: string
        comparator: string
        grading_scale_id: string
        id: string
        threshold_numeric: number
      }, 'assessment_component_id' | 'assessment_requirement_id' | 'grading_scale_id' | 'threshold_numeric'>
      program_assessment_requirement_groups: DatabaseTable<{
        category: string
        id: string
        label: string | null
        language_tag: string | null
        minimum_satisfied: number | null
        operator: string
        requirement_set_id: string
      }, 'category' | 'operator' | 'requirement_set_id'>
      program_assessment_requirements: DatabaseTable<{
        assessment_definition_id: string
        comparator: string
        grading_scale_id: string
        group_id: string
        id: string
        notes: string | null
        threshold_numeric: number
      }, 'assessment_definition_id' | 'grading_scale_id' | 'group_id' | 'threshold_numeric'>
      program_cost_items: DatabaseTable<{
        amount: number
        cadence: string
        cost_period_id: string
        fee_type: string
        id: string
        is_required: boolean
        label: string
      }, 'amount' | 'cadence' | 'cost_period_id' | 'fee_type' | 'label'>
      program_cost_periods: DatabaseTable<{
        academic_year_start: number
        audience: string
        currency_code: string
        id: string
        is_current: boolean
        program_id: string
        required_fees_complete: boolean
      }, 'academic_year_start' | 'currency_code' | 'program_id'>
      program_grade_profile_requirements: DatabaseTable<{
        academic_requirement_id: string
        id: string
        minimum_grade_band_id: string
        position: number
      }, 'academic_requirement_id' | 'minimum_grade_band_id' | 'position'>
      program_intelligence: {
        Row: {
          career_prospects: string | null
          created_at: string
          difficulty: string | null
          industry_links: string | null
          known_for: Json | null
          program_id: string
          updated_at: string
        }
        Insert: {
          career_prospects?: string | null
          created_at?: string
          difficulty?: string | null
          industry_links?: string | null
          known_for?: Json | null
          program_id: string
          updated_at?: string
        }
        Update: {
          career_prospects?: string | null
          created_at?: string
          difficulty?: string | null
          industry_links?: string | null
          known_for?: Json | null
          program_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_intelligence_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: true
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      program_intakes: DatabaseTable<{
        academic_year_start: number
        application_deadline: string | null
        application_opens_on: string | null
        application_status: string
        deadline_type: string
        id: string
        intake_name: string
        is_active: boolean
        offering_id: string
        starts_on: string | null
      }, 'academic_year_start' | 'application_status' | 'deadline_type' | 'intake_name' | 'offering_id'>
      program_offerings: DatabaseTable<{
        campus: string | null
        duration_months: number
        id: string
        is_active: boolean
        program_id: string
        study_mode: string
      }, 'duration_months' | 'program_id' | 'study_mode'>
      program_redirects: DatabaseTable<{
        canonical_program_id: string
        created_at: string
        old_program_id: string
        reason: string
      }, 'canonical_program_id' | 'old_program_id' | 'reason'>
      program_requirement_residencies: DatabaseTable<{
        country_code: string
        eligibility: string
        requirement_set_id: string
      }, 'country_code' | 'eligibility' | 'requirement_set_id'>
      program_requirement_sets: DatabaseTable<{
        academic_year_start: number
        age_rule: string
        diploma_country_code: string | null
        id: string
        is_active: boolean
        language_rule: string
        last_verified_at: string
        maximum_age: number | null
        minimum_age: number | null
        program_id: string
        qualification_system_id: string
        residency_scope: string
        route_code: string
        route_label: string | null
        subject_rule: string
        test_rule: string
      }, 'academic_year_start' | 'age_rule' | 'language_rule' | 'last_verified_at' | 'program_id' | 'qualification_system_id' | 'residency_scope' | 'subject_rule' | 'test_rule'>
      program_subject_requirement_groups: DatabaseTable<{
        id: string
        label: string | null
        minimum_satisfied: number | null
        operator: string
        requirement_set_id: string
        sort_order: number
      }, 'operator' | 'requirement_set_id'>
      program_subject_requirements: DatabaseTable<{
        comparator: string
        grading_scale_id: string
        group_id: string
        id: string
        requirement_text: string | null
        secondary_subject_id: string
        subject_level_id: string | null
        threshold_grade_band_id: string | null
        threshold_numeric: number | null
      }, 'grading_scale_id' | 'group_id' | 'secondary_subject_id'>
      program_subjects: DatabaseTable<{
        is_primary: boolean
        program_id: string
        subject_code: string
      }, 'program_id' | 'subject_code'>
      program_teaching_languages: DatabaseTable<{
        is_primary: boolean
        language_tag: string
        program_id: string
      }, 'language_tag' | 'program_id'>
      programs: {
        Row: {
          accepted_curriculums: string[] | null
          admission_requirements: Json | null
          archive_reasons: string[]
          archived_at: string | null
          catalog_status: string
          core_disciplines: string[]
          created_at: string
          degree_level: string
          duration_months: number | null
          id: string
          instruction_language: string
          is_active: boolean
          last_verified_at: string | null
          max_age_limit: number | null
          min_alevel_points: number | null
          min_undergrad_gpa: number | null
          official_application_url: string | null
          official_program_url: string | null
          requires_gmat_gre: boolean | null
          requires_research_proposal: boolean | null
          source_origin: string
          target_intakes: string[] | null
          title: string
          tuition_domestic: number | null
          tuition_international: number | null
          university_id: string
        }
        Insert: {
          accepted_curriculums?: string[] | null
          admission_requirements?: Json | null
          archive_reasons?: string[]
          archived_at?: string | null
          catalog_status?: string
          core_disciplines?: string[]
          created_at?: string
          degree_level: string
          duration_months?: number | null
          id?: string
          instruction_language?: string
          is_active?: boolean
          last_verified_at?: string | null
          max_age_limit?: number | null
          min_alevel_points?: number | null
          min_undergrad_gpa?: number | null
          official_application_url?: string | null
          official_program_url?: string | null
          requires_gmat_gre?: boolean | null
          requires_research_proposal?: boolean | null
          source_origin?: string
          target_intakes?: string[] | null
          title: string
          tuition_domestic?: number | null
          tuition_international?: number | null
          university_id: string
        }
        Update: {
          accepted_curriculums?: string[] | null
          admission_requirements?: Json | null
          archive_reasons?: string[]
          archived_at?: string | null
          catalog_status?: string
          core_disciplines?: string[]
          created_at?: string
          degree_level?: string
          duration_months?: number | null
          id?: string
          instruction_language?: string
          is_active?: boolean
          last_verified_at?: string | null
          max_age_limit?: number | null
          min_alevel_points?: number | null
          min_undergrad_gpa?: number | null
          official_application_url?: string | null
          official_program_url?: string | null
          requires_gmat_gre?: boolean | null
          requires_research_proposal?: boolean | null
          source_origin?: string
          target_intakes?: string[] | null
          title?: string
          tuition_domestic?: number | null
          tuition_international?: number | null
          university_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "programs_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      qualification_systems: DatabaseTable<{
        awarding_body_id: string | null
        code: string
        diploma_country_code: string | null
        id: string
        is_active: boolean
        is_global: boolean
        last_verified_at: string | null
        name: string
        passing_standard_kind: string | null
        passing_standard_text: string | null
        primary_source_id: string | null
        source_url: string | null
        verification_status: string
      }, 'code' | 'name'>
      secondary_subject_aliases: DatabaseTable<{
        alias: string
        id: string
        language_tag: string | null
        normalized_alias: string
        secondary_subject_id: string
      }, 'alias' | 'secondary_subject_id'>
      secondary_subjects: DatabaseTable<{
        canonical_name: string
        code: string
        id: string
        is_active: boolean
      }, 'canonical_name' | 'code'>
      scholarships: {
        Row: {
          created_at: string
          eligible_citizenships: string[] | null
          eligible_residencies: string[] | null
          extracurricular_requirements: string[] | null
          funding_type: string
          id: string
          monthly_stipend_eur: number | null
          name: string
          program_id: string | null
          university_id: string
        }
        Insert: {
          created_at?: string
          eligible_citizenships?: string[] | null
          eligible_residencies?: string[] | null
          extracurricular_requirements?: string[] | null
          funding_type: string
          id?: string
          monthly_stipend_eur?: number | null
          name: string
          program_id?: string | null
          university_id: string
        }
        Update: {
          created_at?: string
          eligible_citizenships?: string[] | null
          eligible_residencies?: string[] | null
          extracurricular_requirements?: string[] | null
          funding_type?: string
          id?: string
          monthly_stipend_eur?: number | null
          name?: string
          program_id?: string | null
          university_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scholarships_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scholarships_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      universities: {
        Row: {
          archive_reasons: string[]
          archived_at: string | null
          canonical_name: string | null
          catalog_status: string
          city: string
          country: string
          country_code: string
          created_at: string
          ecosystem: string | null
          global_ranking: number | null
          id: string
          image_url: string | null
          institution_type: string | null
          is_active: boolean
          last_verified_at: string | null
          lat: number | null
          lng: number | null
          name: string
          official_website_url: string | null
          recognition_status: string | null
          slug: string
          source_origin: string
        }
        Insert: {
          archive_reasons?: string[]
          archived_at?: string | null
          canonical_name?: string | null
          catalog_status?: string
          city: string
          country: string
          country_code: string
          created_at?: string
          ecosystem?: string | null
          global_ranking?: number | null
          id?: string
          image_url?: string | null
          institution_type?: string | null
          is_active?: boolean
          last_verified_at?: string | null
          lat?: number | null
          lng?: number | null
          name: string
          official_website_url?: string | null
          recognition_status?: string | null
          slug: string
          source_origin?: string
        }
        Update: {
          archive_reasons?: string[]
          archived_at?: string | null
          canonical_name?: string | null
          catalog_status?: string
          city?: string
          country?: string
          country_code?: string
          created_at?: string
          ecosystem?: string | null
          global_ranking?: number | null
          id?: string
          image_url?: string | null
          institution_type?: string | null
          is_active?: boolean
          last_verified_at?: string | null
          lat?: number | null
          lng?: number | null
          name?: string
          official_website_url?: string | null
          recognition_status?: string | null
          slug?: string
          source_origin?: string
        }
        Relationships: [
          {
            foreignKeyName: "universities_country_code_fkey"
            columns: ["country_code"]
            isOneToOne: false
            referencedRelation: "country_taxonomy"
            referencedColumns: ["iso_alpha2"]
          },
        ]
      }
      university_aliases: DatabaseTable<{
        alias: string
        id: string
        is_official: boolean
        language_tag: string | null
        normalized_alias: string
        university_id: string
      }, 'alias' | 'university_id'>
      university_profiles: {
        Row: {
          academics_summary: string | null
          admissions_competitiveness: string | null
          atmosphere: string | null
          career_outcomes: string | null
          cons: Json | null
          cost_of_living_summary: string | null
          created_at: string
          history_background: string | null
          housing_affordability: string | null
          known_for: Json | null
          overview_description: string | null
          pros: Json | null
          reputation_summary: string | null
          requirements_summary: string | null
          student_life: string | null
          student_quotes: Json | null
          student_sentiment_score: number | null
          university_id: string
          updated_at: string
        }
        Insert: {
          academics_summary?: string | null
          admissions_competitiveness?: string | null
          atmosphere?: string | null
          career_outcomes?: string | null
          cons?: Json | null
          cost_of_living_summary?: string | null
          created_at?: string
          history_background?: string | null
          housing_affordability?: string | null
          known_for?: Json | null
          overview_description?: string | null
          pros?: Json | null
          reputation_summary?: string | null
          requirements_summary?: string | null
          student_life?: string | null
          student_quotes?: Json | null
          student_sentiment_score?: number | null
          university_id: string
          updated_at?: string
        }
        Update: {
          academics_summary?: string | null
          admissions_competitiveness?: string | null
          atmosphere?: string | null
          career_outcomes?: string | null
          cons?: Json | null
          cost_of_living_summary?: string | null
          created_at?: string
          history_background?: string | null
          housing_affordability?: string | null
          known_for?: Json | null
          overview_description?: string | null
          pros?: Json | null
          reputation_summary?: string | null
          requirements_summary?: string | null
          student_life?: string | null
          student_quotes?: Json | null
          student_sentiment_score?: number | null
          university_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "university_profiles_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: true
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      university_sources: {
        Row: {
          confidence_score: number | null
          created_at: string
          id: string
          source_type: string
          title: string | null
          university_id: string
          url: string | null
        }
        Insert: {
          confidence_score?: number | null
          created_at?: string
          id?: string
          source_type: string
          title?: string | null
          university_id: string
          url?: string | null
        }
        Update: {
          confidence_score?: number | null
          created_at?: string
          id?: string
          source_type?: string
          title?: string | null
          university_id?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "university_sources_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      university_redirects: DatabaseTable<{
        canonical_university_id: string
        created_at: string
        old_university_id: string
        reason: string
      }, 'canonical_university_id' | 'old_university_id' | 'reason'>
      user_pipelines: {
        Row: {
          created_at: string | null
          id: string
          university_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          university_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          university_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_pipelines_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_pipelines_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_profiles: {
        Row: {
          academic_grades: string[] | null
          academic_score: number | null
          age_bracket: string | null
          baseline_gpa: number | null
          citizenship: string | null
          citizenship_country_code: string | null
          core_discipline: string | null
          created_at: string
          curriculum: string | null
          dealbreakers: string | null
          degree_level: string | null
          diploma_country_code: string | null
          extracurriculars: string[] | null
          formal_english_cert: Json | null
          funding_need: string | null
          has_university_credits: boolean | null
          id: string
          languages: Json | null
          max_annual_tuition: number | null
          max_monthly_living: number | null
          primary_objective: string | null
          residency: string | null
          residency_country_code: string | null
          standardized_test: Json | null
          strongest_subjects: string[] | null
          target_intake: string | null
          target_regions: string[] | null
          undergrad_grade: string | null
          undergrad_region: string | null
          updated_at: string
          will_learn_language: boolean | null
        }
        Insert: {
          academic_grades?: string[] | null
          academic_score?: number | null
          age_bracket?: string | null
          baseline_gpa?: number | null
          citizenship?: string | null
          citizenship_country_code?: string | null
          core_discipline?: string | null
          created_at?: string
          curriculum?: string | null
          dealbreakers?: string | null
          degree_level?: string | null
          diploma_country_code?: string | null
          extracurriculars?: string[] | null
          formal_english_cert?: Json | null
          funding_need?: string | null
          has_university_credits?: boolean | null
          id: string
          languages?: Json | null
          max_annual_tuition?: number | null
          max_monthly_living?: number | null
          primary_objective?: string | null
          residency?: string | null
          residency_country_code?: string | null
          standardized_test?: Json | null
          strongest_subjects?: string[] | null
          target_intake?: string | null
          target_regions?: string[] | null
          undergrad_grade?: string | null
          undergrad_region?: string | null
          updated_at?: string
          will_learn_language?: boolean | null
        }
        Update: {
          academic_grades?: string[] | null
          academic_score?: number | null
          age_bracket?: string | null
          baseline_gpa?: number | null
          citizenship?: string | null
          citizenship_country_code?: string | null
          core_discipline?: string | null
          created_at?: string
          curriculum?: string | null
          dealbreakers?: string | null
          degree_level?: string | null
          diploma_country_code?: string | null
          extracurriculars?: string[] | null
          formal_english_cert?: Json | null
          funding_need?: string | null
          has_university_credits?: boolean | null
          id?: string
          languages?: Json | null
          max_annual_tuition?: number | null
          max_monthly_living?: number | null
          primary_objective?: string | null
          residency?: string | null
          residency_country_code?: string | null
          standardized_test?: Json | null
          strongest_subjects?: string[] | null
          target_intake?: string | null
          target_regions?: string[] | null
          undergrad_grade?: string | null
          undergrad_region?: string | null
          updated_at?: string
          will_learn_language?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "user_profiles_citizenship_country_code_fkey"
            columns: ["citizenship_country_code"]
            isOneToOne: false
            referencedRelation: "country_taxonomy"
            referencedColumns: ["iso_alpha2"]
          },
          {
            foreignKeyName: "user_profiles_diploma_country_code_fkey"
            columns: ["diploma_country_code"]
            isOneToOne: false
            referencedRelation: "country_taxonomy"
            referencedColumns: ["iso_alpha2"]
          },
          {
            foreignKeyName: "user_profiles_residency_country_code_fkey"
            columns: ["residency_country_code"]
            isOneToOne: false
            referencedRelation: "country_taxonomy"
            referencedColumns: ["iso_alpha2"]
          },
        ]
      }
      subject_taxonomy: DatabaseTable<{
        code: string
        level: string
        name: string
        parent_code: string | null
        source_url: string
      }, 'code' | 'level' | 'name' | 'source_url'>
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
