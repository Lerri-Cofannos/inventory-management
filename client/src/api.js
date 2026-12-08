import axios from 'axios'
import { buildQueryString, paginationParams } from './pure/query'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001/api'

export const api = {
  async getInventory(filters = {}, pagination = null) {
    const query = buildQueryString(filters, ['warehouse', 'category'], pagination)
    const response = await axios.get(`${API_BASE_URL}/inventory?${query}`)
    return response.data
  },

  async getInventoryItem(id) {
    const response = await axios.get(`${API_BASE_URL}/inventory/${id}`)
    return response.data
  },

  async getCategories(pagination = null) {
    const response = await axios.get(`${API_BASE_URL}/categories`, { params: paginationParams(pagination) })
    return response.data
  },

  async getCategoryInsights(filters = {}, pagination = null) {
    const query = buildQueryString(filters, ['warehouse'], pagination)
    const response = await axios.get(`${API_BASE_URL}/categories/insights?${query}`)
    return response.data
  },

  async getCategory(id) {
    const response = await axios.get(`${API_BASE_URL}/categories/${encodeURIComponent(id)}`)
    return response.data
  },

  async getOrders(filters = {}, pagination = null) {
    const query = buildQueryString(filters, ['warehouse', 'category', 'status', 'month'], pagination)
    const response = await axios.get(`${API_BASE_URL}/orders?${query}`)
    return response.data
  },

  async getOrder(id) {
    const response = await axios.get(`${API_BASE_URL}/orders/${id}`)
    return response.data
  },

  async getDemandForecasts(pagination = null) {
    const response = await axios.get(`${API_BASE_URL}/demand`, { params: paginationParams(pagination) })
    return response.data
  },

  async getBacklog(pagination = null) {
    const response = await axios.get(`${API_BASE_URL}/backlog`, { params: paginationParams(pagination) })
    return response.data
  },

  async getDashboardSummary(filters = {}) {
    const query = buildQueryString(filters, ['warehouse', 'category', 'status', 'month'])
    const response = await axios.get(`${API_BASE_URL}/dashboard/summary?${query}`)
    return response.data
  },

  async getSpendingSummary() {
    const response = await axios.get(`${API_BASE_URL}/spending/summary`)
    return response.data
  },

  async getMonthlySpending() {
    const response = await axios.get(`${API_BASE_URL}/spending/monthly`)
    return response.data
  },

  async getCategorySpending() {
    const response = await axios.get(`${API_BASE_URL}/spending/categories`)
    return response.data
  },

  async getTransactions(filters = {}, pagination = null) {
    const query = buildQueryString(filters, ['month'], pagination)
    const response = await axios.get(`${API_BASE_URL}/spending/transactions?${query}`)
    return response.data
  },

  async getQuarterlyReports(filters = {}, pagination = null) {
    const query = buildQueryString(filters, ['warehouse', 'category', 'status', 'month'], pagination)
    const response = await axios.get(`${API_BASE_URL}/reports/quarterly?${query}`)
    return response.data
  },

  async getMonthlyTrends(filters = {}, pagination = null) {
    const query = buildQueryString(filters, ['warehouse', 'category', 'status', 'month'], pagination)
    const response = await axios.get(`${API_BASE_URL}/reports/monthly-trends?${query}`)
    return response.data
  },

  async getTasks(pagination = null) {
    const response = await axios.get(`${API_BASE_URL}/tasks`, { params: paginationParams(pagination) })
    return response.data
  },

  async createTask(taskData) {
    const response = await axios.post(`${API_BASE_URL}/tasks`, taskData)
    return response.data
  },

  async deleteTask(taskId) {
    const response = await axios.delete(`${API_BASE_URL}/tasks/${taskId}`)
    return response.data
  },

  async toggleTask(taskId) {
    const response = await axios.patch(`${API_BASE_URL}/tasks/${taskId}`)
    return response.data
  },

  async createPurchaseOrder(purchaseOrderData) {
    const response = await axios.post(`${API_BASE_URL}/purchase-orders`, purchaseOrderData)
    return response.data
  },

  async getRestockRecommendations(budget, pagination = null) {
    const response = await axios.get(`${API_BASE_URL}/restocking/recommendations`, { params: { budget, ...paginationParams(pagination) } })
    return response.data
  },

  async getRestockOrders(pagination = null) {
    const response = await axios.get(`${API_BASE_URL}/restocking/orders`, { params: paginationParams(pagination) })
    return response.data
  },

  async placeRestockOrder(payload) {
    const response = await axios.post(`${API_BASE_URL}/restocking/orders`, payload)
    return response.data
  },

  async getPurchaseOrderByBacklogItem(backlogItemId) {
    const response = await axios.get(`${API_BASE_URL}/purchase-orders/${backlogItemId}`)
    return response.data
  }
}
