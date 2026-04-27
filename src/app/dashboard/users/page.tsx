"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { fetchWithRefresh } from "@/lib/api";
import { toast } from "sonner";

interface UserAccount {
    id: string;
    name: string;
    email: string;
    role: string;
    status: "ACTIVE" | "INACTIVE";
}

export default function UsersPage() {
    const { user, logout, isLoading: isAuthLoading } = useAuth();
    const router = useRouter();
    const [users, setUsers] = useState<UserAccount[]>([]);
    const [isLoadingUsers, setIsLoadingUsers] = useState(true);

    // Route guard
    useEffect(() => {
        if (!isAuthLoading && user?.role !== 'ADMIN') {
            router.replace("/dashboard");
        }
    }, [user, isAuthLoading, router]);

    useEffect(() => {
        // 1) Define fetch function inside the effect
        const fetchUsers = async () => {
            setIsLoadingUsers(true); // Start in loading state
            try {
                const res = await fetchWithRefresh("/api/users");
                if (res.ok) {
                    const data = await res.json();
                    setUsers(data);
                }
            } catch {
                toast.error("Error al cargar usuarios");
            } finally {
                setIsLoadingUsers(false);
            }
        };

        // 2) Run it only when role is ADMIN
        if (user?.role === 'ADMIN') {
            fetchUsers();
        }
    }, [user?.id, user?.role]); // Avoid re-runs from object reference changes

    // While auth/users are loading, or if role is not ADMIN, render a loader
    if (isAuthLoading || isLoadingUsers || user?.role !== 'ADMIN') {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-blue-600"></div>
            </div>
        );
    }

    // Toggle user roles
    const handleToggleRole = async (userId: string, currentRole: string) => {
        if (currentRole === 'ADMIN') return toast.error("No se puede cambiar el rol del Administrador");

        // Compute the next role with a strict type
        const newRole: "MANAGER" | "EMPLOYEE" = currentRole === 'MANAGER' ? 'EMPLOYEE' : 'MANAGER';

        if (!confirm(`¿Cambiar el rol a ${newRole}?`)) return;

        try {
            const res = await fetchWithRefresh(`/api/users/${userId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ role: newRole })
            });

            if (res.ok) {
                toast.success(`Rol actualizado a ${newRole}`);
                // Optimistically update local state
                setUsers(prevUsers =>
                    prevUsers.map(u => u.id === userId ? { ...u, role: newRole } : u)
                );
            } else {
                const data = await res.json().catch(() => null);
                toast.error(data?.error || "No se pudo actualizar el rol");
            }
        } catch {
            toast.error("Error al actualizar el rol");
        }
    };

    // Toggle user status
    const handleToggleStatus = async (userId: string, currentStatus: string) => {
        // Compute next status with a strict type
        const newStatus: "ACTIVE" | "INACTIVE" = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
        const action = newStatus === 'ACTIVE' ? 'activar' : 'suspender';

        if (!confirm(`¿Estás seguro de que quieres ${action} a este usuario?`)) return;

        try {
            const res = await fetchWithRefresh(`/api/users/${userId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            });

            if (res.ok) {
                toast.success(`Usuario ${newStatus === 'ACTIVE' ? 'activado' : 'suspendido'}`);
                setUsers(prevUsers =>
                    prevUsers.map(u => u.id === userId ? { ...u, status: newStatus } : u)
                );
            } else {
                const data = await res.json().catch(() => null);
                toast.error(data?.error || "No se pudo actualizar el estado");
            }
        } catch {
            toast.error("Error al cambiar el estado");
        }
    };

    return (
        <div className="p-4 sm:p-6 max-w-7xl mx-auto min-h-screen">
            {/* --- BACK BUTTON --- */}
            <div className="mb-6 pb-4 border-b border-gray-100">
                <button
                    onClick={() => router.push('/dashboard')}
                    className="flex items-center gap-2 text-gray-500 hover:text-blue-600 transition-all font-medium group w-fit"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 transform group-hover:-translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                    Volver al Dashboard
                </button>
            </div>
            {/* Responsive header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800">Gestión de Usuarios</h2>
                    <p className="text-sm text-gray-500">Control de acceso y roles del equipo</p>
                </div>
                <button
                    onClick={logout} // Logout action
                    className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
                >
                    Cerrar Sesión
                </button>
                <button
                    className="w-full sm:w-auto bg-blue-600 text-white px-5 py-2.5 rounded-lg font-medium hover:bg-blue-700 transition-all shadow-sm"
                    onClick={() => {/* Open create-user modal logic */ }}
                >
                    + Nuevo Usuario
                </button>
            </div>

            {/* Responsive table */}
            <div className="bg-white shadow rounded-xl border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-[800px] w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                            <tr>
                                <th className="px-6 py-4">Usuario</th>
                                <th className="px-6 py-4">Rol</th>
                                <th className="px-6 py-4">Estado</th>
                                <th className="px-6 py-4 text-center">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 bg-white">
                            {users.map((u) => (
                                <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="flex flex-col">
                                            <span className="font-semibold text-gray-900">{u.name}</span>
                                            <span className="text-xs text-gray-500">{u.email}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${u.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' :
                                                u.role === 'MANAGER' ? 'bg-amber-100 text-amber-700' :
                                                    'bg-blue-100 text-blue-700'
                                            }`}>
                                            {u.role}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`flex items-center gap-1.5 text-xs font-medium ${u.status === 'ACTIVE' ? 'text-green-600' : 'text-red-500'
                                            }`}>
                                            <span className={`w-2 h-2 rounded-full ${u.status === 'ACTIVE' ? 'bg-green-500' : 'bg-red-500'}`}></span>
                                            {u.status === 'ACTIVE' ? 'Activo' : 'Inactivo'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        {/* Hide actions for the main ADMIN account */}
                                        {u.role !== 'ADMIN' ? (
                                            <div className="flex justify-center gap-3">
                                                <button
                                                    onClick={() => handleToggleRole(u.id, u.role)}
                                                    className="text-blue-600 hover:text-blue-800 font-medium text-xs transition-colors"
                                                >
                                                    {u.role === 'MANAGER' ? 'Bajar a Empleado' : 'Subir a Manager'}
                                                </button>
                                                <button
                                                    onClick={() => handleToggleStatus(u.id, u.status)}
                                                    className={`font-medium text-xs transition-colors ${u.status === 'ACTIVE' ? 'text-red-500 hover:text-red-700' : 'text-green-600 hover:text-green-800'
                                                        }`}
                                                >
                                                    {u.status === 'ACTIVE' ? 'Suspender' : 'Activar'}
                                                </button>
                                            </div>
                                        ) : (
                                            <span className="text-gray-400 text-xs italic">Sin acciones</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

