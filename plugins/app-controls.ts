import { appSelect } from '~/utils/appSelect';
import { vLearningDialog } from '~/utils/learningDialog';

export default defineNuxtPlugin(({ vueApp }) => {
  vueApp.directive('app-select', appSelect);
  vueApp.directive('app-modal', vLearningDialog);
});
