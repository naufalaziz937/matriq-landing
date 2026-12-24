import {questionForms,emptyQuestionFilters} from '~/utils/questionFilters'
export function useQuestionScope(filters,pagination,reload,clear=()=>{}){
  const route=useRoute()
  let timer,restoring=false
  const schema={subject:listSubject(),group:listGroup,category:listId,difficulty:listChoice(['1','2','3','4']),type:listChoice(Object.keys(questionForms)),status:listChoice(['active','review','draft','rejected']),sort:listChoice(['newest','oldest','difficulty_asc','difficulty_desc'],'newest'),search:listText,page:listNumber(),limit:listChoice(['10','20','50'],'10')}
  const link=useListQuery(schema,()=>({...filters,subject:filters.subtest,group:filters.lip_group,type:filters.question_type,...pagination}),s=>{set(s);reload()})
  function set(s){
    clearTimeout(timer);clear();restoring=true
    Object.assign(filters,emptyQuestionFilters(),{subtest:s.subject,lip_group:s.group,category:s.category,difficulty:s.difficulty,question_type:s.type,status:s.status,search:s.search})
    Object.assign(pagination,{page:s.page,limit:Number(s.limit),sort:s.sort})
    restoring=false
  }
  function restore(){
    const legacy=route.query.subtest
    const s=link.init()
    if(!s.subject&&legacy)s.subject=listSubject()[1](String(legacy))
    set(s)
    if(legacy)link.write(true)
  }
  function apply(replace=false){
    clearTimeout(timer);clear()
    pagination.page=1
    link.write(replace===true)
    reload()
  }
  function move(n){clearTimeout(timer);pagination.page=n;link.write();reload()}
  function reset(){set(link.decode({}));apply()}
  watch(()=>filters.search,()=>{
    if(restoring)return
    clear();clearTimeout(timer);timer=setTimeout(()=>apply(true),350)
  },{flush:'sync'})
  onBeforeUnmount(()=>clearTimeout(timer))
  return {restore,apply,move,reset}
}
