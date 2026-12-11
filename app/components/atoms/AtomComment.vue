<template>
  <div class="w-[300px] flex flex-col gap-[12px] ">
    <!-- Header  -->
    <div class="w-full flex justify-between items-center">
      <b>{{ isEdited ? 'Edition' : 'Commentaire' }} </b>
      <div class="p-1">
        <i class="pi pi-times rounded-2xl hover:bg-secondary-color cursor-pointer" text @click="overlay.hide()"/>
      </div>
    </div>
    <!-- Text aera -->
    <div v-if="!comments?.length" class="flex w-full gap-2 justify-between">
      <InputText v-model="commentText" placeholder="Ajouter un commentaire" class="w-[90%]"/>
      <Button class="hover:!bg-primary" icon="pi pi-arrow-right" @click="createComment"/>
    </div>
    <div v-else>
      <div v-for="comment in comments" :key="comment" class="flex flex-col gap-[12px]">
        <InputText v-if="isAnnotationEditable" v-model=comment.text variant="filled" @focus=" startEdit"/>
        <span v-else class="border p-sm rounded-md"> {{ comment.text }}</span>
        <div v-if="!isEdited" class="flex flex-col">
          <div class="flex justify-between ">
            <p> {{ comment.createdAt }}</p>
            <p class="truncate max-w-[150px]"> {{ comment.createdBy }}</p>
          </div>
          <Button
            v-if="comment.createdBy === userEmail" style="height: 22px; padding:2px 0 0 0;;color:#0C7DA2;"
            class="self-end"
            severity="error-state" text rounded
            @click="deleteComment(comment)">
            <img
              style="height:18px;width:18px;filter: brightness(0) saturate(100%) invert(48%) sepia(72%) saturate(4640%) hue-rotate(337deg) brightness(98%) contrast(91%);"
              src="/icons/icons-svg/icons-svg/trash-icon.svg"
              alt="Trash Icon">
          </Button>
        </div>
        <div v-else class="flex gap-2 justify-end">
          <Button icon="pi pi-times" severity="secondary" @click="cancelEdit"/>
          <Button class="hover:!bg-primary" icon="pi pi-check" @click="editComment"/>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">

const { overlay} = defineProps({
  overlay: {type: Object},
})

const commentsModel = defineModel<any[]>('comments', { default: () => [] })

// sync the local comment variable with the original from the parent.
// enable immediate visual update on prop mutation
const comments = ref<any[]>([...(commentsModel.value ?? [])])
watch(commentsModel, (value) => { comments.value = [...(value ?? [])] })

function setComments(value: any[]) {
  comments.value = value
  commentsModel.value = value
}

const {userEmail} = useAuth()

const commentText = ref('')
let lastText = ''
const isEdited = ref(false)
const isAnnotationEditable = inject('isAnnotationEditable')

function startEdit() {
  if (isAnnotationEditable) {
    isEdited.value = true
    lastText = comments.value[0].text
  }
}
function editComment() {
  const date: Date = new Date(Date.now())
  const formattedDate = date.toLocaleString('FR', {day: 'numeric', month: 'short', year: 'numeric'});
  isEdited.value = false
  comments.value[0].createdAt = formattedDate
}

function cancelEdit() {
  comments.value[0].text = lastText
  isEdited.value = false
}


function createComment() {
  const date: Date = new Date(Date.now())
  const formattedDate = date.toLocaleString('FR', {day: 'numeric', month: 'short', year: 'numeric'});
  const a = {}
  a.text = commentText.value
  a.createdAt = formattedDate
  a.type = 'COMMENT'
  a.createdBy = userEmail
  setComments([...comments.value, a])
}

function deleteComment(commentToDelete) {
  setComments(comments.value.filter(comment =>
    !(comment.createdAt === commentToDelete.createdAt && comment.createdBy === commentToDelete.createdBy)
  ))
  commentText.value = ""
}

</script>
