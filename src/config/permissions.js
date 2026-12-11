/**
 * Team roles and what each may do. The backend enforces the same map on
 * every request; the admin uses it only to hide what a person can't use.
 *
 *  - super_admin: the owner. Everything, including team and store settings.
 *  - manager:     runs the store day to day: catalog, orders, content.
 *  - staff:       packing and customer support: orders, returns, customers.
 */
export const ROLES = Object.freeze({
  super_admin: { label: 'Owner', description: 'Full access, including team and settings' },
  manager: { label: 'Manager', description: 'Catalog, orders, customers and storefront' },
  staff: { label: 'Staff', description: 'Orders, returns and customer support' },
});

export const PERMISSIONS = Object.freeze({
  DASHBOARD: 'dashboard.view',
  /** Sales totals and reports. Staff see orders to handle, not revenue. */
  REPORTS: 'reports.view',
  ORDERS: 'orders.manage',
  RETURNS: 'returns.manage',
  CUSTOMERS: 'customers.view',
  /** Download the customer list (phone numbers, emails). Owner only. */
  CUSTOMERS_EXPORT: 'customers.export',
  PRODUCTS: 'products.manage',
  CATEGORIES: 'categories.manage',
  CONTENT: 'content.manage',
  COUPONS: 'coupons.manage',
  TEAM: 'team.manage',
  SETTINGS: 'settings.manage',
});

const P = PERMISSIONS;

const ROLE_PERMISSIONS = {
  super_admin: Object.values(P),
  manager: [
    P.DASHBOARD,
    P.REPORTS,
    P.ORDERS,
    P.RETURNS,
    P.CUSTOMERS,
    P.PRODUCTS,
    P.CATEGORIES,
    P.CONTENT,
    P.COUPONS,
  ],
  staff: [P.DASHBOARD, P.ORDERS, P.RETURNS, P.CUSTOMERS],
};

/** can(user, PERMISSIONS.ORDERS). No permission given means "any team member". */
export function can(user, permission) {
  if (!user) return false;
  if (!permission) return Boolean(ROLE_PERMISSIONS[user.role]);
  return ROLE_PERMISSIONS[user.role]?.includes(permission) ?? false;
}
