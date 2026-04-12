import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { ShieldAlert, LogOut, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

interface PermissionGuardProps {
    permission: string;
    children: React.ReactNode;
    mode?: 'screen' | 'hide';
}

const PermissionGuard: React.FC<PermissionGuardProps> = ({ permission, children, mode = 'screen' }) => {
    const { user, logout } = useAuthStore();
    const navigate = useNavigate();

    if (!user) return <Navigate to="/login" />;

    // Super admins always have access
    const isSuperAdmin = user.role === 'SUPER_ADMIN' || user.role_data?.is_admin;
    
    // Role-based permission check
    const hasPermission = isSuperAdmin || !!user.role_data?.[permission as keyof typeof user.role_data];

    if (!hasPermission) {
        if (mode === 'hide') return null;

        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center animate-in fade-in zoom-in duration-500">
                <div className="w-24 h-24 rounded-[32px] bg-red-50 flex items-center justify-center text-red-500 mb-8 border border-red-100 shadow-xl shadow-red-500/10">
                    <ShieldAlert size={48} strokeWidth={1.5} />
                </div>
                <h1 className="text-3xl font-black text-[#0A1B39] tracking-tight mb-3">Access Denied</h1>
                <p className="text-gray-500 text-sm font-medium max-w-md mx-auto leading-relaxed mb-10">
                    Your current role (<span className="text-[#00A8E8] font-bold">{user.role_data?.name || user.role}</span>) does not have permission to view this module. Please contact your administrator to request access.
                </p>
                <div className="flex items-center gap-4">
                    <Button 
                        onClick={() => navigate(-1)}
                        variant="outline"
                        className="h-12 px-8 rounded-xl font-black uppercase text-xs tracking-widest border-2 hover:bg-slate-50 transition-all flex items-center gap-2"
                    >
                        <ChevronLeft size={16} /> Go Back
                    </Button>
                    <Button 
                        onClick={() => {
                            logout();
                            navigate('/login');
                        }}
                        className="h-12 px-8 rounded-xl bg-red-500 hover:bg-red-600 text-white font-black uppercase text-xs tracking-widest shadow-xl shadow-red-200 transition-all flex items-center gap-2"
                    >
                        <LogOut size={16} /> Switch Account
                    </Button>
                </div>
            </div>
        );
    }

    return <>{children}</>;
};

export default PermissionGuard;
