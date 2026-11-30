/**
 * Préchargement silencieux des chunks JS des routes les plus fréquentées.
 * - Au survol / focus clavier dans la Sidebar et la palette ⌘K (`prefetchRoute`)
 * - En arrière-plan lorsque le navigateur est inactif (`prefetchCoreRoutesOnIdle`),
 *   en respectant le mode économie de données (`navigator.connection.saveData`).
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
    '/suivi-cdd': () => import('../pages/SuiviCdd'),
    '/prets': () => import('../pages/Prets'),
    '/jours-feries': () => import('../pages/JoursFeries'),
    '/fiches-poste': () => import('../pages/FichesPoste'),
    '/procedures': () => import('../pages/Procedures'),
    '/delegations': () => import('../pages/Delegations'),
    '/signataires': () => import('../pages/Signataires'),
    '/pieces-echeances': () => import('../pages/PiecesEcheances'),
    '/workflow-builder': () => import('../pages/WorkflowBuilder'),
    '/policy-rules': () => import('../pages/PolicyRules'),
    '/org-simulation': () => import('../pages/OrgSimulation'),
    '/pay-equity': () => import('../pages/PayEquityScanner'),
    '/retention-center': () => import('../pages/RetentionCenter'),
    '/support': () => import('../pages/Support'),
    '/badges': () => import('../pages/Badges'),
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

let idleScheduled = false;

export function prefetchCoreRoutesOnIdle() {
    if (idleScheduled || typeof window === 'undefined') return;
    const conn = navigator.connection;
    if (conn && (conn.saveData || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g')) {
        return;
    }
    idleScheduled = true;

    const coreRoutes = ['/employees', '/org-chart', '/payroll', '/leaves', '/recruitment'];
    const run = () => {
        coreRoutes.forEach((route, idx) => {
            setTimeout(() => prefetchRoute(route), idx * 450);
        });
    };

    if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(run, { timeout: 3000 });
    } else {
        setTimeout(run, 1800);
    }
}
