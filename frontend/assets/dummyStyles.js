// src/assets/dummyStyles.js
export const aiInvoiceModalStyles = {
  overlay: "fixed inset-0 z-50 flex items-center justify-center p-4",
  backdrop: "absolute inset-0 bg-black opacity-30",
  modal: "relative max-w-3xl w-full bg-white rounded-2xl shadow-lg p-6 z-10",
  title: "inline-flex items-center gap-2 py-2 pb-4 text-gray-700  transition-all duration-200 font-medium group",
  description: "text-sm text-gray-500 mt-1",
  closeButton: "text-gray-400 hover:text-gray-600",
  label: "block text-xs font-medium text-gray-600 mb-2",
  textarea: "w-full rounded-md border text-gray-500 border-gray-200 px-3 py-2 text-sm resize-vertical focus:ring-2 focus:ring-indigo-100",
  error: "mt-3 text-sm text-rose-600",
  actions: "mt-4 flex justify-end gap-3",
  cancelButton: "px-4 py-2 rounded-md border text-sm",
  generateButton: "px-4 py-2 rounded-md bg-indigo-600 text-white text-sm disabled:opacity-60"
};

// src/assets/dummyStyles.js
export const businessProfileStyles = {
  // Layout
  pageContainer: "space-y-8 font-[pacifico]",
  
  // Header
  headerContainer: "text-center lg:text-left",
  headerTitle: "text-3xl lg:text-4xl font-bold text-gray-900 tracking-tight",
  headerSubtitle: "mt-2 text-lg text-gray-600 max-w-3xl",
  
  // Cards/Sections
  cardContainer: "bg-white/80 backdrop-blur-xl rounded-2xl p-8 border border-gray-200/60 shadow-sm",
  cardHeaderContainer: "flex items-center gap-3 mb-6",
  cardIconContainer: "p-2 rounded-lg",
  cardTitle: "text-xl whitespace-nowrap font-semibold text-gray-900",
  
  // Grid
  gridCols1: "grid grid-cols-1 gap-6",
  gridCols2: "grid grid-cols-1 md:grid-cols-2 gap-6",
  gridCols2Lg: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8",
  gridColSpan2: "md:col-span-2",
  
  // Form Elements
  label: "block text-sm font-medium text-gray-700 mb-2",
  input: "w-full rounded-xl border border-gray-300 px-4 py-3 bg-white/50 backdrop-blur-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200",
  textarea: "w-full rounded-xl border border-gray-300 px-4 py-3 bg-white/50 backdrop-blur-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200",
  
  // Upload Areas
  uploadArea: "border-4 border-dashed border-gray-300 rounded-2xl p-6 transition-all duration-300 hover:border-gray-400 group",
  uploadIconContainer: "w-16 h-16 mx-auto rounded-full bg-gray-100 flex items-center justify-center text-gray-400",
  uploadSmallIconContainer: "w-12 h-12 mx-auto rounded-full bg-gray-100 flex items-center justify-center text-gray-400",
  uploadTextTitle: "text-sm font-medium text-gray-900",
  uploadTextSubtitle: "text-xs text-gray-500 mt-1",
  
  // Image Previews
  imagePreviewContainer: "text-center space-y-4",
  logoPreview: "w-40 h-32 mx-auto  rounded-xl overflow-hidden flex items-center justify-center bg-white",
  stampPreview: "w-32 h-24 mx-auto  rounded-xl overflow-hidden flex items-center justify-center bg-white",
  signaturePreview: "w-32 h-20 mx-auto rounded-xl overflow-hidden flex items-center justify-center bg-white",
  
  // Buttons
  buttonGroup: "flex flex-wrap gap-2 justify-center sm:gap-3 md:gap-4",
  changeButton: "inline-flex items-center gap-2 px-3 py-2 sm:px-4 sm:py-2 md:px-5 md:py-2.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 transition-all duration-200 cursor-pointer font-medium text-sm sm:text-base",

  removeButton: "inline-flex items-center gap-2 px-3 py-2 sm:px-4 sm:py-2 md:px-5 md:py-2.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 transition-all duration-200 font-medium text-sm sm:text-base",

  
  // Tax Section
  taxContainer: "bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-100",
  taxInput: "w-32 rounded-xl border border-gray-300 px-4 py-3 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 font-medium text-center",
  taxHelpText: "text-xs text-gray-500 mt-3",
  
  // Action Buttons
  actionContainer: "bg-white/80 backdrop-blur-xl rounded-2xl p-6 border border-gray-200/60 shadow-sm",
  actionInnerContainer: "flex flex-col sm:flex-row items-center justify-between gap-4",
  actionButtonGroup: "flex flex-wrap items-center gap-2 sm:gap-3 justify-center sm:justify-start",
  saveButton:  "inline-flex items-center gap-2 px-4 py-2 sm:px-6 sm:py-3 md:px-7 md:py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold text-sm sm:text-base hover:from-blue-700 hover:to-indigo-700 transform hover:scale-105 transition-all duration-200 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed",
  resetButton:  "inline-flex items-center gap-2 px-4 py-2 sm:px-6 sm:py-3 md:px-7 md:py-3.5 rounded-xl border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 font-medium text-sm sm:text-base",
  
  // Animation
  hoverScale: "group-hover:scale-105 transition-transform duration-300"
};

// Icon colors for different sections
export const iconColors = {
  business: "bg-blue-100 text-blue-600",
  branding: "bg-indigo-100 text-indigo-600", 
  assets: "bg-purple-100 text-purple-600"
};

// For any custom styles that don't fit the pattern
export const customStyles = {
  inputPlaceholder: "text-gray-500",
  taxPercentage: "text-2xl font-bold text-gray-600"
};

// src/assets/dummyStyles.js (add these to the existing export)
export const aiReminderModalStyles = {
  overlay: "fixed inset-0 z-50 flex items-center justify-center p-4",
  backdrop: "absolute inset-0 bg-black opacity-30",
  modal: "relative max-w-2xl w-full bg-white rounded-2xl shadow-lg p-6 z-10",
  title: "text-lg font-semibold",
  description: "text-sm text-gray-500 mt-1",
  closeButton: "text-gray-400 hover:text-gray-600",
  label: "block text-sm font-medium text-gray-700",
  textarea: "mt-1 w-full text-gray-500 rounded-md border border-gray-200 px-3 py-2 text-sm",
  error: "mt-3 text-sm text-rose-600",
  previewHeader: "text-sm font-medium",
  previewHelper: "text-xs text-gray-500",
  previewBox: "mt-2 bg-gray-50 rounded-md p-3 min-h-[120px] text-sm whitespace-pre-wrap",
  previewPlaceholder: "text-gray-400",
  previewPlaceholderHighlight: "font-medium",
  actions: "mt-4 flex items-center justify-end gap-3",
  resetButton: "px-3 py-2 rounded-md border text-sm",
  copyButton: "px-3 py-2 rounded-md border text-sm",
  copyButtonEnabled: "bg-white hover:bg-gray-50",
  copyButtonDisabled: "opacity-50 cursor-not-allowed",
  generateButton: "px-4 py-2 rounded-md bg-indigo-600 text-white text-sm"
};

// Add to src/assets/dummyStyles.js (after the existing styles)

export const createInvoiceStyles = {
  // Layout
  pageContainer: "space-y-8 font-[pacifico]",
  mainGrid: "grid lg:grid-cols-3 gap-8",
  leftColumn: "lg:col-span-2 space-y-8",
  rightColumn: "space-y-8",
  
  // Header
  headerContainer: "flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4",
  headerTitle: "text-3xl lg:text-4xl font-bold text-gray-900 tracking-tight",
  headerSubtitle: "mt-2 text-lg text-gray-600 max-w-3xl",
  headerButtonContainer: "flex items-center gap-3",
  
  // Cards/Sections
cardContainer: "bg-white/80 backdrop-blur-xl rounded-2xl p-4 sm:p-6 md:p-8 border border-gray-200/60 shadow-sm w-full",

cardSmallContainer: "bg-white/80 backdrop-blur-xl rounded-2xl p-3 sm:p-4 md:p-6 border border-gray-200/60 shadow-sm w-full",

cardHeaderContainer: "flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3 mb-4 sm:mb-6",


cardHeaderWithButton: "flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 sm:mb-6",

cardHeaderLeft: "flex items-center gap-2 sm:gap-3",

cardIconContainer: "p-2 rounded-lg w-10 h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 flex items-center justify-center",

cardTitle: "text-xl sm:text-2xl font-semibold text-gray-900",

cardSubtitle: "text-lg sm:text-xl font-semibold text-gray-900 mb-3 sm:mb-4",


  
  // Grid
  gridCols1: "grid grid-cols-1  gap-6",
  gridCols2: "grid grid-cols-1 md:grid-cols-2 gap-6",
  gridCols3: "grid grid-cols-1 md:grid-cols-3 gap-6",
  gridCols2Lg: "grid grid-cols-1 lg:grid-cols-2 gap-8",
  gridColSpan2: "md:col-span-2 ",
  
  // Form Elements
  label: "block text-sm font-medium text-gray-700 mb-2",
  labelWithMargin: "block text-sm font-medium text-gray-700 mb-3",
  input: "w-full rounded-xl border border-gray-300 px-4 py-3 bg-white/50 backdrop-blur-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200",
  inputMedium: "w-full rounded-xl border border-gray-300 px-4 py-3 bg-white/50 backdrop-blur-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 font-medium",
  inputCenter: "w-full rounded-xl border border-gray-300 px-4 py-3 bg-white/50 backdrop-blur-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 text-center font-medium",
  textarea: "w-full rounded-xl border border-gray-300 px-4 py-3 bg-white/50 backdrop-blur-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200",
  inputSmall: "w-full rounded-xl border text-gray-500 border-gray-300 px-4 py-3 bg-white/50 backdrop-blur-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 text-sm",
  
  // Buttons
  previewButton: "inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 font-medium shadow-sm",
  saveButton: "inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold hover:from-blue-700 hover:to-indigo-700 transform hover:scale-105 transition-all duration-200 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed",
  saveProfileButton: "inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 transition-all duration-200 text-sm font-medium",
  addItemButton: "inline-flex items-center gap-2 px-6 py-3 rounded-xl border-2 border-dashed border-gray-300 text-gray-600 hover:border-gray-400 hover:text-gray-700 transition-all duration-200 font-medium w-full justify-center group",
  
  // Currency & Status
  currencyContainer: "flex gap-3",
  currencyButton: "flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all duration-200 flex-1",
  currencyButtonActive1: "border-green-500 bg-green-50 text-green-700 shadow-sm",
  currencyButtonActive2: "border-blue-500 bg-blue-50 text-blue-700 shadow-sm",
  currencyButtonInactive: "border-gray-200 bg-white text-gray-600 hover:border-gray-300",
  statusContainer: "flex flex-wrap gap-2",
  statusButton: "relative overflow-hidden rounded-full transition-all duration-200 ease-out",
  statusButtonActive: "ring-2 ring-offset-2 ring-blue-500 transform scale-105",
  statusButtonInactive: "opacity-80 hover:opacity-100 hover:scale-105",
  statusDropdown: "mt-2 sm:hidden w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200",
  currencyBadge: "text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-lg",
  
  // Desktop header (lg+)
  itemsTableHeader:
    "hidden lg:grid lg:grid-cols-12 gap-4 mb-4 px-2 text-sm font-medium text-gray-700 items-center min-w-0",

  // Row: mobile-first grid; becomes 12 cols at sm and above
  itemsTableRow:
    "grid grid-cols-6 sm:grid-cols-12 lg:grid-cols-12 gap-4 items-center group hover:bg-gray-50 p-3 rounded-xl transition-all duration-200 min-w-0",

  // Description input: truncate text on lg to avoid overflow
  itemsInput:
    "rounded-xl border border-gray-300 px-4 py-3 bg-white/50 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-200 w-full min-w-0 overflow-hidden truncate text-sm sm:text-base",

  // Numeric inputs baseline styling (we keep them as text with inputMode for numeric keyboard)
  itemsNumberInput:
    "rounded-xl border border-gray-300 px-3 py-3 bg-white/50 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-200 text-right w-full min-w-0 overflow-x-auto whitespace-nowrap text-sm sm:text-base",

  // Total: allow wrapping at break points (we add zero-width-space after commas to permit wraps)
  itemsTotal:
    "text-center font-medium text-gray-900 flex items-center justify-center min-w-0 max-w-full break-words text-left text-sm sm:text-base",

  // Remove button: visible & tap-friendly
  itemsRemoveButton:
    "flex items-center justify-center p-2 rounded-lg text-rose-600 hover:bg-rose-50 transition-all duration-200 focus:outline-none",

  // per-field label: shown below lg (stacked labels)
  itemsFieldLabel: "block text-xs font-medium text-gray-600 mb-1",

  
  itemsListWrapper: "space-y-4",

  itemRow: "min-w-0",

  itemColDescription:
    "col-span-6 sm:col-span-6 md:col-span-6 lg:col-span-3 min-w-0",

  itemColQuantity:
    "col-span-6 sm:col-span-2 md:col-span-2 lg:col-span-2 min-w-0",

  itemColUnitPrice:
    "col-span-6 sm:col-span-2 md:col-span-2 lg:col-span-3 min-w-0",

  itemColTotal:
    "col-span-6 sm:col-span-1 md:col-span-1 lg:col-span-3 min-w-0",

  itemColRemove:
    "col-span-6 sm:col-span-1 md:col-span-1 lg:col-span-1 flex justify-center min-w-0",
  
  // Upload Areas
  uploadArea: "border-4 border-dashed border-gray-300 rounded-2xl p-6 transition-all duration-300 hover:border-gray-400 group",
  uploadSmallArea: "border-4 border-dashed border-gray-300 rounded-2xl p-6 transition-all duration-300 hover:border-gray-400 group",
  imagePreviewContainer: "text-center space-y-4",
  logoPreview: "w-32 h-24 lg:w-28 lg:h-20  mx-auto  rounded-xl overflow-hidden flex items-center  justify-center ",
  stampPreview: "w-24 h-20 mx-auto  rounded-xl overflow-hidden flex items-center justify-center bg-white",
  signaturePreview: "w-24 h-16 mx-auto  rounded-xl overflow-hidden flex items-center justify-center bg-white",
  buttonGroup: "flex lg:flex-col xl:flex-row  gap-2 justify-center",
  changeButton: "inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition-all duration-200 cursor-pointer text-sm font-medium",
  removeButton: "inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 transition-all duration-200 text-sm font-medium",
  uploadIconContainer: "w-12 h-12 mx-auto rounded-full bg-gray-100 flex items-center justify-center text-gray-400",
  uploadSmallIconContainer: "w-10 h-10 mx-auto rounded-full bg-gray-100 flex items-center justify-center text-gray-400",
  uploadTextTitle: "text-sm font-medium text-gray-900",
  uploadTextSubtitle: "text-xs text-gray-500 mt-1",
  
  // Summary & Tax
  summaryRow: "flex items-center justify-between py-3 border-b border-gray-200",
  summaryLabel: "text-sm font-medium text-gray-600",
  summaryValue: "font-semibold text-gray-900",
  taxRow: "flex items-center justify-between py-2",
  totalRow: "flex items-center justify-between py-3 border-t border-gray-200",
  totalLabel: "text-lg font-bold text-gray-900",
  totalValue: "text-lg font-bold text-gray-900",
  
  // Animation
  hoverScale: "group-hover:scale-105 transition-transform duration-300",
  iconHover: "group-hover:scale-110 transition-transform"
};

// Icon colors for different sections
export const createInvoiceIconColors = {
  invoice: "bg-blue-100 text-blue-600",
  billFrom: "bg-emerald-100 text-emerald-600",
  billTo: "bg-purple-100 text-purple-600",
  items: "bg-amber-100 text-amber-600"
};

// For any custom styles that don't fit the pattern
export const createInvoiceCustomStyles = {
  inputPlaceholder: "text-gray-500",
  currencySymbol: "text-lg font-semibold"
};

export const appShellStyles = {
  root: "min-h-screen bg-desk text-ink flex",
  sidebar: "hidden lg:flex sticky top-0 h-screen shrink-0 flex-col px-4 py-4 border-r border-line bg-desk transition-[width] duration-300",
  navLink: "relative flex items-center gap-3 min-h-[44px] px-3 rounded-xl font-bold text-[15px] transition-colors",
  navLinkCompact: "justify-center px-0",
  navLinkActive: "bg-paper text-ink shadow-soft",
  navLinkInactive: "text-ink-soft hover:text-ink hover:bg-paper/60",
  header: "no-print sticky top-0 z-30 flex items-center justify-between gap-3 h-16 px-4 sm:px-6 lg:px-8 bg-desk/90 backdrop-blur border-b border-line",
  iconButton: "w-10 h-10 rounded-xl flex items-center justify-center text-ink-soft hover:text-ink hover:bg-paper",
  searchButton: "flex items-center gap-2 min-h-[40px] w-full max-w-[360px] px-3 rounded-xl bg-paper text-ink-soft text-sm border border-line hover:border-ink-faint shadow-soft",
  kbd: "ml-auto hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md bg-desk text-[11px] text-ink-soft font-bold border border-line",
  ctaButton: "inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl bg-ultra text-white font-bold text-[15px] shadow-press hover:bg-ultra-dark active:translate-y-[1px] active:shadow-none",
  main: "flex-1 px-4 sm:px-6 lg:px-10 py-6 lg:py-10 w-full max-w-[1280px] mx-auto",
};

// Add to src/assets/dummyStyles.js (after the existing styles)

export const dashboardStyles = {
  // Layout
  pageContainer: "space-y-8 font-[pacifico]",
  
  // Header
  headerContainer: "text-center lg:text-left",
  headerTitle: "text-3xl lg:text-4xl font-bold text-gray-900 tracking-tight",
  headerSubtitle: "mt-2 text-lg text-gray-600 max-w-2xl mx-auto lg:mx-0",
  
  // KPI Grid
  kpiGrid: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8",
  
  // Main Content Grid
  mainGrid: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-4 gap-8",
  sidebarColumn: "xl:col-span-1 space-y-6",
  contentColumn: "xl:col-span-3",
  
  // Cards
  cardContainer: "bg-white/80 backdrop-blur-xl rounded-2xl border border-gray-200/60 shadow-sm",
  cardContainerOverflow: "bg-white/80 backdrop-blur-xl rounded-2xl border border-gray-200/60 shadow-sm overflow-hidden",
  
  // Quick Stats Card
  quickStatsCard: "bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-6 text-white",
  quickStatsTitle: "font-semibold text-lg mb-4",
  quickStatsRow: "flex justify-between items-center",
  quickStatsLabel: "text-blue-100",
  quickStatsValue: "font-semibold",
  
  // Quick Actions
  quickActionsContainer: "space-y-3",
  quickActionButton: "w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-200 group",
  quickActionIconContainer: "p-2 rounded-lg group-hover:scale-110 transition-transform",
  quickActionText: "font-medium",
  
  // Quick Action Color Variants
  quickActionBlue: "bg-blue-50 text-blue-700 hover:bg-blue-100",
  quickActionGray: "bg-gray-50 text-gray-700 hover:bg-gray-100",
  
  // Table Styles
  tableHeader: "px-6 py-5 border-b border-gray-200/60",
  tableHeaderContent: "flex flex-col sm:flex-row sm:items-center sm:justify-between",
  tableTitle: "text-lg font-semibold text-gray-900",
  tableSubtitle: "text-sm text-gray-600 mt-1",
  tableActionButton: "mt-3 sm:mt-0 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors duration-200",
  
  // Table
  tableContainer: "overflow-x-auto",
  table: "w-full",
  tableHead: "bg-gray-50/80 border-b border-gray-200/60",
  tableHeaderCell: "px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider",
  tableHeaderCellRight: "px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider",
  tableBody: "divide-y divide-gray-200/60",
  tableRow: "hover:bg-gray-50/50 transition-colors duration-150 group cursor-pointer",
  tableCell: "px-6 py-4",
  
  // Client Avatar
  clientAvatar: "w-10 h-10 rounded-lg bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center text-blue-600 font-medium group-hover:scale-110 transition-transform duration-200",
  clientInfo: "font-medium text-gray-900 group-hover:text-blue-600 transition-colors",
  clientSubInfo: "text-sm text-gray-500",
  
  // Amount Cell
  amountCell: "font-medium text-gray-900",
  
  // Date Cell
  dateCell: "text-sm text-gray-900",
  
  // Action Button
  actionButton: "inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-200 group/btn",
  
  // Empty State
  emptyState: "px-6 py-12 text-center",
  emptyStateIcon: "w-12 h-12 mx-auto text-gray-300",
  emptyStateText: "text-gray-500 space-y-2",
  emptyStateMessage: "font-medium",
  emptyStateAction: "text-blue-600 hover:text-blue-700 font-medium",
  
  // Color variants for quick action icons
  quickActionIconBlue: "bg-blue-100",
  quickActionIconGray: "bg-gray-100"
};

// src/assets/dummyStyles.js (add these to the existing export)
// Add to src/assets/dummyStyles.js (after the existing styles)

export const invoicesStyles = {
  // Layout
  pageContainer: "space-y-8 font-[pacifico]",
  
  // Header
  headerContainer: "flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4",
  headerTitle: "text-3xl lg:text-4xl font-bold text-gray-900 tracking-tight",
  headerSubtitle: "mt-2 text-lg text-gray-600 max-w-3xl",
  headerActions: "flex items-center gap-3",
  aiButton: "inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 font-medium shadow-sm group",
  createButton: "inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold hover:from-blue-700 hover:to-indigo-700 transform hover:scale-105 transition-all duration-200 shadow-lg",
  
  // Stats Overview
  statsGrid: "grid grid-cols-2 md:grid-cols-4 gap-6",
  statCard: "bg-white/80 backdrop-blur-xl rounded-2xl p-6 border border-gray-200/60 shadow-sm",
  statValue: "text-2xl font-bold text-gray-900",
  statLabel: "text-sm text-gray-600 mt-1",
  
  // Filters Section
  filtersCard: "bg-white/80 backdrop-blur-xl rounded-2xl p-6 border border-gray-200/60 shadow-sm",
  filtersHeader: "flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6",
  filtersHeaderLeft: "flex items-center gap-3",
  filtersIconContainer: "p-2 rounded-lg bg-blue-100 text-blue-600",
  filtersTitle: "text-xl font-semibold text-gray-900",
  filtersCount: "text-sm text-gray-600",
  filtersCountNumber: "font-bold text-gray-900",
  
  // Filters Grid
  filtersGrid: "grid grid-cols-1 lg:grid-cols-5 gap-4",
  searchContainer: "lg:col-span-2",
  filterLabel: "block text-sm font-medium text-gray-700 mb-2",
  searchInputContainer: "relative",
  searchIcon: "absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none",
  searchInput: "w-full rounded-xl border border-gray-300 pl-10 pr-4 py-3 bg-white/50 backdrop-blur-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200",
  selectInput: "w-full rounded-xl border border-gray-300 px-4 py-3 bg-white/50 backdrop-blur-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200",
  
  // Date Range
  dateRangeContainer: "lg:col-span-2",
  dateRangeFlex: "flex flex-col sm:flex-row sm:items-center gap-3",
  dateInput: "w-full sm:flex-1 min-w-0 rounded-xl border border-gray-300 px-4 py-3 bg-white/50 backdrop-blur-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200",
  dateSeparator: "flex items-center justify-center",
  dateSeparatorText: "text-gray-400 text-sm",
  
  // Filters Footer
  filtersFooter: "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-6 pt-6 border-t border-gray-200/60",
  perPageContainer: "flex items-center gap-3",
  perPageLabel: "text-sm font-medium text-gray-700",
  perPageSelect: "rounded-xl border border-gray-300 px-4 py-2 bg-white/50 backdrop-blur-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200",
  resetButton: "inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 transition-all duration-200 font-medium",
  
  // Table Section
  tableCard: "bg-white/80 backdrop-blur-xl rounded-2xl border border-gray-200/60 shadow-sm overflow-hidden",
  tableHeader: "px-6 py-5 border-b border-gray-200/60",
  tableHeaderContent: "flex items-center justify-between",
  tableTitle: "text-lg font-semibold text-gray-900",
  tableSubtitle: "text-sm text-gray-600 mt-1",
  tableSubtitleBold: "font-medium text-gray-900",
  
  // Table
  tableContainer: "overflow-x-auto",
  table: "w-full",
  tableHead: "bg-gray-50/80 border-b border-gray-200/60",
  tableHeaderCell: "cursor-pointer px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hover:bg-gray-100/50 transition-colors duration-150",
  tableHeaderCellRight: "px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider",
  tableHeaderContent: "flex items-center gap-2",
  tableBody: "divide-y divide-gray-200/60",
  tableRow: "hover:bg-gray-50/50 transition-colors duration-150 group",
  
  // Client Cell
  clientCell: "px-6 py-4",
  clientContainer: "flex items-center gap-4",
  clientAvatar: "w-12 h-12 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center text-blue-600 font-medium group-hover:scale-110 transition-transform duration-200",
  clientInfo: "font-medium text-gray-900 group-hover:text-blue-600 transition-colors",
  clientId: "text-sm text-gray-500 mt-1",
  clientEmail: "text-xs text-gray-400 mt-1 hidden md:block",
  
  // Amount Cell
  amountCell: "px-6 py-4 font-medium text-gray-900",
  
  // Status Cell
  statusCell: "px-6 py-4",
  
  // Date Cell
  dateCell: "px-6 py-4 text-sm text-gray-900",
  
  // Actions Cell
  actionsCell: "px-6 py-4 text-right",
  actionsContainer: "flex items-center justify-end gap-2",
  viewButton: "inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-200 group/btn",
  sendButton: "inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-all duration-200 group/btn",
  buttonIcon: "w-4 h-4 group-hover/btn:scale-110 transition-transform",
  
  // Empty State
  emptyState: "px-6 py-12 text-center",
  emptyStateIconContainer: "w-16 h-16 mx-auto bg-gray-100 rounded-full flex items-center justify-center",
  emptyStateIcon: "w-8 h-8 text-gray-400",
  emptyStateText: "text-gray-500 space-y-3",
  emptyStateTitle: "font-medium text-lg",
  emptyStateMessage: "text-sm max-w-md mx-auto",
  emptyStateAction: "text-blue-600 hover:text-blue-700 font-medium",
  
  // Pagination
  paginationContainer: "px-6 py-4 bg-gray-50/80 border-t border-gray-200/60",
  
  // Pagination Component
  pagination: "flex items-center justify-between mt-8 pt-6 border-t border-gray-200/60",
  paginationText: "text-sm text-gray-600",
  paginationControls: "flex items-center gap-2",
  paginationButton: "flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200",
  paginationNumbers: "flex items-center gap-1",
  paginationNumber: "w-10 h-10 rounded-xl text-sm font-medium transition-all duration-200",
  paginationNumberActive: "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg",
  paginationNumberInactive: "text-gray-600 hover:bg-gray-100"
};

// Add to src/assets/dummyStyles.js (after the existing styles)

export const featuresStyles = {
  section: "px-4 sm:px-6 py-16 lg:py-20",
  container: "max-w-[1200px] mx-auto",
  title: "m-0 font-display font-extrabold text-3xl sm:text-4xl tracking-[-0.01em] max-w-[20ch]",
  step: "paper p-6",
};

export const heroStyles = {
  section: "px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24",
  container: "max-w-[1200px] mx-auto grid gap-12 lg:grid-cols-[1fr_1fr] items-center",
  heading: "m-0 font-display font-extrabold text-[2.6rem] leading-[1.05] sm:text-6xl tracking-[-0.02em] text-ink",
  lead: "m-0 text-lg sm:text-xl text-ink-soft leading-relaxed",
  primary: "inline-flex items-center gap-2 min-h-[52px] px-6 rounded-2xl bg-ultra text-white font-bold text-lg shadow-press hover:bg-ultra-dark active:translate-y-[1px] active:shadow-none",
  secondary: "inline-flex items-center min-h-[52px] px-6 rounded-2xl bg-paper text-ink font-bold text-lg border border-line shadow-soft hover:border-ink-faint",
};

// Add to src/assets/dummyStyles.js (after the existing styles)

export const invoicePreviewStyles = {
  // Layout
  pageContainer: "min-h-screen p-6 bg-gradient-to-br from-gray-50 via-blue-50/30 to-indigo-50/20",
  container: "max-w-6xl  mx-auto",
  noPrint: "no-print",

  // Header Actions
  headerContainer: "flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6",
  headerTitle: "text-3xl lg:text-4xl font-bold text-gray-900 tracking-tight",
  headerSubtitle: "mt-2 text-lg text-gray-600",
  headerInvoiceNumber: "font-semibold text-blue-600",
  headerActions: "flex flex-wrap items-center gap-3",
  sendReminderButton: "inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 font-medium",
  editInvoiceButton: "inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 font-medium",
  printButton: "inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold hover:from-blue-700 hover:to-indigo-700 transform hover:scale-105 transition-all duration-200 shadow-lg",

  // Invoice Preview Card
  printArea: "print-preview-container",
  printHeader: "print-preview-header",
  companyInfo: "print-preview-company-info",
  logo: "print-preview-logo",
  invoiceFromLabel: "text-xs font-medium text-gray-500 uppercase tracking-wider mb-1",
  companyName: "text-xl font-bold text-gray-900 mb-2",
  companyAddress: "text-sm text-gray-600 print-preview-address mb-1",
  companyContact: "flex flex-wrap gap-4 text-sm text-gray-600",
  invoiceInfo: "print-preview-invoice-info",
  invoiceTitle: "text-2xl font-bold text-gray-900 mb-2",
  invoiceNumber: "text-lg text-gray-600 mb-4",
  invoiceDetails: "space-y-2 text-sm",
  invoiceDetailRow: "flex justify-between gap-6",
  invoiceDetailLabel: "text-gray-600 font-medium",
  invoiceDetailValue: "font-semibold text-gray-900",

  // Status Colors
  statusPaid: "text-green-600",
  statusUnpaid: "text-amber-600",
  statusOverdue: "text-red-600",
  statusDraft: "text-gray-600",

  // Sections
  section: "print-preview-section",
  flexContainer: "print-preview-flex",
  billToLabel: "text-xs font-medium text-gray-500 uppercase tracking-wider mb-2",
  clientName: "font-semibold text-gray-900 text-lg",
  clientDetails: "space-y-1",
  clientText: "text-sm text-gray-600",
  paymentDetailsLabel: "text-xs font-medium text-gray-500 uppercase tracking-wider mb-2",
  paymentDetails: "space-y-2 text-sm",
  paymentDetailRow: "flex justify-between",
  paymentDetailLabel: "text-gray-600",
  paymentDetailValue: "font-medium text-gray-900",

  // Table
  table: "print-preview-table",
  tableHeader: "text-xs font-medium text-gray-500 uppercase tracking-wider",
  tableCell: "font-medium",
  tableCellRight: "text-right",
  tableCellBold: "font-semibold",

  // Notes
  notesLabel: "text-sm font-medium text-gray-700 mb-2",
  notesContent: "text-sm text-gray-600 bg-gray-50 p-3 rounded border",

  // Signature & Stamp
  signatureLabel: "text-sm font-medium text-gray-700 mb-3",
  signatureContainer: "text-center",
  signatureImage: "print-preview-signature mx-auto",
  signatureName: "font-semibold border-t border-gray-300 pt-1",
  signatureTitle: "text-xs text-gray-500 mt-1",
  stampLabel: "text-sm font-medium text-gray-700 mb-3",
  stampContainer: "text-center",
  stampImage: "print-preview-stamp mx-auto",
  placeholderContainer: "h-16 flex items-center justify-center text-sm text-gray-400 border border-dashed border-gray-300 rounded",

  // Totals
  totalsContainer: "print-preview-totals",
  totalsRow: "flex justify-between",
  totalsLabel: "text-sm font-medium text-gray-700",
  totalsValue: "text-sm font-medium text-gray-900",
  totalDivider: "border-t border-gray-300 my-2 pt-2",
  totalAmountLabel: "text-lg font-bold text-gray-900",
  totalAmountValue: "text-lg font-bold text-gray-900",

  // Footer
  footer: "print-preview-section border-t border-gray-300 pt-4",
  footerText: "text-center text-sm text-gray-500",
  footerSubText: "text-center text-xs text-gray-400 mt-2",

  // Empty State
  emptyStateContainer: "max-w-4xl mx-auto",
  emptyStateCard: "bg-white/80 backdrop-blur-xl rounded-2xl p-8 border border-gray-200/60 shadow-sm text-center",
  emptyStateIconContainer: "w-16 h-16 mx-auto bg-rose-100 rounded-full flex items-center justify-center text-rose-600 mb-4",
  emptyStateIcon: "w-8 h-8",
  emptyStateTitle: "text-xl font-semibold text-gray-900",
  emptyStateMessage: "text-gray-600 mt-2 max-w-md mx-auto",
  emptyStateButton: "inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-lg"
};
export const pricingStyles = {
  section: "px-4 sm:px-6 py-16 lg:py-24 bg-desk-deep",
  container: "max-w-[1200px] mx-auto",
  title: "m-0 font-display font-extrabold text-3xl sm:text-4xl tracking-[-0.01em]",
  lead: "m-0 mt-3 text-lg text-ink-soft max-w-[60ch]",
  toggle: "mt-6 inline-flex p-1 rounded-xl bg-paper shadow-soft",
  toggleButton: "min-h-[40px] px-4 rounded-lg font-bold text-[15px]",
  toggleActive: "bg-ink text-white",
  toggleInactive: "text-ink-soft hover:text-ink",
  card: "relative flex flex-col p-7 rounded-2xl bg-paper shadow-card",
  cardPopular: "ring-2 ring-ultra shadow-lift lg:-translate-y-2",
  popular: "m-0 mb-3 self-start px-2.5 py-1 rounded-full bg-ultra-soft text-ultra-dark text-sm font-bold",
  ctaPrimary: "min-h-[48px] rounded-xl bg-ultra text-white font-bold shadow-press hover:bg-ultra-dark",
  ctaSecondary: "min-h-[48px] rounded-xl bg-paper text-ink font-bold border border-line hover:border-ink-faint",
};

// Add to src/assets/dummyStyles.js (after the existing styles)

export const authStyles = {
  // Layout
  pageContainer: "min-h-screen bg-white text-gray-800 antialiased",
  authContainer: "flex items-center justify-center py-24 px-6",
  authCard: "w-full max-w-md bg-white rounded-2xl shadow-lg border border-gray-100 p-8",
  
  // Header
  authTitle: "text-2xl font-semibold mb-1",
  authSubtitle: "text-sm text-gray-500 mb-6",
  
  // Error Message
  errorContainer: "mb-4 text-sm text-red-700 bg-red-50 border border-red-100 p-3 rounded",
  
  // Form
  form: "space-y-4",
  formField: "block text-sm font-medium text-gray-700 mb-2",
  input: "w-full rounded-md border border-gray-200 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-200",
  passwordContainer: "relative",
  passwordInput: "w-full rounded-md border border-gray-200 px-3 py-2 pr-10 outline-none focus:ring-2 focus:ring-indigo-200",
  passwordToggle: "absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-500 hover:text-gray-700 focus:outline-none",
  
  // Button
  submitButton: "w-full inline-flex justify-center items-center px-4 py-2 rounded-md bg-indigo-600 text-white font-medium hover:bg-indigo-700 transition",
  submitButtonDisabled: "disabled:opacity-50 disabled:cursor-not-allowed",
  
  // Footer Link
  footerContainer: "mt-6 text-center text-sm text-gray-600",
  footerLink: "text-indigo-600 hover:underline",
  
  // Icons
  eyeIcon: "w-5 h-5",
  eyeOffIcon: "w-5 h-5"
};

export const navbarStyles = {
  header: "sticky top-0 z-40 bg-desk/90 backdrop-blur border-b border-line",
  container: "max-w-[1200px] mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4",
  navLink: "px-3 py-2 rounded-lg text-[15px] font-bold text-ink-soft hover:text-ink hover:bg-paper",
  signIn: "inline-flex items-center min-h-[40px] px-4 rounded-xl font-bold text-[15px] text-ink hover:bg-paper",
  signUp: "inline-flex items-center min-h-[40px] px-4 rounded-xl font-bold text-[15px] bg-ultra text-white shadow-press hover:bg-ultra-dark",
  mobileLink: "flex items-center min-h-[44px] px-3 rounded-xl font-bold text-ink hover:bg-paper",
};

// Add to src/assets/dummyStyles.js (after the existing styles)

export const kpiCardStyles = {
  // Card Container
  cardContainer: "group relative bg-white/80 backdrop-blur-xl rounded-2xl p-6 border border-gray-200/60 shadow-sm hover:shadow-xl transition-all duration-500 ease-out hover:scale-[1.02] hover:border-gray-300/60 overflow-hidden",
  
  // Background Effects
  animatedBackground: "absolute inset-0 bg-gradient-to-br from-blue-50/0 via-indigo-50/0 to-purple-50/0 group-hover:from-blue-50/30 group-hover:via-indigo-50/20 group-hover:to-purple-50/10 transition-all duration-500 ease-out",
  cornerAccent: "absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl from-blue-500/5 to-transparent rounded-bl-2xl",
  
  // Content
  content: "relative z-10",
  headerContainer: "flex items-center justify-between",
  mainContent: "flex-1 min-w-0",
  iconTrendContainer: "flex items-center gap-3 mb-3",
  
  // Icon
  iconContainer: "p-3 rounded-xl bg-gradient-to-br shadow-lg group-hover:scale-110 transition-transform duration-300",
  icon: "w-5 h-5 text-white",
  
  // Trend Badge
  trendBadge: "inline-flex items-center gap-1 px-2 py-1 rounded-full border text-xs font-medium",
  trendBadgePositive: "text-emerald-600 bg-emerald-50 border-emerald-200",
  trendBadgeNegative: "text-rose-600 bg-rose-50 border-rose-200",
  trendBadgeNeutral: "text-gray-600 bg-gray-50 border-gray-200",
  trendIcon: "w-3 h-3",
  trendIconNegative: "rotate-180",
  
  // Text Content
  textContent: "space-y-2",
  title: "text-sm font-medium text-gray-600 tracking-wide uppercase",
  value: "text-2xl lg:text-3xl font-bold text-gray-900 tracking-tight",
  
  // Hint
  hint: "text-xs text-gray-500 font-medium flex items-center gap-1",
  hintIcon: "w-3 h-3",
  
  // Progress Bar
  progressContainer: "mt-4 space-y-2",
  progressLabels: "flex justify-between text-xs text-gray-500",
  progressBar: "w-full bg-gray-200/60 rounded-full h-1.5 overflow-hidden",
  progressFill: "h-1.5 rounded-full bg-gradient-to-r transition-all duration-1000 ease-out",
  
  // Icon Color Variants
  iconColors: {
    default: "from-blue-500 to-indigo-600",
    revenue: "from-emerald-500 to-green-600",
    growth: "from-blue-500 to-cyan-600", 
    document: "from-indigo-500 to-purple-600",
    clock: "from-amber-500 to-orange-600"
  },
  
  // Progress Fill Widths
  progressWidths: {
    revenue: "75%",
    growth: "85%",
    default: "65%"
  }
};

export const loginStyles = {
  root: "min-h-screen bg-desk flex flex-col items-center justify-center px-4 py-10",
  container: "w-full max-w-[420px]",
  formContainer: "paper px-6 py-8 sm:px-9 sm:py-10",
  title: "m-0 font-display font-extrabold text-3xl tracking-[-0.01em]",
  subtitle: "m-0 mt-2 text-ink-soft",
  error: "mt-5 px-4 py-3 rounded-xl bg-stamp-late-bg text-stamp-late-ink text-[15px] font-bold",
  form: "mt-6 flex flex-col gap-4",
  formGroup: "flex flex-col gap-1.5",
  label: "text-[15px] font-bold",
  input: "min-h-[48px] px-4 rounded-xl bg-paper border border-line text-[16px] text-ink focus:border-ultra",
  passwordContainer: "relative",
  passwordInput: "w-full min-h-[48px] pl-4 pr-20 rounded-xl bg-paper border border-line text-[16px] text-ink focus:border-ultra",
  passwordToggle: "absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] px-3 rounded-lg text-sm font-bold text-ultra hover:bg-ultra-soft",
  submitButton: "mt-2 min-h-[52px] rounded-xl bg-ultra text-white font-bold text-lg shadow-press hover:bg-ultra-dark disabled:opacity-60 disabled:cursor-wait",
  signupContainer: "mt-6 text-center text-ink-soft",
  signupLink: "font-bold text-ultra hover:underline",
};

export const footerStyles = {
  footer: "border-t border-line bg-desk",
  container: "max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-3",
  link: "px-3 py-2 rounded-lg text-sm font-bold text-ink-soft hover:text-ink hover:bg-paper",
};
