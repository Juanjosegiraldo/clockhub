"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Get login action from auth context
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      // 1) Send credentials to the login API
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      // 2) Handle API validation/auth errors
      if (!res.ok) {
        toast.error("Error de autenticacion", {
          description: data.error || "Credenciales incorrectas",
        });
        throw new Error(data.error || "Error al iniciar sesion");
      }

      // 3) Persist user in context and navigate to dashboard
      toast.success(`Bienvenido, ${data.user.name}!`, {
        description: "Redirigiendo al panel de control...",
      });
      login(data.user);
      window.location.replace("/dashboard");
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
        toast.error(err.message);
      } else {
        const msg = "Ocurrio un error desconocido al iniciar sesion";
        setError(msg);
        toast.error(msg);
      }
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-8">
      <div className="max-w-md w-full p-5 sm:p-8 bg-white rounded-lg shadow-md border border-gray-100">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">ClockHub</h2>
          <p className="text-sm sm:text-base text-gray-500 mt-2">
            Ingresa a tu cuenta para continuar
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
          {error && (
            <div className="p-3 bg-red-50 text-red-500 text-sm rounded-md text-center break-words">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700">Correo Electronico</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="mt-1 block w-full px-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
              placeholder="admin@clockhub.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Contrasena</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="mt-1 block w-full px-3 py-2.5 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm sm:text-base"
              placeholder="********"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-md shadow-sm text-sm sm:text-base font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
          >
            {isLoading ? "Verificando..." : "Iniciar Sesion"}
          </button>

          <div className="mt-6 text-center text-sm sm:text-base text-gray-600">
            No tienes cuenta?{" "}
            <Link href="/register" className="font-medium text-blue-600 hover:text-blue-500 transition-colors">
              Registrate aqui
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
