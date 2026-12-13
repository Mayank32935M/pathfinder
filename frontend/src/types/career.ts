export interface FutureMeScene {
  id: string;
  label: string;
  prompt_hint: string;
}

export interface CareerRecord {
  id: string;
  title: string;
  category: string;
  short_description: string;
  overview: string;
  day_to_day: string[];
  required_qualifications: string;
  relevant_subjects: string[];
  stream_compatibility: {
    primary: string[];
    alternative: string[];
  };
  undergraduate_degrees: string[];
  entrance_exams: string[];
  institution_eligibility: string;
  required_skills: string[];
  specializations: string[];
  career_opportunities: string[];
  indian_and_global_scope: string;
  indicative_salary_india: string;
  challenges_and_limitations: string;
  alternative_entry_routes: string;
  reality_check: string[];
  roadmap: Record<string, string>;
  interest_tags: string[];
  environment: string[];
  futureme_scenes: FutureMeScene[];
  sources: string[];
  last_verified: string;
  is_saved?: boolean;
}

export interface StreamAdvisorItem {
  id: string;
  name: string;
  core_subjects: string[];
  opens_directly: string[];
  interdisciplinary_highlights: string[];
  trade_offs: string[];
  ideal_if: string;
  primary_careers: { id: string; title: string; category: string }[];
  alternative_careers: { id: string; title: string; category: string }[];
}
