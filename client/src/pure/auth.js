export const getInitials = (name) => name
  .split(' ')
  .map(n => n[0])
  .join('')
  .toUpperCase()

export const localizeUser = (baseUser, tasks, taskTitles, locale) => {
  const isJapanese = locale === 'ja'
  const lang = isJapanese ? 'ja' : 'en'
  return {
    ...baseUser,
    name: isJapanese ? '田中 太郎' : 'John Doe',
    jobTitle: isJapanese ? 'オペレーションマネージャー' : 'Operations Manager',
    department: isJapanese ? 'サプライチェーン運営部' : 'Supply Chain Operations',
    location: isJapanese ? 'サンフランシスコ' : 'San Francisco',
    tasks: tasks.map(task => ({
      ...task,
      title: taskTitles[task.id][lang]
    }))
  }
}

export const hasTask = (tasks, taskId) => tasks.some(task => task.id === taskId)

export const toggleTaskStatus = (status) => (status === 'pending' ? 'completed' : 'pending')

export const removeTask = (tasks, taskId) => tasks.filter(task => task.id !== taskId)
