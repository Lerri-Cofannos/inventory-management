import { ref, computed } from 'vue'
import { useI18n } from './useI18n'
import { getInitials as initialsOf, localizeUser, hasTask, toggleTaskStatus, removeTask } from '../pure/auth'

// Base user data (language-independent)
const baseUserData = {
  id: 1,
  email: 'john.doe@catalystcomponents.com',
  phone: '+1 (111) 111-1111',
  avatar: null,
  joinDate: '2022-03-15'
}

// Built-in task state (language-independent, persists across locale switches)
const builtInTasks = ref([
  {
    id: 1,
    priority: 'high',
    dueDate: '2025-10-08',
    status: 'pending'
  },
  {
    id: 2,
    priority: 'medium',
    dueDate: '2025-10-06',
    status: 'pending'
  },
  {
    id: 3,
    priority: 'medium',
    dueDate: '2025-10-10',
    status: 'pending'
  },
  {
    id: 4,
    priority: 'low',
    dueDate: '2025-10-15',
    status: 'pending'
  }
])

const builtInTaskTitles = {
  1: { en: 'Review Q4 inventory levels', ja: '第4四半期の在庫レベルを確認' },
  2: { en: 'Approve Tokyo warehouse orders', ja: '東京倉庫の注文を承認' },
  3: { en: 'Update reorder points for Circuit Boards', ja: '回路基板の再注文点を更新' },
  4: { en: 'Review monthly spending report', ja: '月次支出レポートを確認' }
}

// Mock current user data with language-aware fields
const createCurrentUser = () => {
  const { currentLocale } = useI18n()

  return computed(() => localizeUser(baseUserData, builtInTasks.value, builtInTaskTitles, currentLocale.value))
}

const currentUser = createCurrentUser()

const isAuthenticated = ref(true)
const logoutNoticeVisible = ref(false)
let logoutNoticeTimer = null

const logout = () => {
  // In a real app, this would clear tokens, etc.
  logoutNoticeVisible.value = true
  clearTimeout(logoutNoticeTimer)
  logoutNoticeTimer = setTimeout(() => {
    logoutNoticeVisible.value = false
  }, 4000)
}

const getInitials = (name) => {
  return initialsOf(name)
}

const isBuiltInTask = (taskId) => {
  return hasTask(builtInTasks.value, taskId)
}

const toggleBuiltInTask = (taskId) => {
  const task = builtInTasks.value.find(item => item.id === taskId)
  if (task) {
    task.status = toggleTaskStatus(task.status)
  }
}

const deleteBuiltInTask = (taskId) => {
  builtInTasks.value = removeTask(builtInTasks.value, taskId)
}

export function useAuth() {
  return {
    currentUser,
    isAuthenticated,
    logoutNoticeVisible,
    logout,
    getInitials,
    isBuiltInTask,
    toggleBuiltInTask,
    deleteBuiltInTask
  }
}
