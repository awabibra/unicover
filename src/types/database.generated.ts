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
      program_academic_requirements: DatabaseTable<{
        comparator: string
        credential_name: string
        id: string
        metric: string
        requirement_set_id: string
        requirement_text: string | null
        scale_max: number | null
        threshold: number | null
      }, 'comparator' | 'credential_name' | 'metric' | 'requirement_set_id'>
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
      program_language_requirements: DatabaseTable<{
        component_scores: Json
        exemption_text: string | null
        id: string
        language_tag: string
        minimum_overall: number | null
        requirement_set_id: string
        test_code: string
      }, 'language_tag' | 'requirement_set_id' | 'test_code'>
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
        subject_rule: string
        test_rule: string
      }, 'academic_year_start' | 'age_rule' | 'language_rule' | 'last_verified_at' | 'program_id' | 'qualification_system_id' | 'residency_scope' | 'subject_rule' | 'test_rule'>
      program_subject_requirements: DatabaseTable<{
        id: string
        is_required: boolean
        minimum_grade: string | null
        requirement_set_id: string
        subject_name: string
      }, 'requirement_set_id' | 'subject_name'>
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
      program_test_requirements: DatabaseTable<{
        id: string
        minimum_score: number | null
        requirement_set_id: string
        requirement_status: string
        test_code: string
      }, 'requirement_set_id' | 'requirement_status' | 'test_code'>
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
        code: string
        diploma_country_code: string | null
        id: string
        is_active: boolean
        is_global: boolean
        name: string
        source_url: string | null
      }, 'code' | 'name'>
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
