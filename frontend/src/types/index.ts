export interface User {
  id: number;
  email: string;
  full_name: string;
  company_name: string;
  avg_hire_cost: number;
  mentor_hour_cost: number;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Question {
  id: number;
  topic: string;
  text: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface QuestionPublic {
  id: number;
  topic: string;
  text: string;
  options: string[];
}

export interface Checkpoint {
  id: number;
  title: string;
  day_number: number;
  passing_score: number;
  time_limit_minutes: number;
  questions: Question[];
}

export interface Program {
  id: number;
  title: string;
  department: string;
  description: string;
  created_at: string;
  checkpoints: Checkpoint[];
}

export type RiskStatus = "green" | "yellow" | "red";

export interface EmployeeStatus {
  id: number;
  full_name: string;
  position: string;
  email: string | null;
  hire_date: string;
  days_worked: number;
  program_id: number;
  program_title: string;
  access_token: string;
  risk_status: RiskStatus;
  risk_reason: string;
  avg_score: number | null;
  completed_checkpoints: number;
  total_checkpoints: number;
  weak_topics: string[];
}

export interface PortalCheckpoint {
  id: number;
  title: string;
  day_number: number;
  passing_score: number;
  time_limit_minutes: number;
  questions_count: number;
  status: "passed" | "failed" | "available" | "locked";
  last_score: number | null;
  questions: QuestionPublic[];
}

export interface PortalOverview {
  employee_name: string;
  position: string;
  program_title: string;
  days_worked: number;
  checkpoints: PortalCheckpoint[];
}

export interface QuestionFeedback {
  question_id: number;
  text: string;
  selected_index: number | null;
  correct_index: number;
  is_correct: boolean;
  explanation: string;
}

export interface QuizSubmitResult {
  score_percent: number;
  passed: boolean;
  passing_score: number;
  topic_breakdown: Record<string, number>;
  feedback: QuestionFeedback[];
}

export interface DashboardData {
  total_employees: number;
  total_programs: number;
  avg_onboarding_score: number;
  completion_rate: number;
  risk_distribution: {
    green: number;
    yellow: number;
    red: number;
  };
  topic_gaps: Array<{
    topic: string;
    avg_score: number;
  }>;
  recent_activity: Array<{
    employee_name: string;
    checkpoint_title: string;
    score_percent: number;
    passed: boolean;
    completed_at: string;
  }>;
  roi_metrics: {
    saved_mentor_hours: number;
    mentor_savings_rub: number;
    estimated_prevented_churn: number;
    turnover_savings_rub: number;
    total_savings_rub: number;
  };
}