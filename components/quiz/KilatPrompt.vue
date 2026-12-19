<script setup>
const props = defineProps({
  text: { type: String, required: true },
  review: Boolean,
});
const data = computed(() => {
  const lines = props.text.trim().split(/\r?\n/);
  if (lines.length < 4) return null;
  const title = lines.shift();
  const question = lines.pop();
  if (title.startsWith("Grafik batang · ")) {
    const bars = lines.map((line) => line.match(/^(.+) (\d+)$/));
    if (bars.some((m) => !m)) return null;
    const max = Math.max(1, ...bars.map((m) => Number(m[2])));
    return {
      title: title.slice("Grafik batang · ".length),
      question,
      bars,
      max,
    };
  }
  const headers = lines.shift().split(" / ");
  if (headers.length !== 3) return null;
  const rows = lines.map((line) => line.match(/^(.+) (\d+) (\d+)$/));
  if (rows.some((m) => !m)) return null;
  return { title, headers, rows, question };
});
</script>
<template>
  <div v-if="data" class="stimulus">
    <figure v-if="data.bars">
      <figcaption>{{ data.title }}</figcaption>
      <div v-for="([, label, value], i) in data.bars" :key="i" class="bar">
        <span>{{ label }}</span>
        <div>
          <i
            :style="{ transform: 'scaleX(' + Number(value) / data.max + ')' }"
          ></i>
        </div>
        <b>{{ value }}</b>
      </div>
    </figure>
    <table v-else>
      <caption>
        {{
          data.title
        }}
      </caption>
      <thead>
        <tr>
          <th v-for="(h, i) in data.headers" :key="i" scope="col">{{ h }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="([, name, a, b], i) in data.rows" :key="i">
          <th scope="row">{{ name }}</th>
          <td>{{ a }}</td>
          <td>{{ b }}</td>
        </tr>
      </tbody>
    </table>
    <component :is="review ? 'strong' : 'h2'">{{ data.question }}</component>
  </div>
  <component v-else :is="review ? 'strong' : 'h2'">{{ text }}</component>
</template>
<style scoped>
.stimulus {
  display: grid;
  gap: 14px;
  text-align: left;
  min-width: 0;
  font-size: 15px;
  font-variant-numeric: tabular-nums;
}
.stimulus h2 {
  font-size: clamp(18px, 3vw, 22px);
  line-height: 1.4;
}
table {
  table-layout: fixed;
  width: 100%;
  font-size: clamp(13px, 2vw, 15px);
  border-collapse: collapse;
}
caption,
figcaption {
  text-align: left;
  font-weight: 800;
  padding-bottom: 10px;
}
th,
td {
  padding: 8px 5px;
  text-align: right;
  border-bottom: 1px solid #91a8c9;
}
th:first-child {
  text-align: left;
}
thead {
  background: #153f95;
  color: white;
}
.bar {
  display: grid;
  grid-template-columns: 26% minmax(0, 1fr) auto;
  gap: 8px;
  align-items: center;
  margin-block: 8px;
}
.bar div {
  background: #e0e9ff;
  border-left: 2px solid #182f5d;
}
.bar i {
  display: block;
  transform-origin: left;
  height: 16px;
  background: #2254ba;
}
</style>
