export interface Account {
  user_id: number
  nama: string
  name?: string
  avatar_initial?: string
  class_level?: string
  profile?: Partial<Student> | null
  target?: (Partial<Target> & {program?: string; campus?: string}) | null
  email: string
  no_hp: string | null
  gender: 'L' | 'P' | null
  role: 1 | 2 | 3
  foto_profile: string | null
  is_activate: boolean
  created_at: string
  updated_at: string
}

export interface Campus {
  id: number
  nama: string
  singkatan: string
  jenis: string
  kota: string
  provinsi_kode: string
  aktif: boolean
  direktori?: {logo?: string; [key: string]: unknown}
  prodi_count?: number
}
export interface Program {
  kode_snbt: string
  nama: string
  kampus_id: number
  daya_tampung_2024: number | null
  peminat_2023: number | null
  sumber_tahun: number
  aktif: boolean
}
export type Province = { kode: string; nama: string }
export type City = Province & { label: string; jenis: string; provinsi_kode: string }
export interface Category {
  id: number
  name: string
  nama?: string
  subtest: string
  question_count: number
  archived_at?: string | null
}
export interface Question {
  id: number
  category: string
  category_id: number
  subtest: string
  question: string
  difficulty: 'easy' | 'medium' | 'hard'
  difficulty_level: number
  status: 'draft' | 'active' | 'rejected' | 'review'
  created_by: Pick<Account, 'nama' | 'role' | 'user_id' | 'foto_profile'> | null
  created_at: string
  rejection_reason: string | null
  options: { key: string; text: string }[]
  correct_answer: string
  explanation: string
  question_image_url: string | null
  explanation_image_url: string | null
}
export interface Student {
  sekolah: string | null
  kelas: string | null
  tahun_lulus: number | null
  provinsi_kode: string | null
  provinsi_nama: string | null
  kota_kab_kode: string | null
  kota_kab_nama: string | null
}
export interface Tutor {
  bio: string | null
  specialization: string | null
  experience_years: number | null
  institution: string | null
  expertise_subtests: string[]
}
export interface Target {
  target_score: number | null
  pilihan: {logo?: string | null; level?: string | null; priority: number; campus_id: number | null; prodi_code: string | null; campus: string | null; program: string | null}[]
}
export interface Profile {
  user: Account
  role: Account['role']
  profile?: Student | null
  target?: Target | null
  tutor_profile?: Tutor | null
  summary: Partial<Record<'questions_attempted' | 'practice_accuracy' | 'best_tryout_score' | 'study_streak' | 'roadmap_stage' | 'total_questions' | 'active_questions' | 'review_questions' | 'rejected_questions' | 'questions_created' | 'content_reviewed' | 'reports_exported' | 'practiced_categories', number | null>>
  performance?: {question_attempts: number; average_accuracy: number | null; top_subtest: {code: string; total: number} | null}
  recent_content?: {type: string; id: number; title: string; status: Question['status']; created_at: string}[]
}
export interface Notice {
  notification_id: number
  is_read: boolean
  type: string
  title: string
  message: string
  created_at: string
  action_url: string | null
}
export interface Recap {
  recap_id: number
  platform: string
  tryout_name: string | null
  total_score: number
  recap_at: string
}
export interface Dashboard {
  tryout: {total_recap: number; latest_score: number | null; best_score: number | null; average_score: number | null; score_delta: number | null}
  target: {campus_logo?: string | null; campus: string | null; program: string | null; target_score: number | null} | null
  stats: {streak_days: number}
}
