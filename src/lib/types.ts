export type CompetitionStatus = "draft" | "live" | "closed";

export type Competition = {
  id: string;
  name: string;
  venue: string;
  starts_at: string | Date | null;
  status: CompetitionStatus;
  is_sample: boolean;
  created_at: string | Date;
};

export type Problem = {
  id: string;
  competition_id: string;
  track: string;
  level: string;
  number: number;
  title: string;
  points: number;
  statement: string;
};

export type Participant = {
  id: string;
  competition_id: string;
  name: string;
  last_name: string;
  first_name: string;
  email: string;
  phone: string;
  school: string;
  registered_at: string | Date | null;
  rules_accepted: boolean;
  track: string;
  token: string;
  short_code: string;
  created_at: string | Date;
};

export type Validation = {
  id: string;
  competition_id: string;
  participant_id: string;
  problem_id: string;
  proctor_name: string;
  validated_at: string | Date;
};

export type EmailRecord = {
  id: string;
  competition_id: string | null;
  participant_id: string | null;
  kind: string;
  to_email: string;
  subject: string;
  body_html: string;
  status: string;
  error: string | null;
  created_at: string;
};

export type Activity = {
  id: string;
  competition_id: string;
  message: string;
  created_at: string;
};

export type LeaderboardRow = {
  participant_id: string;
  name: string;
  school: string;
  track: string;
  score: number;
  solved: number;
  last_validated_at: string | null;
  problems: number[];
};

export type Snapshot = {
  competition: Competition;
  problems: Problem[];
  participants: Participant[];
  validations: Array<
    Validation & {
      participant_name: string;
      problem_number: number;
      problem_title: string;
      problem_track: string;
      points: number;
    }
  >;
  leaderboard: LeaderboardRow[];
  activity: Activity[];
  stats: {
    participants: number;
    problems: number;
    validations: number;
    max_score: number;
    unassigned: number;
    facile: number;
    avance: number;
    max_facile: number;
    max_avance: number;
  };
};
