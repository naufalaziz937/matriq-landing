const featureKeys = {
  practice:'practice_enabled', roadmap:'roadmap_enabled', 'study-plan':'study_plan_enabled',
  'tryout-recap':'tryout_recap_enabled', achievements:'achievements_enabled',
};
export const featureVisible = (settings, path, role) => Number(role) !== 2 ||
  settings[featureKeys[path.split('/')[1]]] !== false;
