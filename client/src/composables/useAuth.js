import { ref, computed } from 'vue'
import { useI18n } from './useI18n'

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

  return computed(() => {
    const isJapanese = currentLocale.value === 'ja'
    const locale = isJapanese ? 'ja' : 'en'

    return {
      ...baseUserData,
      name: isJapanese ? '田中 太郎' : 'John Doe',
      jobTitle: isJapanese ? 'オペレーションマネージャー' : 'Operations Manager',
      department: isJapanese ? 'サプライチェーン運営部' : 'Supply Chain Operations',
      location: isJapanese ? 'サンフランシスコ' : 'San Francisco',
      tasks: builtInTasks.value.map(task => ({
        ...task,
        title: builtInTaskTitles[task.id][locale]
      }))
    }
  })
}

const currentUser = createCurrentUser()

export function useAuth() {
  const isAuthenticated = ref(true)

  const logout = () => {
    // In a real app, this would clear tokens, etc.
    console.log('Logout clicked - would redirect to login')
    alert('Logout functionality - in a real app, this would clear session and redirect to login')
  }

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
  }

  const isBuiltInTask = (taskId) => {
    return builtInTasks.value.some(task => task.id === taskId)
  }

  const toggleBuiltInTask = (taskId) => {
    const task = builtInTasks.value.find(t => t.id === taskId)
    if (task) {
      task.status = task.status === 'pending' ? 'completed' : 'pending'
    }
  }

  const deleteBuiltInTask = (taskId) => {
    builtInTasks.value = builtInTasks.value.filter(task => task.id !== taskId)
  }

  return {
    currentUser,
    isAuthenticated,
    logout,
    getInitials,
    isBuiltInTask,
    toggleBuiltInTask,
    deleteBuiltInTask
  }
}
