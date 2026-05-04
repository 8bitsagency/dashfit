import { createContext, useContext, useState, useEffect } from 'react';
import memberApi from '../api/memberClient';
import { useTenant } from './TenantContext';

const MemberAuthContext = createContext(null);

export function MemberAuthProvider({ children }) {
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const { setTenant, clearTenant } = useTenant();

  useEffect(() => {
    const token = localStorage.getItem('memberAccessToken');
    if (token) {
      memberApi.get('/auth/member-me')
        .then(({ data }) => setMember(data))
        .catch(() => {
          localStorage.removeItem('memberAccessToken');
          localStorage.removeItem('memberRefreshToken');
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (cedula, pin, tenantId) => {
    const { data } = await memberApi.post('/auth/member-login', { cedula, pin, tenant_id: tenantId });
    localStorage.setItem('memberAccessToken', data.accessToken);
    localStorage.setItem('memberRefreshToken', data.refreshToken);
    setMember(data.member);
    if (data.tenant) setTenant(data.tenant);
    return data.member;
  };

  const logout = async () => {
    try {
      await memberApi.post('/auth/member-logout');
    } catch { /* ignore */ }
    localStorage.removeItem('memberAccessToken');
    localStorage.removeItem('memberRefreshToken');
    setMember(null);
    clearTenant();
  };

  return (
    <MemberAuthContext.Provider value={{ member, loading, login, logout }}>
      {children}
    </MemberAuthContext.Provider>
  );
}

export function useMemberAuth() {
  const context = useContext(MemberAuthContext);
  if (!context) throw new Error('useMemberAuth must be used within MemberAuthProvider');
  return context;
}
