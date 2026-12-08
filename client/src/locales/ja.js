export default {
  // Navigation
  nav: {
    overview: '概要',
    inventory: '在庫',
    orders: '注文',
    finance: '財務',
    demandForecast: '需要予測',
    restocking: '補充',
    reports: 'レポート',
    categories: 'カテゴリ',
    backlog: 'バックログ',
    expandSidebar: 'サイドバーを展開',
    collapseSidebar: 'サイドバーを折りたたむ',
    companyName: '触媒コンポーネンツ',
    subtitle: '在庫管理システム'
  },

  // Dashboard
  dashboard: {
    loadError: 'ダッシュボードデータの読み込みに失敗しました: {detail}',
    title: '概要',
    kpi: {
      title: '主要業績評価指標',
      inventoryTurnover: '在庫回転率',
      ordersFulfilled: '注文履行数',
      orderFillRate: '注文充足率',
      revenue: '収益（注文）',
      revenueYTD: '収益（注文）年初来',
      revenueMTD: '収益（注文）月初来',
      avgProcessingTime: '平均処理時間（日）',
      goal: '目標'
    },
    summary: {
      title: '概要'
    },
    orderHealth: {
      title: '注文状況',
      totalOrders: '総注文数',
      revenue: '収益',
      avgOrderValue: '平均注文額',
      onTimeRate: '定時配達率',
      avgFulfillmentDays: '平均履行日数',
      total: '合計'
    },
    ordersByMonth: {
      title: '月別注文数'
    },
    inventoryValue: {
      title: 'カテゴリ別在庫価値'
    },
    inventoryShortages: {
      title: '在庫不足',
      noShortages: '在庫不足なし - すべての注文を履行できます！',
      noData: '選択したフィルターのデータがありません',
      orderId: '注文ID',
      sku: 'SKU',
      itemName: '品目名',
      quantityNeeded: '必要数量',
      quantityAvailable: '在庫数量',
      shortage: '不足',
      daysDelayed: '遅延日数',
      priority: '優先度',
      unitsShort: '単位不足',
      days: '日',
      actions: '操作',
      createPO: '発注書を作成',
      viewPO: '発注書を表示',
      summary: '{count}件、不足 {units}個'
    },
    tips: {
      sku: 'Stock Keeping Unit: 商品を一意に識別するコード',
      onTimeRate: '納品済み注文のうち、予定日以前に到着した割合',
      avgFulfillmentDays: '納品済み注文の、注文日から納品までの平均日数'
    },
    topProducts: {
      summary: '{count}製品、トップ: {name}',
      title: '収益別トップ製品',
      sku: 'SKU',
      product: '製品',
      category: 'カテゴリ',
      warehouse: '倉庫',
      stockStatus: '在庫状況',
      revenue: '収益',
      unitsOrdered: '注文数量',
      firstOrder: '初回注文',
      inStock: '在庫あり',
      lowStock: '在庫僅少'
    }
  },

  // Inventory
  categoriesPage: {
    title: 'カテゴリ',
    description: 'カテゴリ別の健全性、在庫、収益',
    loadError: 'カテゴリの読み込みに失敗しました: {detail}',
    totalStockValue: '在庫総額',
    avgHealth: '平均健全性スコア',
    criticalCategories: '要注意カテゴリ',
    items: '品目数',
    units: '数量',
    stockValue: '在庫金額',
    revenue: '収益',
    forecastGrowth: '予測成長率',
    leadTime: 'リードタイム',
    days: '{n}日',
    health: '健全性',
    healthStatus: {
      healthy: '良好',
      watch: '注意',
      critical: '危険'
    },
    abcClass: '{cls}クラス',
    recommendations: '推奨事項',
    noRecommendations: '推奨事項なし',
    lowStockSkus: '在庫不足SKU',
    noLowStock: '在庫不足SKUなし',
    preferredSupplier: '優先サプライヤー',
    safetyStock: '安全在庫',
    targetMargin: '目標利益率',
    lowBadge: '不足{n}件',
    moreRecs: '他{n}件',
    storage: '保管・取扱',
    coverageTip: '在庫は発注点の{r}倍です（1.0倍=発注点、2倍以上=十分）。',
    coverage: '在庫カバー率',
    trend: {
      increasing: '増加',
      stable: '安定',
      decreasing: '減少'
    },
    insightsTitle: 'カテゴリ別インサイト',
    chartTitle: 'カテゴリ別 在庫金額と収益の比較',
    noData: 'カテゴリデータがありません'
  },

  inventory: {
    loadError: '在庫の読み込みに失敗しました: {detail}',
    title: '在庫',
    description: 'すべての在庫品目の追跡と管理',
    stockLevels: '在庫レベル',
    skus: 'SKU',
    summary: '{count}件のSKU、在庫僅少 {low}件',
    tips: {
      sku: '在庫管理単位: この品目を識別する一意のコード',
      reorderPoint: 'この在庫水準以下になったら再発注する基準値'
    },
    searchPlaceholder: '品目名またはSKUで検索...',
    clearSearch: '検索をクリア',
    noItems: '検索条件または絞り込みに一致する品目がありません。',
    totalItems: '総品目数',
    totalValue: '総価値',
    lowStockItems: '在庫僅少品目',
    warehouses: '倉庫',
    table: {
      sku: 'SKU',
      itemName: '品目名',
      name: '名前',
      category: 'カテゴリ',
      warehouse: '倉庫',
      quantity: '数量',
      quantityOnHand: '手持在庫数',
      reorderPoint: '再注文点',
      unitCost: '単価',
      unitPrice: '単価',
      totalValue: '総価値',
      location: '場所',
      status: 'ステータス'
    }
  },

  // Inventory detail modal
  inventoryDetail: {
    title: '在庫品目の詳細',
    sku: 'SKU',
    close: '閉じる',
    closeDialog: '詳細を閉じる',
    tipSku: '在庫管理単位: この品目を識別する一意のコード',
    tipReorderPoint: 'この在庫水準以下になったら再発注する基準値',
    quantityOnHand: '手持在庫数',
    stockLevel: '在庫水準',
    vsReorderPoint: '再注文点比',
    units: '個',
    category: 'カテゴリ',
    location: '保管場所',
    warehouse: '倉庫',
    reorderPoint: '再注文点',
    unitsVsReorderPoint: '再注文点より上 / 下の数量',
    unitCost: '単価',
    totalValue: '総価値',
    status: 'ステータス',
    unknown: '不明'
  },

  // Orders
  orders: {
    title: '注文',
    description: '顧客注文の表示と管理',
    allOrders: 'すべての注文',
    totalOrders: '総注文数',
    totalRevenue: '総収益',
    avgOrderValue: '平均注文額',
    onTimeDelivery: '定時配達',
    itemsCount: '{count}件',
    quantity: '数量',
    noMatches: '選択したフィルターに一致する注文はありません',
    loadError: '注文の読み込みに失敗しました: {detail}',
    table: {
      orderNumber: '注文番号',
      orderId: '注文ID',
      orderDate: '注文日',
      date: '日付',
      customer: '顧客',
      category: 'カテゴリ',
      warehouse: '倉庫',
      items: '品目',
      value: '価格',
      totalValue: '合計金額',
      status: 'ステータス',
      expectedDelivery: '予定配達日',
      actualDelivery: '実際の配達日'
    },
    submitted: {
      title: '提出済みの注文',
      orderNumber: '注文番号',
      submitted: '提出日',
      items: '品目',
      totalCost: '合計コスト',
      leadTime: 'リードタイム（日）',
      expectedDelivery: '予定配達日',
      status: 'ステータス',
      badge: '提出済み',
      summary: '合計 {cost}',
      leadTimeTip: '提出から予定配達日までの日数',
      empty: '提出済みの補充発注はまだありません。',
      loadError: '提出済みの注文の読み込みに失敗しました: {detail}'
    }
  },

  // Finance/Spending
  finance: {
    loadError: '財務データの読み込みに失敗しました: {detail}',
    title: '財務ダッシュボード',
    description: '収益、コスト、財務パフォーマンスの追跡',
    totalRevenue: '総収益',
    totalCosts: '総コスト',
    netProfit: '純利益',
    avgOrderValue: '平均注文額',
    fromOrders: '{count}件の注文から',
    costBreakdown: '調達 + 運営 + 人件費 + 間接費',
    margin: 'マージン',
    perOrderRevenue: '注文あたりの収益',
    tooltip: '{label}：{amount}',
    revenueVsCosts: {
      title: '月別収益対コスト',
      revenue: '収益',
      costs: '総コスト'
    },
    monthlyCostFlow: {
      title: '月別コストフロー',
      procurement: '調達',
      operational: '運営',
      labor: '人件費',
      overhead: '間接費',
      summary: 'ピーク: {month}、{amount}'
    },
    categorySpending: {
      title: 'カテゴリ別支出',
      ofTotal: '全体の',
      summary: '最大: {category}、{amount}'
    },
    transactions: {
      title: '最近の取引',
      id: 'ID',
      summary: '{count}件の取引',
      description: '説明',
      vendor: 'ベンダー',
      date: '日付',
      amount: '金額',
      empty: 'この期間の取引はありません',
      detailTitle: '取引の詳細'
    }
  },

  costDetail: {
    title: '{month}のコスト内訳',
    percentOfTotal: '全体の{percent}%',
    close: '閉じる'
  },

  // Demand Forecast
  demand: {
    title: '需要予測',
    description: '需要動向の分析と将来のニーズの予測',
    increasingDemand: '需要増加',
    stableDemand: '需要安定',
    decreasingDemand: '需要減少',
    itemsCount: '{count}件',
    itemsCountOne: '{count}件',
    more: 'さらに...',
    demandForecasts: '需要予測',
    noMatches: '選択したカテゴリに一致する予測はありません',
    loadError: '需要予測の読み込みに失敗しました: {detail}',
    table: {
      sku: 'SKU',
      itemName: '品目名',
      currentDemand: '現在の需要',
      forecastedDemand: '予測需要',
      change: '変化',
      trend: 'トレンド',
      period: '期間'
    },
    tips: {
      sku: '在庫管理単位: 製品を識別する一意のコード',
      forecastedDemand: '予測期間中に見込まれる需要数量',
      change: '現在の需要に対する予測需要の変化率',
      period: '予測が対象とする期間'
    }
  },

  // Reports
  reports: {
    title: 'パフォーマンスレポート',
    description: '四半期ごとの業績指標と月次推移を表示',
    loading: 'レポートを読み込み中...',
    loadError: 'レポートの読み込みに失敗しました: {message}',
    noData: '選択したフィルターに該当するデータがありません',
    quarterLabel: '{year}年第{quarter}四半期',
    monthLabel: '{year}年{month}',
    notApplicable: '該当なし',
    quarterly: {
      title: '四半期別業績',
      quarter: '四半期',
      totalOrders: '総注文数',
      totalRevenue: '総収益',
      avgOrderValue: '平均注文額',
      fulfillmentRate: '履行率'
    },
    monthlyTrend: {
      title: '月別収益推移'
    },
    monthOverMonth: {
      title: '前月比分析',
      month: '月',
      orders: '注文数',
      revenue: '収益',
      change: '増減',
      growthRate: '成長率'
    },
    tips: {
      avgOrderValue: '総収益を注文数で割った値',
      fulfillmentRate: '四半期内に履行された注文の割合',
      growthRate: '前月と比較した収益の変化率'
    },
    summary: {
      peakMonth: 'ピーク: {month}（{amount}）',
      monthsCount: '{count}か月'
    },
    stats: {
      title: 'サマリー',
      totalRevenueYTD: '総収益（年初来）',
      avgMonthlyRevenue: '月平均収益',
      totalOrdersYTD: '総注文数（年初来）',
      bestQuarter: '最高業績の四半期'
    }
  },

  // Filters
  filters: {
    timePeriod: '期間',
    location: '場所',
    category: 'カテゴリ',
    orderStatus: '注文ステータス',
    all: 'すべて',
    allMonths: 'すべての月',
    resetAll: 'すべてのフィルターをリセット',
    notApplicable: 'このページでは適用されません'
  },

  purchaseOrder: {
    createTitle: '発注書の作成',
    viewTitle: '発注書',
    sku: 'SKU',
    supplierName: '仕入先名',
    supplierPlaceholder: '仕入先名を入力...',
    quantity: '数量',
    unitCost: '単価',
    total: '合計金額',
    expectedDelivery: '納品予定日',
    status: 'ステータス',
    createdDate: '作成日',
    notes: 'メモ',
    notesPlaceholder: '任意のメモ...',
    noNotes: 'メモなし',
    submit: '発注書を作成',
    submitting: '作成中...',
    cancel: 'キャンセル',
    close: '閉じる',
    loading: '発注書を読み込み中...',
    loadError: '発注書の読み込みに失敗しました',
    submitError: '発注書の作成に失敗しました',
    statuses: {
      pending: '保留中'
    }
  },

  // Statuses
  status: {
    delivered: '配達済み',
    shipped: '出荷済み',
    processing: '処理中',
    backordered: 'バックオーダー',
    inStock: '在庫あり',
    lowStock: '在庫僅少',
    adequate: '適量'
  },

  backlog: {
    title: 'バックオーダー管理',
    subtitle: '在庫不足を追跡し、解決します',
    highPriority: '高優先度',
    mediumPriority: '中優先度',
    lowPriority: '低優先度',
    totalItems: 'バックオーダー総数',
    itemsTitle: 'バックオーダー項目',
    shortageTip: '必要数量から利用可能数量を引いた数',
    skuTip: '在庫管理単位。商品ごとの一意のコード',
    noItems: 'バックオーダー項目はありません - すべての注文を履行できます',
    loadError: 'バックオーダーの読み込みに失敗しました: {message}'
  },

  backlogDetail: {
    title: '在庫不足の詳細',
    sku: 'SKU',
    skuTip: 'Stock Keeping Unit: 商品を一意に識別するコード',
    priorityLabel: '{priority}優先度',
    shortageAmount: '不足数量',
    daysDelayed: '遅延日数',
    units: '個',
    days: '日',
    orderId: '注文ID',
    itemSku: '品目SKU',
    quantityNeeded: '必要数量',
    quantityAvailable: '在庫数量',
    purchaseOrder: '発注書',
    created: '作成済み',
    notCreated: '未作成',
    status: 'ステータス'
  },

  productDetail: {
    title: '製品の詳細',
    sku: 'SKU',
    category: 'カテゴリ',
    warehouse: '倉庫',
    unitsOrdered: '注文数量',
    totalRevenue: '総売上',
    currentStock: '現在庫',
    reorderPoint: '発注点',
    skuTip: 'Stock Keeping Unit: 商品を一意に識別するコード',
    reorderPointTip: 'この在庫水準以下になると在庫僅少とみなされ、再発注が必要になる基準値',
    firstOrderDate: '初回注文日',
    stockStatus: '在庫ステータス',
    units: '個',
    outOfStock: '在庫切れ',
    unknown: '不明'
  },

  // Trends
  trends: {
    increasing: '増加',
    stable: '安定',
    decreasing: '減少'
  },

  restockingPage: {
    title: '補充発注',
    description: '予算を選択して推奨購入品目を確認し、補充発注を行います',
    budget: '予算',
    stats: {
      budget: '予算',
      totalCost: '合計コスト',
      remaining: '残額'
    },
    recommendedItems: '推奨品目 ({count})',
    budgetSummary: '予算 {amount}',
    itemsSummary: '{count}品目、{cost}',
    itemsSummaryOne: '{count}品目、{cost}',
    tips: {
      sku: '在庫管理単位: この品目を識別する一意のコード',
      leadTime: '発注から納品までにかかる日数'
    },
    placeOrder: '発注する',
    placingOrder: '発注中...',
    loadingRecommendations: '推奨内容を読み込んでいます...',
    noItems: 'この予算で推奨される品目はありません。',
    table: {
      sku: 'SKU',
      name: '品目名',
      category: 'カテゴリ',
      quantity: '数量',
      unitCost: '単価',
      lineTotal: '小計',
      leadTime: 'リードタイム（日）'
    },
    confirmation: {
      placed: '注文 {orderNumber} を受け付けました。',
      expectedDelivery: '予定配達日: {date}',
      viewOrders: '提出済みの注文を表示'
    },
    errors: {
      loadRecommendations: '推奨内容の読み込みに失敗しました: {detail}',
      placeOrder: '発注に失敗しました: {detail}'
    }
  },

  // Priority
  priority: {
    high: '高',
    medium: '中',
    low: '低'
  },

  // Categories
  categories: {
    circuitBoards: '回路基板',
    sensors: 'センサー',
    actuators: 'アクチュエータ',
    controllers: 'コントローラー',
    powerSupplies: '電源'
  },

  // Spending Categories
  spendingCategories: {
    rawMaterials: '原材料',
    components: '部品',
    equipment: '設備',
    consumables: '消耗品'
  },

  // Warehouses
  warehouses: {
    sanFrancisco: 'サンフランシスコ',
    london: 'ロンドン',
    tokyo: '東京'
  },

  // Months
  months: {
    jan: '1月',
    feb: '2月',
    mar: '3月',
    apr: '4月',
    may: '5月',
    jun: '6月',
    jul: '7月',
    aug: '8月',
    sep: '9月',
    oct: '10月',
    nov: '11月',
    dec: '12月',
    january: '1月',
    february: '2月',
    march: '3月',
    april: '4月',
    june: '6月',
    july: '7月',
    august: '8月',
    september: '9月',
    october: '10月',
    november: '11月',
    december: '12月'
  },

  // Profile Menu
  profile: {
    profileDetails: 'プロフィール詳細',
    myTasks: 'マイタスク',
    logout: 'ログアウト',
    logoutNotice: 'このデモではログアウトは利用できません。'
  },

  // Profile Details Modal
  profileDetails: {
    title: 'プロフィール詳細',
    email: 'メールアドレス',
    department: '部署',
    location: '勤務地',
    phone: '電話番号',
    joinDate: '入社日',
    employeeId: '社員ID',
    close: '閉じる'
  },

  // Tasks Modal
  tasks: {
    title: 'マイタスク',
    taskTitle: 'タスク名',
    taskTitlePlaceholder: 'タスク名を入力...',
    priority: '優先度',
    dueDate: '期限',
    addTask: 'タスクを追加',
    noTasks: 'タスクがありません。上記からタスクを追加してください！',
    deleteTask: 'タスクを削除',
    dueToday: '今日',
    dueTomorrow: '明日',
    dueYesterday: '昨日',
    daysAgo: '{count}日前',
    inDays: '{count}日後',
    statusCompleted: '完了',
    statusOverdue: '期限超過',
    statusDueSoon: 'もうすぐ期限',
    statusUpcoming: '予定',
    errors: {
      addFailed: 'タスクを追加できませんでした。もう一度お試しください。',
      toggleFailed: 'タスクを更新できませんでした。もう一度お試しください。',
      deleteFailed: 'タスクを削除できませんでした。もう一度お試しください。'
    }
  },

  // Language
  language: {
    english: 'English',
    japanese: '日本語',
    selectLanguage: '言語を選択'
  },

  pagination: {
    showing: '{total}件中 {from}–{to}件を表示',
    rowsPerPage: '表示件数',
    previous: '前へ',
    next: '次へ',
    page: '{page}ページ',
    nav: 'ページネーション'
  },

  // Common
  common: {
    loading: '読み込み中...',
    error: 'エラー',
    noData: 'データがありません',
    viewDetails: '詳細を見る',
    close: '閉じる',
    closeDialog: 'ダイアログを閉じる',
    save: '保存',
    cancel: 'キャンセル',
    search: '検索',
    filter: 'フィルター',
    export: 'エクスポート',
    items: '件',
    moreInfo: '詳細情報',
    expand: '展開',
    collapse: '折りたたむ',
    showDetails: '詳細を表示',
    hideDetails: '詳細を隠す',
    details: '詳細'
  },

  // Product Names
  productNames: {
    'Single Layer PCB Assembly': '単層PCB組立',
    'Dual Layer PCB Assembly': '二層PCB組立',
    'Multi Layer PCB Assembly': '多層PCB組立',
    'Temperature Sensor Module': '温度センサーモジュール',
    'Humidity Sensor Module': '湿度センサーモジュール',
    'Pressure Sensor Module': '圧力センサーモジュール',
    'Proximity Sensor': '近接センサー',
    'Ultrasonic Distance Sensor': '超音波距離センサー',
    'Micro Servo Motor': 'マイクロサーボモータ',
    'Standard Servo Motor': '標準サーボモータ',
    'Stepper Motor NEMA 17': 'ステッピングモータNEMA 17',
    '8-bit Microcontroller': '8ビットマイコン',
    '32-bit ARM Microcontroller': '32ビットARMマイコン',
    'Digital Signal Processor': 'デジタル信号処理装置',
    '3-Axis Accelerometer': '3軸加速度センサー',
    'Gyroscope Module': 'ジャイロスコープモジュール',
    'Light Dependent Resistor': '光依存抵抗器',
    'Coil Spring Heavy Duty': 'コイルばね(重量用)',
    'Compression Spring': '圧縮ばね',
    'PWM Motor Controller': 'PWMモータコントローラ',
    'H-Bridge Motor Driver': 'Hブリッジモータドライバ',
    'Stepper Motor NEMA 23': 'ステッピングモータNEMA 23',
    'Drive Pulley': 'ドライブプーリー',
    'LED Driver IC': 'LEDドライバIC',
    '5V 10A Switching Power Supply': '5V 10Aスイッチング電源',
    '12V 5A Power Supply Module': '12V 5A電源モジュール',
    '24V 3A Industrial Power Supply': '24V 3A産業用電源',
    'Dual Output ±15V Power Supply': 'デュアル出力±15V電源',
    '48V DC Power Supply Unit': '48V DC電源ユニット',
    'USB-C PD 100W Power Supply': 'USB-C PD 100W電源',
    'Battery Backup Power Supply': 'バッテリバックアップ電源',
    'Adjustable Bench Power Supply': '可変ベンチ電源'
  },

  // Customer Names
  customerNames: {
    'MegaCorp Industries': 'メガコープ工業',
    'Elite Systems Corp': 'エリートシステムズ',
    'Horizon Technologies': 'ホライズン技術',
    'FastAssembly Ltd': 'ファストアセンブリー',
    'TechSolutions Group': 'テックソリューションズグループ',
    'Apex Engineering': 'アペックスエンジニアリング',
    'Superior Manufacturing': 'スーペリアマニュファクチャリング',
    'Cascade Manufacturing': 'カスケードマニュファクチャリング',
    'Acme Manufacturing Corp': 'アクメ製造',
    'TechBuild Industries': 'テックビルド工業',
    'Advanced Components Inc': 'アドバンストコンポーネンツ',
    'Premier Industries': 'プレミア工業',
    'Stellar Components Ltd': 'ステラコンポーネンツ',
    'Dynamic Systems Ltd': 'ダイナミックシステムズ'
  }
}
