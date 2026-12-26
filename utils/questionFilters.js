/** @type {Record<string, string>} */
export const questionForms = {
  multiple_choice: 'Pilihan Ganda Sederhana', multi: 'Pilihan Ganda Majemuk',
  matrix: 'Klasifikasi Pernyataan', short: 'Isian Singkat',
}

export function emptyQuestionFilters() {
  return { search: '', subtest: '', lip_group: '', category: '', difficulty: '', question_type: '', status: '' }
}

// Keep list queries and bulk actions on exactly the same scope.
export function questionQuery(filters) {
  return Object.fromEntries(Object.entries(filters)
    .filter(([key, value]) => String(value).trim() && (key !== 'lip_group' || filters.subtest === 'LIP'))
    .map(([key, value]) => [key, String(value)]))
}
