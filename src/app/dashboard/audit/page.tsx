"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { fetchWithRefresh } from "@/lib/api"; // Import token-refresh helper

interface AuditLog {
    id: string;
    action: string;
    entity: string;
    details: string;
    createdAt: string;
    user: { name: string; role: string };
}

export default function AuditPage() {
    const router = useRouter();
    // 1) Read auth loading state for initial guard
    const { user, logout, isLoading: isAuthLoading } = useAuth();
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [isLoadingLogs, setIsLoadingLogs] = useState(true);
    const [filter, setFilter] = useState("ALL");

    // 2) Route guard and loading control
    useEffect(() => {
        // After auth resolves, redirect non-admin users
        if (!isAuthLoading) {
            if (!user || user.role !== 'ADMIN') {
                window.location.replace("/dashboard");
            }
        }
    }, [user, isAuthLoading]);

    useEffect(() => {
        const fetchLogs = async () => {
            if (!user) return; // Skip request when user is missing

            try {
                // 3) Fetch with auto-refresh support
                const res = await fetchWithRefresh("/api/audit");
                if (res.ok) {
                    const data = await res.json();
                    setLogs(data);
                }
            } catch (err) {
                console.error("Error cargando auditoría", err);
            } finally {
                setIsLoadingLogs(false);
            }
        };

        if (!isAuthLoading && user?.role === 'ADMIN') {
            fetchLogs();
        }
    }, [isAuthLoading, user]);

    // Loading state
    if (isAuthLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    // Non-admin users are redirected by the effect
    if (user?.role !== 'ADMIN') return null;

    const filteredLogs = logs.filter(log =>
        filter === "ALL" ? true : log.action === filter
    );

    const formatAuditDetails = (details: string) => {
        try {
            const data = JSON.parse(details);

            // If the log payload belongs to a schedule
            if (data.title) {
                return (
                    <div className="flex flex-col leading-tight">
                        <span className="font-bold text-gray-800">{data.title}</span>
                        <span className="text-[10px] text-gray-400">
                            Estado: {data.status} | Asignado a ID: {data.userId}
                        </span>
                    </div>
                );
            }

            // For generic objects, print key/value pairs
            return Object.entries(data)
                .map(([key, val]) => `${key}: ${val}`)
                .join(" | ");

        } catch {
            // If parsing fails, return raw details
            return details;
        }
    };

    return (
        <div className="px-4 sm:px-6 py-5 sm:py-6 max-w-7xl mx-auto min-h-screen">
            {/* Top navigation bar */}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6 sm:mb-8 pb-4 border-b border-gray-100">
                <button
                    onClick={() => router.push('/dashboard')}
                    className="w-full sm:w-auto flex items-center justify-center sm:justify-start gap-2 text-gray-500 hover:text-blue-600 transition-all font-medium group"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 transform group-hover:-translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                    Volver al Dashboard
                </button>

                <button
                    onClick={logout}
                    className="w-full sm:w-auto bg-red-50 text-red-600 px-4 py-2 rounded-lg text-sm font-bold hover:bg-red-100 transition-all border border-red-100"
                >
                    Cerrar Sesión
                </button>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-gray-800 leading-tight">Registro de Actividad —
                <span className="block sm:inline text-sm font-normal text-gray-700 italic sm:ml-2 mt-1 sm:mt-0">
                    Revisado por {user?.name} (Admin)
                </span>
            </h2>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2 bg-white p-2 mb-4 rounded-lg border shadow-sm w-full sm:w-fit">
                <label className="text-xs font-semibold text-gray-500 uppercase px-2">Acción:</label>
                <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="w-full sm:w-auto text-sm border border-gray-200 sm:border-none rounded-md sm:rounded-none px-2 py-2 sm:p-0 focus:ring-0 bg-transparent font-medium text-gray-700 outline-none cursor-pointer"
                >
                    <option value="ALL">Todas las acciones</option>
                    <option value="CREATE_SCHEDULE">Creaciones</option>
                    <option value="CANCEL_SCHEDULE">Cancelaciones</option>
                    <option value="UPDATE_SCHEDULE">Ediciones</option>
                </select>
            </div>

            <div className="bg-white shadow rounded-lg overflow-hidden border border-gray-200">
                <div className="overflow-x-auto w-full">
                    <table className="min-w-[720px] w-full divide-y divide-gray-200">
                        {/* ... Thead ... */}
                        <tbody className="bg-white divide-y divide-gray-200 text-sm">
                            {filteredLogs.map((log) => (
                                <tr key={log.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 text-gray-500">
                                        {new Date(log.createdAt).toLocaleString('es-CO')}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="font-medium text-gray-900">{log.user?.name}</span>
                                        <br />
                                        <span className={`text-[10px] uppercase font-bold ${log.user?.role === 'ADMIN' ? 'text-purple-600' : 'text-gray-400'}`}>
                                            {log.user?.role}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2 py-1 rounded text-[10px] font-bold ${log.action.includes('CREATE') ? 'bg-green-100 text-green-700' :
                                            log.action.includes('CANCEL') ? 'bg-red-100 text-red-700' :
                                                'bg-blue-100 text-blue-700'
                                            }`}>
                                            {log.action}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-gray-600 max-w-xs">
                                        <div className="text-xs" title={log.details}>
                                            {formatAuditDetails(log.details)}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Empty state when no logs match the selected filter */}
                {!isLoadingLogs && filteredLogs.length === 0 && (
                    <div className="p-8 sm:p-10 text-sm sm:text-base text-center text-gray-400">
                        No se encontraron registros para esta acción.
                    </div>
                )}

                {isLoadingLogs && <div className="p-8 sm:p-10 text-sm sm:text-base text-center animate-pulse">Sincronizando bitácora...</div>}
            </div>
        </div>
    );
}

