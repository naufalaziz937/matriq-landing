<script setup>
import temml from 'temml'
const props=defineProps({source:String})
const target=ref()
function render(){
 if(!target.value)return
 target.value.replaceChildren()
 try{
 if(props.source.length>2400)throw Error()
 temml.render(props.source,target.value,{trust:false,maxExpand:200,throwOnError:true})
 }catch{target.value.textContent=props.source}
}
onMounted(render)
watch(()=>props.source,render)
</script>
<template><span ref="target" class="math">{{source}}</span></template>
<style scoped>.math{display:inline-block;max-width:100%;overflow:auto;vertical-align:middle;padding:.15rem}</style>
