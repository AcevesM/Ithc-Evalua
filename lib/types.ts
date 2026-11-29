export type CriterionKey = 'clarity' | 'workload' | 'vibe' | 'punctuality';

export type Major = { id: number; code: string; name: string; sort_order: number };
export type Subject = { id: number; code: string; name: string; area: string };
export type MajorSubject = { major_id: number; subject_id: number; semester: number | null };
export type Professor = { id: number; full_name: string; department: string | null; photo_path: string | null };
export type ProfessorSubject = { professor_id: number; subject_id: number };

export type Stats = {
  review_count: number;
  overall: number | null;
  clarity: number | null;
  workload: number | null;
  vibe: number | null;
  punctuality: number | null;
  recommend_pct: number | null;
  top_tags: string[];
  last_review_at: string | null;
};

export type ProfessorStats = Stats & { professor_id: number };
export type ProfessorSubjectStats = Stats & { professor_id: number; subject_id: number };

export type ReviewFeedItem = {
  id: number;
  professor_id: number;
  subject_id: number;
  subject_name: string;
  subject_code: string;
  clarity: number;
  workload: number;
  vibe: number;
  punctuality: number;
  would_recommend: boolean;
  tags: string[];
  semester_taken: string;
  comment: string;
  hidden: boolean;
  created_at: string;
  updated_at: string;
  author_handle: string;
  author_institutional: boolean;
  is_mine: boolean;
  helpful_count: number;
  voted_by_me: boolean;
};

export type Proposal = {
  id: number;
  kind: 'professor' | 'subject' | 'both';
  major_id: number | null;
  subject_id: number | null;
  subject_name: string | null;
  professor_name: string | null;
  notes: string | null;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
};

export type Profile = { id: string; handle: string; is_institutional: boolean; created_at: string };

export type ComposeSeed = { majorId?: number | null; subjectId?: number | null; professorId?: number | null; nonce: number };

export type Catalog = {
  majors: Major[];
  subjects: Subject[];
  professors: Professor[];
  majorsById: Map<number, Major>;
  subjectsById: Map<number, Subject>;
  professorsById: Map<number, Professor>;
  subjectsByMajor: Map<number, { subject: Subject; semester: number | null }[]>;
  majorsBySubject: Map<number, number[]>;
  subjectsByProf: Map<number, number[]>;
  profsBySubject: Map<number, number[]>;
  stats: Map<number, ProfessorStats>;
  subjectStats: Map<string, ProfessorSubjectStats>;
  totals: { reviews: number; recommendPct: number | null };
};
