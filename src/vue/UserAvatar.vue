<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{ name?: string; color?: string | null; src?: string | null; size?: number }>(),
  { name: '', color: null, src: null, size: 36 },
);

const initial = computed(() => (props.name || '我').trim().slice(0, 1));
const boxStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
  fontSize: `${Math.max(11, Math.round(props.size * 0.42))}px`,
  background: props.src ? '#f1f1f4' : props.color || '#4d9de0',
}));
</script>

<template>
  <span class="px-avatar" :style="boxStyle" aria-hidden="true">
    <img v-if="src" :src="src" :alt="name" />
    <template v-else>{{ initial }}</template>
  </span>
</template>

<style scoped>
.px-avatar {
  display: inline-grid;
  place-items: center;
  border-radius: 50%;
  color: #fff;
  font-weight: 700;
  font-size: 15px;
  flex: none;
  overflow: hidden;
  line-height: 1;
  user-select: none;
}

.px-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
