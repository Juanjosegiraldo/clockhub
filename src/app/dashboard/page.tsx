"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { fetchWithRefresh } from '@/lib/api'; // Token-refresh helper

interface Schedule {
    id: string;
    title: string;
    startTime: string;
    endTime: string;
    status: string;
    user: {
        name: string;
        email: string;
    };
}

export default function DashboardPage() {
    const { user, logout, isLoading: isAuthLoading } = useAuth();
    const router = useRouter();

    const [schedules, setSchedules] = useState<Schedule[]>([]);
    const [isLoadingSchedules, setIsLoadingSchedules] = useState(true);
    const [error, setError] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    // Modal UI state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        title: "",
        description: "",
        startTime: "",
        endTime: "",
    });

    useEffect(() => {
        if (!isAuthLoading && !user) {
            window.location.replace("/login");
        }
    }, [user, isAuthLoading]);

    useEffect(() => {
        const loadSchedules = async () => {
            // Guard clause: do not fetch while auth is still resolving
            if (isAuthLoading || !user) return;

            try {
                // At this point we have an authenticated user in context
                const res = await fetchWithRefresh("/api/schedules");
                if (!res.ok) throw new Error("Error al cargar los horarios");
                const data = await res.json();
                setSchedules(data);
            } catch (err) {
                if (err instanceof Error) setError(err.message);
            } finally {
                setIsLoadingSchedules(false);
            }
        };

        loadSchedules();
    }, [user, isAuthLoading, refreshKey]); // Include isAuthLoading to avoid early calls

    // Create schedule
    const handleCreateSchedule = async (e: React.FormEvent) => {
        e.preventDefault();

        // RBAC: EMPLOYEE cannot create schedules
        if (user?.role === 'EMPLOYEE') {
            toast.error("No tienes permisos para crear nuevos horarios");
            return;
        }

        setIsSubmitting(true);

        try {
            const res = await fetch("/api/schedules", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: formData.title,
                    description: formData.description,
                    startTime: new Date(formData.startTime).toISOString(),
                    endTime: new Date(formData.endTime).toISOString(),
                }),
            });

            if (!res.ok) throw new Error("Error al crear el turno");

            setIsModalOpen(false);
            setFormData({ title: "", description: "", startTime: "", endTime: "" });
            setRefreshKey((prev) => prev + 1);

            // Use toast feedback after successful creation
            toast.success("Turno programado exitosamente");

        } catch (error) {
            console.error(error);
            toast.error("Hubo un fallo al guardar el horario");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCancelSchedule = async (id: string) => {
        // RBAC: EMPLOYEE cannot cancel schedules
        if (user?.role === 'EMPLOYEE') {
            toast.error("No tienes permisos para cancelar horarios");
            return;
        }

        // Ask for confirmation using Sonner action toast
        toast("¿Estás seguro de cancelar este turno?", {
            action: {
                label: "Confirmar",
                onClick: async () => {
                    try {
                        const res = await fetch(`/api/schedules/${id}`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ status: "CANCELLED" }),
                        });

                        if (!res.ok) throw new Error();

                        setRefreshKey((prev) => prev + 1);
                        toast.success("Turno cancelado correctamente");
                    } catch {
                        toast.error("No se pudo cancelar el turno");
                    }
                },
            },
        });
    };

    if (isAuthLoading) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent mb-4"></div>
                <p className="text-gray-500 font-medium animate-pulse">Verificando credenciales...</p>
            </div>
        );
    }

    if (!user) return null;

    return (
        <div className="min-h-screen bg-gray-100">
            <nav className="bg-white shadow-sm px-4 sm:px-6 py-4 flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
                <h1 className="text-xl font-bold text-blue-600">ClockHub</h1>
                <div className="flex w-full sm:w-auto flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                    <span className="text-sm text-gray-600 text-center sm:text-left">
                        Hola, <strong className="text-gray-900">{user.name}</strong> ({user.role})
                    </span>
                    <button
                        onClick={logout}
                        className="w-full sm:w-auto text-sm px-4 py-2 bg-red-50 text-red-600 rounded-md hover:bg-red-100 transition-colors"
                    >
                        Cerrar Sesión
                    </button>
                </div>
            </nav>

            <main className="px-4 sm:px-6 pb-8 max-w-7xl mx-auto mt-5 sm:mt-8">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6">
                    <h2 className="text-xl sm:text-2xl font-semibold text-gray-800">Turnos Programados</h2>

                    <div className="flex w-full sm:w-auto flex-col sm:flex-row gap-2 sm:gap-3">
                        {user?.role === 'ADMIN' && (
                            <button
                                onClick={() => router.push("/dashboard/users")}
                                className="w-full sm:w-auto bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 text-sm font-medium transition-colors shadow-sm flex items-center justify-center gap-2"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                </svg>
                                Usuarios
                            </button>
                        )}

                        {/* 1) Audit button (available for ADMIN and MANAGER) */}
                        {(user.role === 'ADMIN' || user.role === 'MANAGER') && (
                            <button
                                onClick={() => router.push("/dashboard/audit")}
                                className="w-full sm:w-auto bg-gray-800 text-white px-4 py-2 rounded-md hover:bg-gray-900 text-sm font-medium transition-colors shadow-sm flex items-center justify-center gap-2"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                Ver Auditoría
                            </button>
                        )}

                        {/* Opens the create-schedule modal */}
                        <button
                            onClick={() => setIsModalOpen(true)}
                            className="w-full sm:w-auto bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 text-sm font-medium transition-colors shadow-sm"
                        >
                            + Nuevo Turno
                        </button>
                    </div>
                </div>

                {/* Schedules table */}
                <div className="bg-white rounded-lg shadow overflow-hidden border border-gray-200">
                    {isLoadingSchedules ? (
                        <div className="p-8 sm:p-12 text-sm sm:text-base text-center text-gray-500 animate-pulse">Cargando horarios...</div>
                    ) : error ? (
                        <div className="p-6 sm:p-8 text-center text-sm sm:text-base text-red-500 font-medium break-words">{error}</div>
                    ) : schedules.length === 0 ? (
                        <div className="p-8 sm:p-12 text-sm sm:text-base text-center text-gray-500 bg-gray-50">
                            No hay horarios programados activos en este momento.
                        </div>
                    ) : (
                        <div className="overflow-x-auto w-full">
                            <table className="min-w-[860px] w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Turno</th>
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Empleado</th>
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Inicio</th>
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Fin</th>
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Estado</th>
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {schedules.map((schedule) => (
                                        <tr key={schedule.id} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{schedule.title}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{schedule.user?.name || "Sin asignar"}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(schedule.startTime).toLocaleString('es-CO')}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(schedule.endTime).toLocaleString('es-CO')}</td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${schedule.status === 'CONFIRMED' ? 'bg-green-100 text-green-800' :
                                                    schedule.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                                                        'bg-red-100 text-red-800'
                                                    }`}>
                                                    {schedule.status}
                                                </span>

                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                {schedule.status !== 'CANCELLED' && (
                                                    <button
                                                        onClick={() => handleCancelSchedule(schedule.id)}
                                                        className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 px-3 py-1 rounded-md transition-colors"
                                                    >
                                                        Cancelar
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </main>

            {/* Floating modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start sm:items-center justify-center p-4 z-50 overflow-y-auto">
                    <div className="bg-white rounded-lg p-4 sm:p-6 mt-8 sm:mt-0 max-w-md w-full shadow-xl max-h-[90vh] overflow-y-auto">
                        <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-4">Programar Nuevo Turno</h3>

                        <form onSubmit={handleCreateSchedule} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Título del turno</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.title}
                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                                    placeholder="Ej: Turno Mañana"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700">Descripción (Opcional)</label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                                    rows={2}
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Fecha/Hora Inicio</label>
                                    <input
                                        type="datetime-local"
                                        required
                                        value={formData.startTime}
                                        onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                                        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Fecha/Hora Fin</label>
                                    <input
                                        type="datetime-local"
                                        required
                                        value={formData.endTime}
                                        onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                                        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                                    />
                                </div>
                            </div>

                            <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {isSubmitting ? "Guardando..." : "Guardar Turno"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
