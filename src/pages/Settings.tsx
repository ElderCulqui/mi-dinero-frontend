import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { KeyRound, ShieldCheck } from "lucide-react";

import AppLayout from "@/components/layouts/AppLayout";
import { FormActions, FormInput } from "@/components/form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { applyApiErrors } from "@/lib/form";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/stores/authStore";
import {
  changePasswordSchema,
  type ChangePasswordFormData,
} from "@/types/auth";

export default function Settings() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const form = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (data: ChangePasswordFormData) => {
    try {
      await authService.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      form.reset();
      logout();
      toast.success("Contraseña actualizada. Inicia sesión de nuevo.");
      navigate("/login", { replace: true });
    } catch (error: unknown) {
      toast.error(
        applyApiErrors(error, form, "No se pudo cambiar la contraseña"),
      );
    }
  };

  return (
    <AppLayout title="Configuración">
      <div className="mx-auto w-full max-w-xl space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5" />
              Cambiar contraseña
            </CardTitle>
            <CardDescription>
              Mínimo 12 caracteres. Al guardar se cerrará la sesión en todos
              los dispositivos y tendrás que volver a entrar.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-4"
              autoComplete="on"
            >
              <FormInput
                form={form}
                name="currentPassword"
                label="Contraseña actual"
                type="password"
                placeholder="Tu contraseña actual"
                autoComplete="current-password"
              />
              <FormInput
                form={form}
                name="newPassword"
                label="Nueva contraseña"
                type="password"
                placeholder="Mínimo 12 caracteres"
                autoComplete="new-password"
              />
              <FormInput
                form={form}
                name="confirmPassword"
                label="Confirmar nueva contraseña"
                type="password"
                placeholder="Repite la nueva contraseña"
                autoComplete="new-password"
              />
              <FormActions
                submitLabel="Cambiar contraseña"
                isSubmitting={form.formState.isSubmitting}
              />
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" />
              Cuenta
            </CardTitle>
            <CardDescription>
              Datos de la cuenta con la que has iniciado sesión.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p>
              <span className="text-muted-foreground">Email: </span>
              {user?.email ?? "—"}
            </p>
            <p>
              <span className="text-muted-foreground">Zona horaria: </span>
              {user?.timezone ?? "America/Lima"}
            </p>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
