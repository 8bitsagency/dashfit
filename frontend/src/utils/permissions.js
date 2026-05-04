// Role-based access control for DashFit
// superadmin = admin global (all tenants)
// owner = propietario (full access within tenant)
// trainer = entrenador (routines, classes, members read-only)
// receptionist = recepcionista (members, payments, access, inventory)

const ROLE_ACCESS = {
  superadmin: ['admin', 'dashboard', 'members', 'payments', 'plans', 'routines', 'classes', 'expenses', 'access', 'inventory', 'sales', 'daily-closing', 'reports', 'staff', 'settings'],
  owner: ['dashboard', 'members', 'payments', 'plans', 'routines', 'classes', 'expenses', 'access', 'inventory', 'sales', 'daily-closing', 'reports', 'staff', 'settings'],
  trainer: ['dashboard', 'members', 'routines', 'classes'],
  receptionist: ['dashboard', 'members', 'payments', 'plans', 'classes', 'expenses', 'access', 'inventory', 'sales', 'daily-closing'],
};

export function canAccess(role, section) {
  return ROLE_ACCESS[role]?.includes(section) ?? false;
}

export function canSeeFinancials(role) {
  return role === 'owner' || role === 'superadmin';
}

export function getRoleLabel(role) {
  const labels = {
    superadmin: 'Super Admin',
    owner: 'Propietario',
    trainer: 'Entrenador',
    receptionist: 'Recepcionista',
  };
  return labels[role] || role;
}
