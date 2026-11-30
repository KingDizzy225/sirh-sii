/**
 * Préchargement silencieux des chunks JS des routes les plus fréquentées.
 * Déclenché au survol (onMouseEnter) ou au focus clavier (onFocus) des liens
 * de navigation : le module est déjà en cache navigateur avant même le clic.
 */
const prefetched = new Set();

const ROUTE_LOADERS = {
    '/': () => import('../pages/Dashboard'),
    '/dashboard': () => import('../pages/Dashboard'),
    '/employees': () => import('../pages/Employees'),
    '/org-chart': () => import('../pages/OrgChart'),
    '/leaves': () => import('../pages/Leaves'),
    '/payroll': () => import('../pages/Payroll'),
    '/recruitment': () => import('../pages/Recruitment'),
    '/performance': () => import('../pages/Performance'),
    '/onboarding': () => import('../pages/Onboarding'),
    '/learning': () => import('../pages/Learning'),
    '/documents': () => import('../pages/Documents'),
    '/settings': () => import('../pages/Settings'),
    '/audit-logs': () => import('../pages/AuditLogs'),
    '/conformite': () => import('../pages/Conformite'),
    '/bilan-social': () => import('../pages/BilanSocial'),
    '/absenteisme': () => import('../pages/Absenteisme'),
    '/budget': () => import('../pages/Budget'),
    '/remuneration': () => import('../pages/Remuneration'),
    '/virements': () => import('../pages/Virements'),
    '/employee-portal': () => import('../pages/EmployeePortal'),
};

export function prefetchRoute(path) {
    if (!path || prefetched.has(path)) return;
    const loader = ROUTE_LOADERS[path];
    if (!loader) return;
    prefetched.add(path);
    loader().catch(() => {
        prefetched.delete(path);
    });
}
