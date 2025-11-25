<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';

interface Props {
  direction?: 'left' | 'right';
}

const props = withDefaults(defineProps<Props>(), {
  direction: 'left'
});

const emit = defineEmits<{
  resize: [delta: number]
}>();

const isDragging = ref(false);
const startX = ref(0);

const handleMouseDown = (e: MouseEvent) => {
  isDragging.value = true;
  startX.value = e.clientX;
  document.body.style.cursor = 'col-resize';
  document.body.style.userSelect = 'none';
  e.preventDefault();
};

const handleMouseMove = (e: MouseEvent) => {
  if (!isDragging.value) return;
  
  const delta = props.direction === 'left' 
    ? e.clientX - startX.value 
    : startX.value - e.clientX;
  
  startX.value = e.clientX;
  emit('resize', delta);
};

const handleMouseUp = () => {
  if (isDragging.value) {
    isDragging.value = false;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }
};

onMounted(() => {
  document.addEventListener('mousemove', handleMouseMove);
  document.addEventListener('mouseup', handleMouseUp);
});

onUnmounted(() => {
  document.removeEventListener('mousemove', handleMouseMove);
  document.removeEventListener('mouseup', handleMouseUp);
});
</script>

<template>
  <div 
    class="relative w-0.5 cursor-col-resize flex-shrink-0"
    :class="isDragging ? 'bg-blue-600' : 'bg-transparent hover:bg-blue-500'"
    @mousedown="handleMouseDown"
  >
    <div class="absolute top-0 left-1/2 -translate-x-1/2 w-3 h-full"></div>
  </div>
</template>

