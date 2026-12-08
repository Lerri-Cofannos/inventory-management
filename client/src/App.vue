<template>
  <div class="app" :class="{ 'is-collapsed': collapsed }">
    <aside class="sidebar" :class="{ collapsed }">
      <div class="sidebar-top">
        <div class="logo">
          <h1 :title="collapsed ? t('nav.companyName') : null">{{ t('nav.companyName') }}</h1>
          <span class="subtitle">{{ t('nav.subtitle') }}</span>
        </div>
      </div>
      <nav class="nav-tabs">
        <router-link to="/" :class="{ active: $route.path === '/' }" :title="collapsed ? t('nav.overview') : null">
          <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>
          <span class="nav-label">{{ t('nav.overview') }}</span>
        </router-link>
        <router-link to="/inventory" :class="{ active: $route.path === '/inventory' }" :title="collapsed ? t('nav.inventory') : null">
          <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg>
          <span class="nav-label">{{ t('nav.inventory') }}</span>
        </router-link>
        <router-link to="/categories" :class="{ active: $route.path === '/categories' }" :title="collapsed ? t('nav.categories') : null">
          <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12l9-9h8a1 1 0 0 1 1 1v8l-9 9-9-9z"/><circle cx="16" cy="8" r="1.5"/></svg>
          <span class="nav-label">{{ t('nav.categories') }}</span>
        </router-link>
        <router-link to="/orders" :class="{ active: $route.path === '/orders' }" :title="collapsed ? t('nav.orders') : null">
          <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h6"/></svg>
          <span class="nav-label">{{ t('nav.orders') }}</span>
        </router-link>
        <router-link to="/spending" :class="{ active: $route.path === '/spending' }" :title="collapsed ? t('nav.finance') : null">
          <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20"/><path d="M17 6.5C16 5.5 14.5 5 12.5 5 10 5 8 6.2 8 8s1.6 2.6 4 3.2c2.4.6 4 1.4 4 3.3s-1.5 3-4 3c-2 0-3.7-.6-5-1.7"/></svg>
          <span class="nav-label">{{ t('nav.finance') }}</span>
        </router-link>
        <router-link to="/demand" :class="{ active: $route.path === '/demand' }" :title="collapsed ? t('nav.demandForecast') : null">
          <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>
          <span class="nav-label">{{ t('nav.demandForecast') }}</span>
        </router-link>
        <router-link to="/restocking" :class="{ active: $route.path === '/restocking' }" :title="collapsed ? t('nav.restocking') : null">
          <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg>
          <span class="nav-label">{{ t('nav.restocking') }}</span>
        </router-link>
        <router-link to="/backlog" :class="{ active: $route.path === '/backlog' }" :title="collapsed ? t('nav.backlog') : null">
          <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>
          <span class="nav-label">{{ t('nav.backlog') }}</span>
        </router-link>
        <router-link to="/reports" :class="{ active: $route.path === '/reports' }" :title="collapsed ? t('nav.reports') : null">
          <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7l-4-4z"/><path d="M14 3v4h4M9 13h6M9 17h6"/></svg>
          <span class="nav-label">{{ t('nav.reports') }}</span>
        </router-link>
      </nav>
      <div class="sidebar-bottom">
        <LanguageSwitcher />
        <ProfileMenu
          :pending-task-count="pendingTaskCount"
          @show-profile-details="showProfileDetails = true"
          @show-tasks="showTasks = true"
        />
        <button
          v-if="!narrow"
          class="collapse-toggle"
          type="button"
          :title="collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')"
          :aria-label="collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')"
          @click="toggleCollapsed"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" :class="{ flipped: collapsed }">
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </button>
      </div>
    </aside>
    <div class="main-area">
      <div class="top-bar">
        <FilterBar />
      </div>
      <main class="main-content">
        <router-view />
      </main>
    </div>

    <ProfileDetailsModal
      :is-open="showProfileDetails"
      @close="showProfileDetails = false"
    />

    <TasksModal
      :is-open="showTasks"
      :tasks="tasks"
      :error-key="taskError"
      :saving="isSavingTask"
      @close="showTasks = false"
      @add-task="addTask"
      @delete-task="deleteTask"
      @toggle-task="toggleTask"
    />
  </div>
</template>

<script>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { api } from './api'
import { useAuth } from './composables/useAuth'
import { useI18n } from './composables/useI18n'
import FilterBar from './components/FilterBar.vue'
import ProfileMenu from './components/ProfileMenu.vue'
import ProfileDetailsModal from './components/ProfileDetailsModal.vue'
import TasksModal from './components/TasksModal.vue'
import LanguageSwitcher from './components/LanguageSwitcher.vue'

export default {
  name: 'App',
  components: {
    FilterBar,
    ProfileMenu,
    ProfileDetailsModal,
    TasksModal,
    LanguageSwitcher
  },
  setup() {
    const { currentUser, isBuiltInTask, toggleBuiltInTask, deleteBuiltInTask } = useAuth()
    const { t } = useI18n()
    const showProfileDetails = ref(false)
    const showTasks = ref(false)
    const apiTasks = ref([])
    const taskError = ref(null)
    const isSavingTask = ref(false)

    const STORAGE_KEY = 'sidebarCollapsed'
    const manualCollapsed = ref(localStorage.getItem(STORAGE_KEY) === 'true')
    const narrow = ref(window.innerWidth < 1024)
    const collapsed = computed(() => narrow.value || manualCollapsed.value)

    const toggleCollapsed = () => {
      manualCollapsed.value = !manualCollapsed.value
      localStorage.setItem(STORAGE_KEY, String(manualCollapsed.value))
    }

    const onResize = () => {
      narrow.value = window.innerWidth < 1024
    }

    // Merge mock tasks from currentUser with API tasks
    const tasks = computed(() => {
      return [...apiTasks.value, ...currentUser.value.tasks]
    })

    const pendingTaskCount = computed(() => {
      return tasks.value.filter(task => task.status === 'pending').length
    })

    const loadTasks = async () => {
      try {
        apiTasks.value = await api.getTasks()
      } catch (err) {
        console.error('Failed to load tasks:', err)
      }
    }

    const addTask = async (taskData) => {
      taskError.value = null
      isSavingTask.value = true
      try {
        const newTask = await api.createTask(taskData)
        // Add new task to the beginning of the array
        apiTasks.value.unshift(newTask)
      } catch (err) {
        taskError.value = 'tasks.errors.addFailed'
        console.error('Failed to add task:', err)
      } finally {
        isSavingTask.value = false
      }
    }

    const deleteTask = async (taskId) => {
      taskError.value = null
      try {
        // Check if it's a mock task (from currentUser)
        if (isBuiltInTask(taskId)) {
          // Remove from mock tasks
          deleteBuiltInTask(taskId)
        } else {
          // Remove from API tasks
          await api.deleteTask(taskId)
          apiTasks.value = apiTasks.value.filter(task => task.id !== taskId)
        }
      } catch (err) {
        taskError.value = 'tasks.errors.deleteFailed'
        console.error('Failed to delete task:', err)
      }
    }

    const toggleTask = async (taskId) => {
      taskError.value = null
      try {
        // Check if it's a mock task (from currentUser)
        if (isBuiltInTask(taskId)) {
          // Toggle mock task status
          toggleBuiltInTask(taskId)
        } else {
          // Toggle API task
          const updatedTask = await api.toggleTask(taskId)
          const index = apiTasks.value.findIndex(task => task.id === taskId)
          if (index !== -1) {
            apiTasks.value[index] = updatedTask
          }
        }
      } catch (err) {
        taskError.value = 'tasks.errors.toggleFailed'
        console.error('Failed to toggle task:', err)
      }
    }

    onMounted(() => {
      loadTasks()
      window.addEventListener('resize', onResize)
    })

    onUnmounted(() => window.removeEventListener('resize', onResize))

    return {
      t,
      showProfileDetails,
      showTasks,
      tasks,
      pendingTaskCount,
      taskError,
      isSavingTask,
      addTask,
      deleteTask,
      toggleTask,
      collapsed,
      narrow,
      toggleCollapsed
    }
  }
}
</script>

<style>
:root {
  --bg: #f8fafc;
  --surface: #ffffff;
  --border: #e2e8f0;
  --text: #0f172a;
  --text-muted: #64748b;
  --sidebar-bg: #0f172a;
  --sidebar-text: #cbd5e1;
  --sidebar-active: #1e293b;
  --accent: #2563eb;
  --success: #16a34a;
  --info: #2563eb;
  --warning: #ca8a04;
  --danger: #dc2626;
  --radius: 8px;
  --shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;
  --sidebar-width: 240px;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  background: var(--bg);
  color: var(--text);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.app {
  --sidebar-width: 240px;
  min-height: 100vh;
}

.app.is-collapsed {
  --sidebar-width: 64px;
}

.sidebar {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  width: var(--sidebar-width);
  background: var(--sidebar-bg);
  color: var(--sidebar-text);
  display: flex;
  flex-direction: column;
  padding: var(--space-4) var(--space-3);
  gap: var(--space-4);
  z-index: 200;
  transition: width 0.2s ease;
}

.sidebar-top {
  min-height: 48px;
  padding: 0 var(--space-2);
  display: flex;
  align-items: center;
  overflow: hidden;
}

.logo {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.logo h1 {
  font-size: 18px;
  font-weight: 600;
  color: #ffffff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.subtitle {
  font-size: 12px;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.nav-tabs {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  flex: 1;
  overflow-y: auto;
}

.nav-tabs a {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: 40px;
  padding: 0 var(--space-3);
  color: var(--sidebar-text);
  text-decoration: none;
  font-weight: 500;
  font-size: 14px;
  border-radius: var(--radius);
  transition: background 0.15s ease, color 0.15s ease;
  white-space: nowrap;
}

.nav-tabs a:hover {
  background: var(--sidebar-active);
  color: #ffffff;
}

.nav-tabs a.active {
  background: var(--sidebar-active);
  color: #ffffff;
  box-shadow: inset 3px 0 0 var(--accent);
}

.nav-icon {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

.nav-label {
  overflow: hidden;
  text-overflow: ellipsis;
}

.sidebar-bottom {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.sidebar .language-button,
.sidebar .profile-button {
  width: 100%;
  background: transparent;
  border-color: var(--sidebar-active);
  color: var(--sidebar-text);
}

.sidebar .language-button:hover,
.sidebar .profile-button:hover {
  background: var(--sidebar-active);
  border-color: var(--sidebar-active);
}

.sidebar .language-label,
.sidebar .profile-name {
  color: var(--sidebar-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sidebar .globe-icon,
.sidebar .chevron {
  color: var(--sidebar-text);
}

.sidebar .chevron {
  margin-left: auto;
}

.sidebar.collapsed .nav-label,
.sidebar.collapsed .subtitle,
.sidebar.collapsed .language-label,
.sidebar.collapsed .profile-name,
.sidebar.collapsed .chevron {
  display: none;
}

.sidebar.collapsed .logo h1 {
  font-size: 14px;
  text-align: center;
}

.sidebar.collapsed .nav-tabs a {
  justify-content: center;
  padding: 0;
}

.sidebar.collapsed .language-button,
.sidebar.collapsed .profile-button {
  justify-content: center;
  padding: var(--space-2) 0;
}

.collapse-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  width: 100%;
  background: transparent;
  border: 1px solid var(--sidebar-active);
  border-radius: var(--radius);
  color: var(--sidebar-text);
  cursor: pointer;
  transition: background 0.15s ease;
}

.collapse-toggle:hover {
  background: var(--sidebar-active);
}

.collapse-toggle svg {
  width: 18px;
  height: 18px;
  transition: transform 0.2s ease;
}

.collapse-toggle svg.flipped {
  transform: rotate(180deg);
}

.main-area {
  margin-left: var(--sidebar-width);
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  transition: margin-left 0.2s ease;
}

.top-bar {
  position: sticky;
  top: 0;
  z-index: 90;
  min-height: 64px;
  display: flex;
  align-items: center;
  padding: var(--space-2) var(--space-8);
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}

.main-content {
  flex: 1;
  width: 100%;
  max-width: 1440px;
  margin: 0 auto;
  padding: var(--space-8);
}

.page-header {
  margin-bottom: var(--space-6);
}

.page-header h2 {
  font-size: 24px;
  font-weight: 600;
  color: var(--text);
  margin-bottom: var(--space-1);
}

.page-header p {
  color: var(--text-muted);
  font-size: 14px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: var(--space-6);
  margin-bottom: var(--space-6);
}

.stat-card {
  background: var(--surface);
  padding: var(--space-6);
  border-radius: var(--radius);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
  display: grid;
  grid-row: span 2;
  grid-template-rows: subgrid;
  row-gap: var(--space-2);
  align-content: start;
  min-width: 0;
}

.stats-grid > *,
.stat-card > * {
  min-width: 0;
}

.stat-label {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 20px;
  line-height: 20px;
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.stat-label > * {
  line-height: 1;
  flex-shrink: 0;
}

.stat-value {
  font-size: clamp(18px, 2vw, 28px);
  line-height: 1.2;
  font-weight: 600;
  color: var(--text);
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.nowrap {
  white-space: nowrap;
}

.stat-card.warning .stat-value {
  color: var(--warning);
}

.stat-card.success .stat-value {
  color: var(--success);
}

.stat-card.danger .stat-value {
  color: var(--danger);
}

.stat-card.info .stat-value {
  color: var(--info);
}

.card {
  background: var(--surface);
  border-radius: var(--radius);
  padding: var(--space-6);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
  margin-bottom: var(--space-6);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-4);
  padding-bottom: var(--space-3);
  border-bottom: 1px solid var(--border);
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text);
}

.table-container {
  overflow-x: auto;
}

.table-container.is-loading {
  opacity: 0.5;
  pointer-events: none;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th {
  text-align: left;
  height: 44px;
  padding: 0 var(--space-3);
  font-weight: 600;
  color: var(--text-muted);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  border-bottom: 1px solid var(--border);
}

td {
  height: 44px;
  padding: 0 var(--space-3);
  border-bottom: 1px solid var(--border);
  color: var(--text);
  font-size: 14px;
}

tbody tr:last-child td {
  border-bottom: none;
}

tbody tr:hover {
  background: var(--bg);
}

.badge {
  display: inline-block;
  white-space: nowrap;
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius);
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.025em;
}

.badge.success,
.badge.increasing {
  background: color-mix(in srgb, var(--success) 14%, var(--surface));
  color: var(--success);
}

.badge.warning,
.badge.medium {
  background: color-mix(in srgb, var(--warning) 14%, var(--surface));
  color: var(--warning);
}

.badge.danger,
.badge.decreasing,
.badge.high {
  background: color-mix(in srgb, var(--danger) 12%, var(--surface));
  color: var(--danger);
}

.badge.info,
.badge.low {
  background: color-mix(in srgb, var(--info) 12%, var(--surface));
  color: var(--info);
}

.badge.stable {
  background: var(--bg);
  color: var(--text-muted);
}

.loading {
  text-align: center;
  padding: var(--space-8);
  color: var(--text-muted);
  font-size: 14px;
}

.error {
  background: color-mix(in srgb, var(--danger) 8%, var(--surface));
  border: 1px solid color-mix(in srgb, var(--danger) 30%, var(--surface));
  color: var(--danger);
  padding: var(--space-4);
  border-radius: var(--radius);
  margin: var(--space-4) 0;
  font-size: 14px;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.has-tip {
  text-decoration: underline dotted;
  text-underline-offset: 3px;
  cursor: help;
}

.title-with-info {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.row-detail > td {
  background: var(--bg);
  padding: var(--space-4) var(--space-6);
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: var(--space-3) var(--space-6);
}

.detail-grid dt {
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: var(--space-1);
}

.detail-grid dd {
  margin: 0;
  font-size: 14px;
  color: var(--text);
}
</style>
