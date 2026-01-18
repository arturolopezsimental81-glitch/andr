import React, { useState } from 'react';
import { Mail, Lock, User, ArrowRight, Loader2, Shield, Scale, ExternalLink, Check, KeyRound, Eye, EyeOff } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { BodestatLogo } from '@/components/ui/BodestatLogo';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
// Google Sign In removed - use email/password only
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

type LegalDocument = 'privacy' | 'terms' | null;

const privacyPolicy = `
# Política de Privacidad de Bodestat

**Última actualización: Enero 2026**

## 1. Información que Recopilamos

### 1.1 Información Personal
Recopilamos información que nos proporcionas directamente, incluyendo:
- Nombre y dirección de correo electrónico
- Datos físicos (edad, peso, altura)
- Información sobre tus objetivos de fitness
- Fotos corporales para análisis de Body Scan

### 1.2 Información de Uso
Recopilamos automáticamente información sobre cómo usas la aplicación:
- Registros de entrenamiento y progreso
- Registros de nutrición
- Preferencias y configuración de la aplicación

## 2. Cómo Usamos tu Información

Utilizamos la información recopilada para:
- Proporcionar y mejorar nuestros servicios
- Personalizar tu experiencia de entrenamiento
- Generar análisis y recomendaciones personalizadas
- Comunicarnos contigo sobre actualizaciones y novedades

## 3. Almacenamiento y Seguridad

- Tus datos se almacenan de forma segura utilizando cifrado estándar de la industria
- Implementamos medidas de seguridad técnicas y organizativas apropiadas
- Los datos de Body Scan se procesan de forma anónima

## 4. Compartir Información

No vendemos ni compartimos tu información personal con terceros para fines de marketing. Podemos compartir datos con:
- Proveedores de servicios que nos ayudan a operar la aplicación
- Cuando sea requerido por ley

## 5. Tus Derechos

Tienes derecho a:
- Acceder a tus datos personales
- Corregir datos inexactos
- Solicitar la eliminación de tus datos
- Exportar tus datos en formato portable
- Retirar tu consentimiento en cualquier momento

## 6. Retención de Datos

Mantenemos tus datos mientras tu cuenta esté activa. Si eliminas tu cuenta, borraremos tus datos dentro de 30 días.

## 7. Cookies y Tecnologías Similares

Utilizamos tecnologías de almacenamiento local para mejorar tu experiencia y recordar tus preferencias.

## 8. Menores de Edad

La aplicación no está dirigida a menores de 16 años. No recopilamos intencionalmente información de menores.

## 9. Cambios en esta Política

Podemos actualizar esta política periódicamente. Te notificaremos sobre cambios significativos.

## 10. Contacto

Para preguntas sobre privacidad, contáctanos en: privacidad@bodestat.com
`;

const termsConditions = `
# Términos y Condiciones de Bodestat

**Última actualización: Enero 2026**

## 1. Aceptación de los Términos

Al descargar, instalar o usar Bodestat, aceptas estos términos y condiciones. Si no estás de acuerdo, no uses la aplicación.

## 2. Descripción del Servicio

Bodestat es una aplicación de fitness que proporciona:
- Seguimiento de entrenamientos
- Registro de nutrición
- Análisis corporal mediante escaneo
- Coaching personalizado con inteligencia artificial
- Sistema de ranking y progreso

## 3. Uso Aceptable

Te comprometes a:
- Proporcionar información precisa y actualizada
- Usar la aplicación solo para fines personales de fitness
- No intentar acceder a sistemas o datos no autorizados
- No usar la aplicación para fines ilegales

## 4. Cuenta de Usuario

- Eres responsable de mantener la confidencialidad de tu cuenta
- Debes notificarnos inmediatamente sobre cualquier uso no autorizado
- Podemos suspender cuentas que violen estos términos

## 5. Suscripciones y Pagos

### 5.1 Plan Gratuito
- Acceso a funciones básicas de entrenamiento y nutrición

### 5.2 Plan Premium
- Acceso completo a Body Scan avanzado
- AI Coach sin límites
- Análisis detallados y estadísticas avanzadas
- Los pagos se procesan a través de la tienda de aplicaciones correspondiente
- Las suscripciones se renuevan automáticamente

## 6. Descargo de Responsabilidad de Salud

⚠️ **IMPORTANTE:**
- Bodestat no proporciona asesoramiento médico
- Consulta a un profesional de la salud antes de comenzar cualquier programa de ejercicios
- Los análisis de Body Scan son estimaciones y no reemplazan evaluaciones médicas
- Las recomendaciones del AI Coach son orientativas

## 7. Propiedad Intelectual

- Bodestat y todo su contenido son propiedad de Bodestat Inc.
- No puedes copiar, modificar o distribuir nuestro contenido sin autorización
- El contenido que creas (rutinas, registros) sigue siendo tuyo

## 8. Limitación de Responsabilidad

Bodestat se proporciona "tal cual". No garantizamos:
- Resultados específicos de fitness o salud
- Disponibilidad ininterrumpida del servicio
- Precisión de las estimaciones del Body Scan

## 9. Indemnización

Aceptas indemnizarnos por cualquier reclamo derivado de tu uso de la aplicación o violación de estos términos.

## 10. Modificaciones

Podemos modificar estos términos en cualquier momento. El uso continuado después de los cambios constituye aceptación.

## 11. Terminación

- Puedes cancelar tu cuenta en cualquier momento
- Podemos terminar tu acceso si violas estos términos
- Tras la terminación, perderás acceso a tu cuenta y datos

## 12. Ley Aplicable

Estos términos se rigen por las leyes de España. Cualquier disputa se resolverá en los tribunales de Madrid.

## 13. Contacto

Para consultas sobre estos términos: legal@bodestat.com

---

**Al usar Bodestat, confirmas que has leído, entendido y aceptado estos términos y condiciones.**
`;

export const AuthView: React.FC = () => {
  const { login, signup } = useApp();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  
  // Legal acceptance states
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [hasReadPrivacy, setHasReadPrivacy] = useState(false);
  const [hasReadTerms, setHasReadTerms] = useState(false);
  const [openDocument, setOpenDocument] = useState<LegalDocument>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Password validation
  const passwordValidation = {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSymbol: /[!@#$%^&*(),.?":{}|<>_\-+=\[\]\\\/`~]/.test(password),
  };
  
  const isPasswordValid = Object.values(passwordValidation).every(Boolean);
  const showPasswordHints = !isLogin && password.length > 0;

  const canCreateAccount = !isLogin && acceptPrivacy && acceptTerms && hasReadPrivacy && hasReadTerms && isPasswordValid;

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail) {
      toast.error('Ingresa tu correo electrónico');
      return;
    }
    
    setResetLoading(true);
    try {
      const response = await supabase.functions.invoke('send-reset-password', {
        body: {
          email: resetEmail,
          redirectUrl: `${window.location.origin}/reset-password`,
        },
      });
      
      if (response.error) throw response.error;
      
      toast.success('Te hemos enviado un correo para restablecer tu contraseña');
      setShowResetPassword(false);
      setResetEmail('');
    } catch (err: any) {
      console.error('Reset password error:', err);
      toast.error(err.message || 'Error al enviar el correo de recuperación');
    } finally {
      setResetLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isLogin && !canCreateAccount) {
      setError('Debes leer y aceptar las políticas de privacidad y los términos y condiciones');
      return;
    }
    
    setLoading(true);
    setError('');

    try {
      if (isLogin) {
        const result = await login(email, password);
        if (!result.ok) {
          setError(result.error || 'Error al iniciar sesión');
        }
      } else {
        const result = await signup(email, password, name);
        if (!result.ok) {
          setError(result.error || 'Error al crear la cuenta');
        }
      }
    } catch (err: any) {
      console.error('Auth error:', err);
      setError(err.message || 'Error al procesar. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseDocument = (doc: LegalDocument) => {
    if (doc === 'privacy') {
      setHasReadPrivacy(true);
    } else if (doc === 'terms') {
      setHasReadTerms(true);
    }
    setOpenDocument(null);
  };

  const renderLegalContent = (content: string) => {
    return content.split('\n').map((line, i) => {
      if (line.startsWith('# ')) {
        return <h1 key={i} className="text-xl font-bold mt-4 mb-2">{line.slice(2)}</h1>;
      }
      if (line.startsWith('## ')) {
        return <h2 key={i} className="text-lg font-semibold mt-4 mb-2 text-primary">{line.slice(3)}</h2>;
      }
      if (line.startsWith('### ')) {
        return <h3 key={i} className="text-base font-medium mt-3 mb-1">{line.slice(4)}</h3>;
      }
      if (line.startsWith('- ')) {
        return <li key={i} className="text-muted-foreground ml-4">{line.slice(2)}</li>;
      }
      if (line.startsWith('⚠️')) {
        return <p key={i} className="font-semibold text-amber-500">{line}</p>;
      }
      if (line.startsWith('**') && line.endsWith('**')) {
        return <p key={i} className="font-semibold text-foreground">{line.slice(2, -2)}</p>;
      }
      if (line.startsWith('---')) {
        return <hr key={i} className="my-4 border-border" />;
      }
      if (line.trim()) {
        return <p key={i} className="text-muted-foreground mb-2">{line}</p>;
      }
      return null;
    });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col safe-area-inset">
      {/* Hero Section */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 animate-fade-in">
        {/* Bodestat Logo */}
        <div className="mb-8">
          <BodestatLogo size="xl" showText />
        </div>
        
        <p className="text-muted-foreground text-center mb-8">
          Tu compañero de fitness personal
        </p>

        {/* Auth Toggle */}
        <div className="w-full max-w-sm mb-6">
          <div className="flex bg-secondary rounded-2xl p-1">
            <button
              onClick={() => setIsLogin(true)}
              className={cn(
                "flex-1 py-2.5 rounded-xl text-sm font-medium transition-all",
                isLogin ? "bg-card shadow-soft text-foreground" : "text-muted-foreground"
              )}
            >
              Iniciar Sesión
            </button>
            <button
              onClick={() => setIsLogin(false)}
              className={cn(
                "flex-1 py-2.5 rounded-xl text-sm font-medium transition-all",
                !isLogin ? "bg-card shadow-soft text-foreground" : "text-muted-foreground"
              )}
            >
              Registrarse
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 animate-slide-up">
          {!isLogin && (
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
              <Input
                type="text"
                placeholder="Tu nombre"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="pl-12 h-12 rounded-2xl bg-card border-border"
                required={!isLogin}
              />
            </div>
          )}
          
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
            <Input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="pl-12 h-12 rounded-2xl bg-card border-border"
              required
            />
          </div>
          
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
            <Input
              type={showPassword ? "text" : "password"}
              placeholder="Contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isLogin ? "current-password" : "new-password"}
              className="pl-12 pr-12 h-12 rounded-2xl bg-card border-border"
              required
              minLength={8}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          {/* Password Requirements - Only show on signup when typing */}
          {showPasswordHints && (
            <div className="bg-card/50 rounded-xl p-3 border border-border space-y-1.5">
              <p className="text-xs text-muted-foreground font-medium mb-2">Requisitos de contraseña:</p>
              <div className="grid grid-cols-2 gap-1.5">
                <div className={cn("flex items-center gap-1.5 text-xs", passwordValidation.minLength ? "text-green-500" : "text-muted-foreground")}>
                  {passwordValidation.minLength ? <Check size={12} /> : <div className="w-3 h-3 rounded-full border border-current" />}
                  <span>8+ caracteres</span>
                </div>
                <div className={cn("flex items-center gap-1.5 text-xs", passwordValidation.hasUppercase ? "text-green-500" : "text-muted-foreground")}>
                  {passwordValidation.hasUppercase ? <Check size={12} /> : <div className="w-3 h-3 rounded-full border border-current" />}
                  <span>Mayúscula (A-Z)</span>
                </div>
                <div className={cn("flex items-center gap-1.5 text-xs", passwordValidation.hasLowercase ? "text-green-500" : "text-muted-foreground")}>
                  {passwordValidation.hasLowercase ? <Check size={12} /> : <div className="w-3 h-3 rounded-full border border-current" />}
                  <span>Minúscula (a-z)</span>
                </div>
                <div className={cn("flex items-center gap-1.5 text-xs", passwordValidation.hasNumber ? "text-green-500" : "text-muted-foreground")}>
                  {passwordValidation.hasNumber ? <Check size={12} /> : <div className="w-3 h-3 rounded-full border border-current" />}
                  <span>Número (0-9)</span>
                </div>
                <div className={cn("flex items-center gap-1.5 text-xs col-span-2", passwordValidation.hasSymbol ? "text-green-500" : "text-muted-foreground")}>
                  {passwordValidation.hasSymbol ? <Check size={12} /> : <div className="w-3 h-3 rounded-full border border-current" />}
                  <span>Símbolo (!@#$%^&*)</span>
                </div>
              </div>
            </div>
          )}

          {/* Forgot Password Link - Only show on login */}
          {isLogin && (
            <button
              type="button"
              onClick={() => setShowResetPassword(true)}
              className="text-sm text-primary hover:text-primary/80 transition-colors text-right w-full"
            >
              ¿Olvidaste tu contraseña?
            </button>
          )}
          {/* Legal Checkboxes - Only show on signup */}
          {!isLogin && (
            <div className="space-y-3 pt-2">
              {/* Privacy Policy */}
              <div className="bg-card rounded-xl p-3 border border-border">
                <div className="flex items-start gap-3">
                  <Checkbox 
                    id="privacy" 
                    checked={acceptPrivacy}
                    onCheckedChange={(checked) => setAcceptPrivacy(checked as boolean)}
                    className="mt-0.5"
                  />
                  <div className="flex-1">
                    <label htmlFor="privacy" className="text-sm text-foreground cursor-pointer">
                      Acepto la <span className="text-primary font-medium">Política de Privacidad</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setOpenDocument('privacy')}
                      className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground hover:text-primary transition-colors"
                    >
                      <Shield size={12} />
                      <span>Leer política de privacidad</span>
                      <ExternalLink size={10} />
                    </button>
                    {hasReadPrivacy && (
                      <div className="flex items-center gap-1 mt-1 text-xs text-green-500">
                        <Check size={12} />
                        <span>Leído</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Terms & Conditions */}
              <div className="bg-card rounded-xl p-3 border border-border">
                <div className="flex items-start gap-3">
                  <Checkbox 
                    id="terms" 
                    checked={acceptTerms}
                    onCheckedChange={(checked) => setAcceptTerms(checked as boolean)}
                    className="mt-0.5"
                  />
                  <div className="flex-1">
                    <label htmlFor="terms" className="text-sm text-foreground cursor-pointer">
                      Acepto los <span className="text-primary font-medium">Términos y Condiciones</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setOpenDocument('terms')}
                      className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground hover:text-primary transition-colors"
                    >
                      <Scale size={12} />
                      <span>Leer términos y condiciones</span>
                      <ExternalLink size={10} />
                    </button>
                    {hasReadTerms && (
                      <div className="flex items-center gap-1 mt-1 text-xs text-green-500">
                        <Check size={12} />
                        <span>Leído</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Validation message */}
              {(!hasReadPrivacy || !hasReadTerms) && (acceptPrivacy || acceptTerms) && (
                <p className="text-xs text-amber-500 text-center">
                  Debes leer ambos documentos antes de crear tu cuenta
                </p>
              )}
            </div>
          )}

          {error && (
            <p className="text-destructive text-sm text-center">{error}</p>
          )}

          <Button 
            type="submit" 
            className="w-full h-12 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-base"
            disabled={loading || (!isLogin && !canCreateAccount)}
          >
            {loading ? (
              <Loader2 className="animate-spin" size={20} />
            ) : (
              <>
                {isLogin ? 'Entrar' : 'Crear cuenta'}
                <ArrowRight className="ml-2" size={20} />
              </>
            )}
          </Button>

        </form>
      </div>

      {/* Bottom decoration */}
      <div className="h-32 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-t from-primary/10 to-transparent" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-primary/20 rounded-full blur-3xl" />
      </div>

      {/* Privacy Policy Dialog */}
      <Dialog open={openDocument === 'privacy'} onOpenChange={() => handleCloseDocument('privacy')}>
        <DialogContent className="max-w-lg max-h-[85vh] rounded-3xl mx-4 p-0">
          <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
            <DialogTitle className="flex items-center gap-2">
              <Shield className="text-primary" size={20} />
              Política de Privacidad
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="h-[60vh] px-6 py-4">
            <div className="prose prose-sm dark:prose-invert max-w-none">
              {renderLegalContent(privacyPolicy)}
            </div>
          </ScrollArea>
          <div className="px-6 py-4 border-t border-border">
            <Button 
              onClick={() => handleCloseDocument('privacy')} 
              className="w-full"
            >
              <Check className="mr-2" size={16} />
              He leído la política de privacidad
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Terms & Conditions Dialog */}
      <Dialog open={openDocument === 'terms'} onOpenChange={() => handleCloseDocument('terms')}>
        <DialogContent className="max-w-lg max-h-[85vh] rounded-3xl mx-4 p-0">
          <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
            <DialogTitle className="flex items-center gap-2">
              <Scale className="text-primary" size={20} />
              Términos y Condiciones
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="h-[60vh] px-6 py-4">
            <div className="prose prose-sm dark:prose-invert max-w-none">
              {renderLegalContent(termsConditions)}
            </div>
          </ScrollArea>
          <div className="px-6 py-4 border-t border-border">
            <Button 
              onClick={() => handleCloseDocument('terms')} 
              className="w-full"
            >
              <Check className="mr-2" size={16} />
              He leído los términos y condiciones
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={showResetPassword} onOpenChange={setShowResetPassword}>
        <DialogContent className="max-w-sm rounded-3xl mx-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="text-primary" size={20} />
              Recuperar Contraseña
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleResetPassword} className="space-y-4 pt-2">
            <p className="text-sm text-muted-foreground">
              Ingresa tu correo electrónico y te enviaremos un enlace para restablecer tu contraseña.
            </p>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
              <Input
                type="email"
                placeholder="tu@email.com"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                className="pl-12 h-12 rounded-2xl bg-card border-border"
                required
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowResetPassword(false)}
                className="flex-1"
                disabled={resetLoading}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                className="flex-1"
                disabled={resetLoading}
              >
                {resetLoading ? (
                  <Loader2 className="animate-spin" size={20} />
                ) : (
                  'Enviar enlace'
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
