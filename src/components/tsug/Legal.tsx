import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

const H = ({ children }: { children: ReactNode }) => <h3 className="mt-5 font-semibold text-foreground">{children}</h3>;

export function TermsText() {
  return (
    <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
      <p>Última actualización: noviembre de 2026. Al crear una cuenta o usar TsuGWeb aceptas estos Términos.</p>
      <H>1. Qué es TsuGWeb</H>
      <p>TsuGWeb es una red social pública dedicada exclusivamente a la cultura otaku: anime, manga, fanarts, cosplay, VTubers, figuras y gaming.</p>
      <H>2. Tu cuenta</H>
      <p>Debes dar datos veraces, proteger tu contraseña y ser responsable de la actividad de tu cuenta. Solo puedes editar tu propio perfil. Debes tener la edad mínima exigida en tu país para usar redes sociales.</p>
      <H>3. Contenido permitido</H>
      <p>Solo se permite contenido relacionado con la cultura otaku. Las publicaciones ajenas a estos temas se bloquean automáticamente. Está prohibido el contenido ilegal, el acoso, el odio, el spam, el contenido sexual explícito y la suplantación de identidad.</p>
      <H>4. Derechos de autor</H>
      <p>Publica solo contenido que te pertenezca o que tengas derecho a compartir, y da crédito a los artistas originales. Conservas los derechos de tu contenido y nos das permiso para mostrarlo dentro de TsuGWeb.</p>
      <H>5. TsuG verify</H>
      <p>El sello TsuG verify lo otorga el equipo de TsuGWeb a su criterio y puede retirarse si se incumplen estas normas.</p>
      <H>6. Moderación</H>
      <p>Podemos eliminar contenido o suspender cuentas que incumplan estos Términos.</p>
      <H>7. Cambios</H>
      <p>Podemos actualizar estos Términos; te avisaremos de los cambios importantes dentro de la plataforma.</p>
    </div>
  );
}

export function PrivacyText() {
  return (
    <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
      <p>Última actualización: noviembre de 2026.</p>
      <H>1. Datos que recopilamos</H>
      <p>Tu correo electrónico, nombre, @usuario, avatar, banner, bio y tags otaku; las publicaciones, comentarios, likes, reposts, guardados y seguidores que generes; y, si solicitas TsuG verify, los datos del formulario.</p>
      <H>2. Para qué los usamos</H>
      <p>Para crear y mostrar tu perfil, hacer funcionar la red social, revisar automáticamente que las publicaciones sean de temática otaku, evaluar solicitudes de verificación y mantener la seguridad de la plataforma.</p>
      <H>3. Qué es público</H>
      <p>Tu perfil, publicaciones, comentarios y seguidores son públicos. Tu correo, tus guardados y tus solicitudes de verificación no son públicos.</p>
      <H>4. Proveedores</H>
      <p>Usamos servicios de alojamiento, base de datos e inteligencia artificial (para el filtro de contenido) que procesan los datos en nuestro nombre. Si entras con Google, Google comparte con nosotros tu nombre y correo.</p>
      <H>5. Cookies y almacenamiento</H>
      <p>Guardamos tu sesión en tu navegador para mantenerte conectado. Nuestro proveedor de alojamiento usa una cookie estrictamente necesaria que no contiene información sobre ti.</p>
      <H>6. Tus derechos</H>
      <p>Puedes editar tu perfil cuando quieras y solicitar el acceso o la eliminación de tus datos contactando al equipo de TsuGWeb (@tsugweb).</p>
    </div>
  );
}

export function LegalLink({ kind, children }: { kind: "terms" | "privacy"; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="text-primary underline-offset-2 hover:underline">{children}</button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85dvh] max-w-lg overflow-y-auto border-border bg-background">
          <DialogTitle className="font-display">{kind === "terms" ? "Términos y Condiciones" : "Política de Privacidad"}</DialogTitle>
          {kind === "terms" ? <TermsText /> : <PrivacyText />}
        </DialogContent>
      </Dialog>
    </>
  );
}

export const LEGAL_REQUIRED_ERROR = "Debes aceptar los Términos y Condiciones y la Política de Privacidad para crear tu cuenta.";
