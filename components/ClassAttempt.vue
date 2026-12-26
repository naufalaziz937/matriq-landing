<script setup>
import Answer from '~/components/practice/Answer.vue'
import RichText from '~/components/practice/RichText.vue'
import KilatCard from '~/components/quiz/KilatCard.vue'
const props = defineProps({ room: Number, task: Object, data: Object })
defineEmits(['close'])
const { api, error, busy, notice } = useCommunity('/classroom')
const attempt = ref(props.data),
  answers = ref({ ...props.data.answers }),
  index = ref(0),
  card = computed(() => attempt.value.deck[index.value])
const offset = +new Date(props.data.server) - Date.now()
const remaining = ref(1),
  done = computed(() => !!attempt.value.finished)
let ticker,
  autosave,
  expired = false
let writes = Promise.resolve()
async function persist(submit = false) {
  clearTimeout(autosave)
  const payload = {
    class: props.room,
    task: props.task.id,
    attempt: attempt.value.id,
    answers: { ...answers.value },
  }
  writes = writes.then(() => api(submit ? 'submit' : 'save', payload))
  const a = await writes
  if (a?.finished) {
    attempt.value = a
    answers.value = a.answers
    notice.value = 'Tugas dikumpulkan.'
  } else if (a?.saved) notice.value = 'Jawaban tersimpan.'
}
function answer(s) {
  answers.value[index.value] = s
  notice.value = ''
  clearTimeout(autosave)
  autosave = setTimeout(() => persist(), 450)
}
function tick() {
  if (done.value) return
  remaining.value = Math.max(0, Math.ceil((+new Date(attempt.value.expires) - Date.now() - offset) / 1000))
  if (!remaining.value && !expired) {
    expired = true
    persist(true)
  }
}
onMounted(() => {
  tick()
  ticker = setInterval(tick, 500)
})
onBeforeUnmount(() => {
  clearInterval(ticker)
  clearTimeout(autosave)
})
</script>
<template>
  <section class="sheet stack" :data-focus-session="done ? null : ''">
    <div class="line between">
      <h2>{{ task.title }}</h2>
      <strong v-if="done">Nilai {{ attempt.score }}% · Target {{ task.target }}%</strong
      ><strong v-else>{{ Math.floor(remaining / 60) }} menit {{ remaining % 60 }} detik</strong>
    </div>
    <CommunityState ready :busy="busy" :error="error" :notice="notice" />
    <div class="line">
      <button v-for="(q, i) in attempt.deck" :aria-pressed="index === i" @click="index = i">
        {{ i + 1 }}{{ answers[i] ? ' ✓' : '' }}
      </button>
    </div>
    <small>{{ card.subject }} · {{ card.category }}</small>
    <template v-if="card.type === 'practice' || done">
      <RichText :text="card.q" /><img
        v-if="card.media"
        :src="card.media"
        alt="Gambar soal"
        class="max-h-72"
      />
      <Answer
        v-if="card.type === 'practice'"
        :key="index"
        :kind="card.question_type"
        :options="card.options"
        :model-value="answers[index] || ''"
        :locked="done || !remaining"
        @update:model-value="answer"
      />
      <p v-else>{{ card.options.join(' · ') }}</p>
    </template>
    <KilatCard v-else :key="index" :card="card" :locked="!remaining" @answer="answer" />
    <p>Jawabanmu · {{ answers[index] || 'Belum dijawab' }}</p>
    <template v-if="done"
      ><strong v-if="card.key">Kunci · {{ card.key }}</strong
      ><RichText v-if="card.why" :text="card.why" /><img
        v-if="card.solution"
        :src="card.solution"
        alt="Pembahasan"
        class="max-h-72"
    /></template>
    <div class="line between">
      <button v-if="done" @click="$emit('close')">Kembali ke tugas</button>
      <template v-else
        ><button :disabled="busy" @click="persist()">Simpan jawaban</button>
        <button class="primary" :disabled="busy" @click="persist(true)">Kumpulkan tugas</button></template
      >
    </div>
  </section>
</template>
