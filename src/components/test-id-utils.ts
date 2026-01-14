/**
 * Utilities for working with data-testid attributes
 */

export const TestIds = {
  // Common UI elements
  loadingSpinner: 'loading-spinner',
  loadingState: 'loading-state',
  emptyState: 'empty-state',
  errorState: 'error-state',

  // Forms
  submitBtn: 'submit-btn',
  cancelBtn: 'cancel-btn',
  saveBtn: 'save-btn',
  deleteBtn: 'delete-btn',

  // Modals
  modal: 'modal',
  modalClose: 'modal-close',
  confirmModal: 'confirm-modal',
  confirmBtn: 'confirm-btn',

  // Navigation
  navHeader: 'nav-header',
  navLink: (name: string) => `nav-${name}`,
  subNav: 'sub-nav',

  // Tables
  table: 'table',
  tableRow: (id: string) => `row-${id}`,
  tableCell: (row: string, col: string) => `cell-${row}-${col}`,

  // Cards
  card: (id: string) => `card-${id}`,
  cardTitle: (id: string) => `card-title-${id}`,
  cardActions: (id: string) => `card-actions-${id}`,

  // Lists
  list: 'list',
  listItem: (id: string) => `item-${id}`,

  // Pagination
  pagination: 'pagination',
  prevPage: 'prev-page',
  nextPage: 'next-page',
  pageNumber: (num: number) => `page-${num}`,

  // Search & Filter
  searchInput: 'search-input',
  filterBtn: 'filter-btn',
  filterMenu: 'filter-menu',
  sortBtn: 'sort-btn',

  // Status
  statusBadge: 'status-badge',
  progressBar: 'progress-bar',

  // Dynamic IDs
  item: (id: string) => `item-${id}`,
  row: (id: string) => `row-${id}`,
  btn: (action: string) => `${action}-btn`,
  input: (name: string) => `${name}-input`,
  select: (name: string) => `${name}-select`,
};

/**
 * Create a data-testid attribute object for React components
 */
export function testId(id: string): { 'data-testid': string } {
  return { 'data-testid': id };
}

/**
 * Create selector string for Playwright
 */
export function byTestId(id: string): string {
  return `[data-testid="${id}"]`;
}

/**
 * Spread helper for React components that adds data-testid
 * Usage: <div {...tid('my-component')} />
 */
export const tid = testId;

/**
 * Generate test IDs for a component with prefix
 */
export function createTestIds<T extends Record<string, string>>(
  prefix: string,
  ids: T
): Record<keyof T, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(ids)) {
    result[key] = `${prefix}-${value}`;
  }
  return result as Record<keyof T, string>;
}

/**
 * Common patterns for test ID naming
 */
export const TestIdPatterns = {
  /** page-name */
  page: (name: string) => `${name}-page`,

  /** component-action-btn */
  button: (component: string, action: string) => `${component}-${action}-btn`,

  /** component-name-input */
  input: (component: string, name: string) => `${component}-${name}-input`,

  /** modal-type */
  modal: (type: string) => `${type}-modal`,

  /** section-name */
  section: (name: string) => `${name}-section`,
};
