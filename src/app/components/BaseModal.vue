<script setup lang="ts">
defineProps<{
    show: boolean;
    title: string;
    confirmText?: string;
    cancelText?: string;
}>();

import { X } from 'lucide-vue-next';

const emit = defineEmits(['close', 'confirm']);
</script>

<template>
    <Transition name="modal">
        <div v-if="show" class="fixed inset-0 z-50 flex items-center justify-center">
            <!-- Backdrop -->
            <div class="absolute inset-0 bg-black/40 backdrop-blur-sm" @click="$emit('close')"></div>

            <!-- Modal Content -->
            <div
                class="relative bg-white dark:bg-neutral-900 rounded-xl w-full max-w-sm mx-4 overflow-hidden border border-neutral-200 dark:border-neutral-800 transform">
                <!-- Header -->
                <div
                    class="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 flex justify-between items-center">
                    <h3 class="text-[15px] font-medium text-black dark:text-white">{{ title }}</h3>
                    <button @click="$emit('close')"
                        class="text-[#888888] hover:text-[#333333] dark:text-neutral-500 dark:hover:text-neutral-300 p-1 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800">
                        <X class="h-4 w-4" />
                    </button>
                </div>

                <!-- Body -->
                <div class="p-6 text-[#333333] dark:text-neutral-300 text-sm leading-relaxed">
                    <slot></slot>
                </div>

                <!-- Footer -->
                <div
                    class="px-5 py-4 bg-neutral-50 dark:bg-neutral-800/50 border-t border-neutral-200 dark:border-neutral-800 flex justify-end gap-3">
                    <button @click="$emit('close')"
                        class="px-4 py-2 text-sm font-medium text-[#333333] dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-lg border border-neutral-200 dark:border-neutral-700">
                        {{ cancelText || '取消' }}
                    </button>
                    <button @click="$emit('confirm')"
                        class="px-4 py-2 text-sm font-medium text-white bg-blue-500 hover:bg-blue-600 active:bg-blue-700 rounded-lg flex items-center justify-center min-w-[80px]">
                        {{ confirmText || '确认' }}
                    </button>
                </div>
            </div>
        </div>
    </Transition>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
    transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
    opacity: 0;
}

.modal-enter-active .transform,
.modal-leave-active .transform {
    transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.modal-enter-from .transform,
.modal-leave-to .transform {
    opacity: 0;
    transform: scale(0.96) translateY(8px);
}
</style>
