export default {
  // Navigation
  nav: {
    overview: 'Overview',
    inventory: 'Inventory',
    orders: 'Orders',
    finance: 'Finance',
    demandForecast: 'Demand Forecast',
    restocking: 'Restocking',
    reports: 'Reports',
    categories: 'Categories',
    backlog: 'Backlog',
    expandSidebar: 'Expand sidebar',
    collapseSidebar: 'Collapse sidebar',
    companyName: 'Catalyst Components',
    subtitle: 'Inventory Management System'
  },

  // Dashboard
  dashboard: {
    loadError: 'Failed to load dashboard data: {detail}',
    title: 'Overview',
    kpi: {
      title: 'Key Performance Indicators',
      inventoryTurnover: 'Inventory Turnover Rate',
      ordersFulfilled: 'Orders Fulfilled',
      orderFillRate: 'Order Fill Rate',
      revenue: 'Revenue (Orders)',
      revenueYTD: 'Revenue (Orders) YTD',
      revenueMTD: 'Revenue (Orders) MTD',
      avgProcessingTime: 'Avg Processing Time (Days)',
      goal: 'Goal'
    },
    summary: {
      title: 'Summary'
    },
    orderHealth: {
      title: 'Order Health',
      totalOrders: 'Total Orders',
      revenue: 'Revenue',
      avgOrderValue: 'Avg Order Value',
      onTimeRate: 'On-Time Rate',
      avgFulfillmentDays: 'Avg Fulfillment (Days)',
      total: 'Total'
    },
    ordersByMonth: {
      title: 'Orders by Month'
    },
    inventoryValue: {
      title: 'Inventory Value by Category'
    },
    inventoryShortages: {
      title: 'Inventory Shortages',
      noShortages: 'No inventory shortages - all orders can be fulfilled!',
      noData: 'No inventory data for selected filters',
      orderId: 'Order ID',
      sku: 'SKU',
      itemName: 'Item Name',
      quantityNeeded: 'Quantity Needed',
      quantityAvailable: 'Quantity Available',
      shortage: 'Shortage',
      daysDelayed: 'Days Delayed',
      priority: 'Priority',
      unitsShort: 'units short',
      days: 'days',
      actions: 'Actions',
      createPO: 'Create PO',
      viewPO: 'View PO',
      summary: '{count} items, {units} units short'
    },
    tips: {
      sku: 'Stock Keeping Unit: the unique product code',
      onTimeRate: 'Share of delivered orders that arrived on or before the expected date',
      avgFulfillmentDays: 'Average days from order date to delivery, for delivered orders'
    },
    topProducts: {
      summary: '{count} products, top: {name}',
      title: 'Top Products by Revenue',
      sku: 'SKU',
      product: 'Product',
      category: 'Category',
      warehouse: 'Warehouse',
      stockStatus: 'Stock Status',
      revenue: 'Revenue',
      unitsOrdered: 'Units Ordered',
      firstOrder: 'First Order',
      inStock: 'In Stock',
      lowStock: 'Low Stock'
    }
  },

  // Inventory
  categoriesPage: {
    title: 'Categories',
    description: 'Category health, stock and revenue performance',
    loadError: 'Failed to load categories: {detail}',
    totalStockValue: 'Total Stock Value',
    avgHealth: 'Avg Health Score',
    criticalCategories: 'Critical Categories',
    items: 'Items',
    units: 'Units',
    stockValue: 'Stock Value',
    revenue: 'Revenue',
    forecastGrowth: 'Forecast Growth',
    leadTime: 'Lead Time',
    days: '{n} days',
    health: 'Health',
    healthStatus: {
      healthy: 'Healthy',
      watch: 'Watch',
      critical: 'Critical'
    },
    abcClass: 'Class {cls}',
    recommendations: 'Recommendations',
    noRecommendations: 'No recommendations',
    lowStockSkus: 'Low Stock SKUs',
    noLowStock: 'No low stock SKUs',
    preferredSupplier: 'Preferred Supplier',
    safetyStock: 'Safety Stock',
    targetMargin: 'Target Margin',
    lowBadge: '{n} low',
    moreRecs: '+{n} more',
    storage: 'Storage & Handling',
    coverageTip: 'Stock covers {r}x the reorder point (1.0x = at reorder point, 2x+ = comfortable).',
    coverage: 'Stock Coverage',
    trend: {
      increasing: 'Increasing',
      stable: 'Stable',
      decreasing: 'Decreasing'
    },
    insightsTitle: 'Category Insights',
    chartTitle: 'Stock Value vs Revenue by Category',
    noData: 'No category data available'
  },

  inventory: {
    loadError: 'Failed to load inventory: {detail}',
    title: 'Inventory',
    description: 'Track and manage all inventory items',
    stockLevels: 'Stock Levels',
    skus: 'SKUs',
    summary: '{count} SKUs, {low} low stock',
    tips: {
      sku: 'Stock keeping unit: the unique code identifying this item',
      reorderPoint: 'Stock level at or below which the item should be reordered'
    },
    searchPlaceholder: 'Search by item name or SKU...',
    clearSearch: 'Clear search',
    noItems: 'No items match your search or filters.',
    totalItems: 'Total Items',
    totalValue: 'Total Value',
    lowStockItems: 'Low Stock Items',
    warehouses: 'Warehouses',
    table: {
      sku: 'SKU',
      itemName: 'Item Name',
      name: 'Name',
      category: 'Category',
      warehouse: 'Warehouse',
      quantity: 'Quantity',
      quantityOnHand: 'Quantity on Hand',
      reorderPoint: 'Reorder Point',
      unitCost: 'Unit Cost',
      unitPrice: 'Unit Price',
      totalValue: 'Total Value',
      location: 'Location',
      status: 'Status'
    }
  },

  // Inventory detail modal
  inventoryDetail: {
    title: 'Inventory Item Details',
    sku: 'SKU',
    close: 'Close',
    closeDialog: 'Close dialog',
    tipSku: 'Stock keeping unit: the unique code identifying this item',
    tipReorderPoint: 'Stock level at or below which the item should be reordered',
    quantityOnHand: 'Quantity on Hand',
    stockLevel: 'Stock Level',
    vsReorderPoint: 'vs. reorder point',
    units: 'units',
    category: 'Category',
    location: 'Location',
    warehouse: 'Warehouse',
    reorderPoint: 'Reorder Point',
    unitsVsReorderPoint: 'Units Above / Below Reorder Point',
    unitCost: 'Unit Cost',
    totalValue: 'Total Value',
    status: 'Status',
    unknown: 'Unknown'
  },

  // Orders
  orders: {
    title: 'Orders',
    description: 'View and manage customer orders',
    allOrders: 'All Orders',
    totalOrders: 'Total Orders',
    totalRevenue: 'Total Revenue',
    avgOrderValue: 'Avg Order Value',
    onTimeDelivery: 'On-Time Delivery',
    itemsCount: '{count} items',
    quantity: 'Qty',
    noMatches: 'No orders match the selected filters',
    loadError: 'Failed to load orders: {detail}',
    table: {
      orderNumber: 'Order Number',
      orderId: 'Order ID',
      orderDate: 'Order Date',
      date: 'Date',
      customer: 'Customer',
      category: 'Category',
      warehouse: 'Warehouse',
      items: 'Items',
      value: 'Value',
      totalValue: 'Total Value',
      status: 'Status',
      expectedDelivery: 'Expected Delivery',
      actualDelivery: 'Actual Delivery'
    },
    submitted: {
      title: 'Submitted Orders',
      orderNumber: 'Order Number',
      submitted: 'Submitted',
      items: 'Items',
      totalCost: 'Total Cost',
      leadTime: 'Lead Time (days)',
      expectedDelivery: 'Expected Delivery',
      status: 'Status',
      badge: 'Submitted',
      summary: '{cost} total',
      leadTimeTip: 'Days between submission and expected delivery',
      empty: 'No submitted restocking orders yet.',
      loadError: 'Failed to load submitted orders: {detail}'
    }
  },

  // Finance/Spending
  finance: {
    loadError: 'Failed to load financial data: {detail}',
    title: 'Finance Dashboard',
    description: 'Track revenue, costs, and financial performance',
    totalRevenue: 'Total Revenue',
    totalCosts: 'Total Costs',
    netProfit: 'Net Profit',
    avgOrderValue: 'Avg Order Value',
    fromOrders: 'From {count} orders',
    costBreakdown: 'Procurement + Operational + Labor + Overhead',
    margin: 'margin',
    perOrderRevenue: 'Per order revenue',
    tooltip: '{label}: {amount}',
    revenueVsCosts: {
      title: 'Monthly Revenue vs Costs',
      revenue: 'Revenue',
      costs: 'Total Costs'
    },
    monthlyCostFlow: {
      title: 'Monthly Cost Flow',
      procurement: 'Procurement',
      operational: 'Operational',
      labor: 'Labor',
      overhead: 'Overhead',
      summary: 'Peak: {month}, {amount}'
    },
    categorySpending: {
      title: 'Spending by Category',
      ofTotal: 'of total',
      summary: 'Top: {category}, {amount}'
    },
    transactions: {
      title: 'Recent Transactions',
      id: 'ID',
      summary: '{count} transactions',
      description: 'Description',
      vendor: 'Vendor',
      date: 'Date',
      amount: 'Amount',
      empty: 'No transactions for this period',
      detailTitle: 'Transaction Details'
    }
  },

  costDetail: {
    title: '{month} Cost Breakdown',
    percentOfTotal: '{percent}% of total',
    close: 'Close'
  },

  // Demand Forecast
  demand: {
    title: 'Demand Forecast',
    description: 'Analyze demand trends and forecasts',
    increasingDemand: 'Increasing Demand',
    stableDemand: 'Stable Demand',
    decreasingDemand: 'Decreasing Demand',
    itemsCount: '{count} items',
    itemsCountOne: '{count} item',
    more: 'more...',
    demandForecasts: 'Demand Forecasts',
    noMatches: 'No forecasts match the selected category',
    loadError: 'Failed to load demand forecasts: {detail}',
    table: {
      sku: 'SKU',
      itemName: 'Item Name',
      currentDemand: 'Current Demand',
      forecastedDemand: 'Forecasted Demand',
      change: 'Change',
      trend: 'Trend',
      period: 'Period'
    },
    tips: {
      sku: 'Stock keeping unit: the unique product code',
      forecastedDemand: 'Units expected to be demanded over the forecast period',
      change: 'Forecasted demand compared with current demand, in percent',
      period: 'Time window the forecast covers'
    }
  },

  // Reports
  reports: {
    title: 'Performance Reports',
    description: 'View quarterly performance metrics and monthly trends',
    loading: 'Loading reports...',
    loadError: 'Failed to load reports: {message}',
    noData: 'No data for the selected filters',
    quarterLabel: 'Q{quarter} {year}',
    monthLabel: '{month} {year}',
    notApplicable: 'N/A',
    quarterly: {
      title: 'Quarterly Performance',
      quarter: 'Quarter',
      totalOrders: 'Total Orders',
      totalRevenue: 'Total Revenue',
      avgOrderValue: 'Avg Order Value',
      fulfillmentRate: 'Fulfillment Rate'
    },
    monthlyTrend: {
      title: 'Monthly Revenue Trend'
    },
    monthOverMonth: {
      title: 'Month-over-Month Analysis',
      month: 'Month',
      orders: 'Orders',
      revenue: 'Revenue',
      change: 'Change',
      growthRate: 'Growth Rate'
    },
    tips: {
      avgOrderValue: 'Total revenue divided by the number of orders',
      fulfillmentRate: 'Share of orders fulfilled in the quarter',
      growthRate: 'Revenue change versus the previous month, in percent'
    },
    summary: {
      peakMonth: 'Peak: {month} ({amount})',
      monthsCount: '{count} months'
    },
    stats: {
      title: 'Summary',
      totalRevenueYTD: 'Total Revenue (YTD)',
      avgMonthlyRevenue: 'Avg Monthly Revenue',
      totalOrdersYTD: 'Total Orders (YTD)',
      bestQuarter: 'Best Performing Quarter'
    }
  },

  // Filters
  filters: {
    timePeriod: 'Time Period',
    location: 'Location',
    category: 'Category',
    orderStatus: 'Order Status',
    all: 'All',
    allMonths: 'All Months',
    resetAll: 'Reset all filters',
    notApplicable: 'Not applicable on this page'
  },

  purchaseOrder: {
    createTitle: 'Create Purchase Order',
    viewTitle: 'Purchase Order',
    sku: 'SKU',
    supplierName: 'Supplier Name',
    supplierPlaceholder: 'Enter supplier name...',
    quantity: 'Quantity',
    unitCost: 'Unit Cost',
    total: 'Total',
    expectedDelivery: 'Expected Delivery',
    status: 'Status',
    createdDate: 'Created',
    notes: 'Notes',
    notesPlaceholder: 'Optional notes...',
    noNotes: 'No notes',
    submit: 'Create Purchase Order',
    submitting: 'Creating...',
    cancel: 'Cancel',
    close: 'Close',
    loading: 'Loading purchase order...',
    loadError: 'Failed to load purchase order',
    submitError: 'Failed to create purchase order',
    statuses: {
      pending: 'Pending'
    }
  },

  // Statuses
  status: {
    delivered: 'Delivered',
    shipped: 'Shipped',
    processing: 'Processing',
    backordered: 'Backordered',
    inStock: 'In Stock',
    lowStock: 'Low Stock',
    adequate: 'Adequate'
  },

  backlog: {
    title: 'Backlog Management',
    subtitle: 'Track and resolve inventory shortages',
    highPriority: 'High Priority',
    mediumPriority: 'Medium Priority',
    lowPriority: 'Low Priority',
    totalItems: 'Total Backlog Items',
    itemsTitle: 'Backlog Items',
    shortageTip: 'Quantity needed minus quantity available',
    skuTip: 'Stock keeping unit, the unique product code',
    noItems: 'No backlog items - all orders can be fulfilled',
    loadError: 'Failed to load backlog: {message}'
  },

  backlogDetail: {
    title: 'Inventory Shortage Details',
    sku: 'SKU',
    skuTip: 'Stock Keeping Unit: the unique product code',
    priorityLabel: '{priority} Priority',
    shortageAmount: 'Shortage Amount',
    daysDelayed: 'Days Delayed',
    units: 'units',
    days: 'days',
    orderId: 'Order ID',
    itemSku: 'Item SKU',
    quantityNeeded: 'Quantity Needed',
    quantityAvailable: 'Quantity Available',
    purchaseOrder: 'Purchase Order',
    created: 'Created',
    notCreated: 'Not created',
    status: 'Status'
  },

  productDetail: {
    title: 'Product Details',
    sku: 'SKU',
    category: 'Category',
    warehouse: 'Warehouse',
    unitsOrdered: 'Units Ordered',
    totalRevenue: 'Total Revenue',
    currentStock: 'Current Stock',
    reorderPoint: 'Reorder Point',
    skuTip: 'Stock Keeping Unit: the unique product code',
    reorderPointTip: 'Stock level at or below which the item is considered low and should be reordered',
    firstOrderDate: 'First Order Date',
    stockStatus: 'Stock Status',
    units: 'units',
    outOfStock: 'Out of Stock',
    unknown: 'Unknown'
  },

  // Trends
  trends: {
    increasing: 'Increasing',
    stable: 'Stable',
    decreasing: 'Decreasing'
  },

  restockingPage: {
    title: 'Restocking',
    description: 'Choose a budget to get recommended purchases and place a restocking order',
    budget: 'Budget',
    stats: {
      budget: 'Budget',
      totalCost: 'Total Cost',
      remaining: 'Remaining'
    },
    recommendedItems: 'Recommended Items ({count})',
    budgetSummary: 'Budget {amount}',
    itemsSummary: '{count} items, {cost}',
    itemsSummaryOne: '{count} item, {cost}',
    tips: {
      sku: 'Stock keeping unit: the unique code identifying this item',
      leadTime: 'Days between placing the order and receiving the goods'
    },
    placeOrder: 'Place Order',
    placingOrder: 'Placing Order...',
    loadingRecommendations: 'Loading recommendations...',
    noItems: 'No items recommended for this budget.',
    table: {
      sku: 'SKU',
      name: 'Name',
      category: 'Category',
      quantity: 'Quantity',
      unitCost: 'Unit Cost',
      lineTotal: 'Line Total',
      leadTime: 'Lead Time (days)'
    },
    confirmation: {
      placed: 'Order {orderNumber} placed.',
      expectedDelivery: 'Expected delivery: {date}.',
      viewOrders: 'View submitted orders'
    },
    errors: {
      loadRecommendations: 'Failed to load recommendations: {detail}',
      placeOrder: 'Failed to place order: {detail}'
    }
  },

  // Priority
  priority: {
    high: 'High',
    medium: 'Medium',
    low: 'Low'
  },

  // Categories
  categories: {
    circuitBoards: 'Circuit Boards',
    sensors: 'Sensors',
    actuators: 'Actuators',
    controllers: 'Controllers',
    powerSupplies: 'Power Supplies'
  },

  // Spending Categories
  spendingCategories: {
    rawMaterials: 'Raw Materials',
    components: 'Components',
    equipment: 'Equipment',
    consumables: 'Consumables'
  },

  // Warehouses
  warehouses: {
    sanFrancisco: 'San Francisco',
    london: 'London',
    tokyo: 'Tokyo'
  },

  // Months
  months: {
    jan: 'Jan',
    feb: 'Feb',
    mar: 'Mar',
    apr: 'Apr',
    may: 'May',
    jun: 'Jun',
    jul: 'Jul',
    aug: 'Aug',
    sep: 'Sep',
    oct: 'Oct',
    nov: 'Nov',
    dec: 'Dec',
    january: 'January',
    february: 'February',
    march: 'March',
    april: 'April',
    june: 'June',
    july: 'July',
    august: 'August',
    september: 'September',
    october: 'October',
    november: 'November',
    december: 'December'
  },

  // Profile Menu
  profile: {
    profileDetails: 'Profile Details',
    myTasks: 'My Tasks',
    logout: 'Logout',
    logoutNotice: 'Logout is not available in this demo.'
  },

  // Profile Details Modal
  profileDetails: {
    title: 'Profile Details',
    email: 'Email',
    department: 'Department',
    location: 'Location',
    phone: 'Phone',
    joinDate: 'Join Date',
    employeeId: 'Employee ID',
    close: 'Close'
  },

  // Tasks Modal
  tasks: {
    title: 'My Tasks',
    taskTitle: 'Task Title',
    taskTitlePlaceholder: 'Enter task title...',
    priority: 'Priority',
    dueDate: 'Due Date',
    addTask: 'Add Task',
    noTasks: 'No tasks yet. Add your first task above!',
    deleteTask: 'Delete task',
    dueToday: 'today',
    dueTomorrow: 'tomorrow',
    dueYesterday: 'yesterday',
    daysAgo: '{count} days ago',
    inDays: 'in {count} days',
    statusCompleted: 'Completed',
    statusOverdue: 'Overdue',
    statusDueSoon: 'Due Soon',
    statusUpcoming: 'Upcoming',
    errors: {
      addFailed: 'Could not add the task. Please try again.',
      toggleFailed: 'Could not update the task. Please try again.',
      deleteFailed: 'Could not delete the task. Please try again.'
    }
  },

  // Language
  language: {
    english: 'English',
    japanese: 'Japanese',
    selectLanguage: 'Select Language'
  },

  pagination: {
    showing: 'Showing {from}–{to} of {total}',
    rowsPerPage: 'Rows per page',
    previous: 'Previous',
    next: 'Next',
    page: 'Page {page}',
    nav: 'Pagination'
  },

  // Common
  common: {
    loading: 'Loading...',
    error: 'Error',
    noData: 'No data available',
    viewDetails: 'View Details',
    close: 'Close',
    closeDialog: 'Close dialog',
    save: 'Save',
    cancel: 'Cancel',
    search: 'Search',
    filter: 'Filter',
    export: 'Export',
    items: 'items',
    moreInfo: 'More information',
    expand: 'Expand',
    collapse: 'Collapse',
    showDetails: 'Show details',
    hideDetails: 'Hide details',
    details: 'Details'
  }
}
