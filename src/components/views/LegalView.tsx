import React, { useState } from 'react';
import { FileText, Shield, Scale, ChevronRight } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { FitnessCard } from '@/components/ui/FitnessCard';
import { ScrollArea } from '@/components/ui/scroll-area';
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

export const LegalView: React.FC = () => {
  const [openDocument, setOpenDocument] = useState<LegalDocument>(null);

  return (
    <div className="min-h-screen bg-background pb-24 safe-area-inset">
      <Header title="Legal" showBack />

      <div className="px-4 py-4 space-y-4">
        <FitnessCard 
          variant="interactive"
          onClick={() => setOpenDocument('privacy')}
          className="animate-slide-up"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <Shield size={20} />
            </div>
            <div className="flex-1">
              <p className="font-medium text-foreground">Política de Privacidad</p>
              <p className="text-sm text-muted-foreground">Cómo protegemos tus datos</p>
            </div>
            <ChevronRight size={18} className="text-muted-foreground" />
          </div>
        </FitnessCard>

        <FitnessCard 
          variant="interactive"
          onClick={() => setOpenDocument('terms')}
          className="animate-slide-up stagger-1"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center text-muted-foreground">
              <Scale size={20} />
            </div>
            <div className="flex-1">
              <p className="font-medium text-foreground">Términos y Condiciones</p>
              <p className="text-sm text-muted-foreground">Condiciones de uso del servicio</p>
            </div>
            <ChevronRight size={18} className="text-muted-foreground" />
          </div>
        </FitnessCard>

        <FitnessCard className="animate-fade-in mt-6">
          <div className="flex items-center gap-4">
            <FileText size={20} className="text-muted-foreground" />
            <div>
              <p className="text-sm text-foreground">Bodestat v1.0.0</p>
              <p className="text-xs text-muted-foreground">© 2026 Bodestat Inc. Todos los derechos reservados.</p>
            </div>
          </div>
        </FitnessCard>
      </div>

      {/* Privacy Policy Dialog */}
      <Dialog open={openDocument === 'privacy'} onOpenChange={() => setOpenDocument(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] rounded-3xl mx-4 p-0">
          <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
            <DialogTitle>Política de Privacidad</DialogTitle>
          </DialogHeader>
          <ScrollArea className="h-[60vh] px-6 py-4">
            <div className="prose prose-sm dark:prose-invert max-w-none">
              {privacyPolicy.split('\n').map((line, i) => {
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
                if (line.startsWith('**') && line.endsWith('**')) {
                  return <p key={i} className="font-semibold text-foreground">{line.slice(2, -2)}</p>;
                }
                if (line.trim()) {
                  return <p key={i} className="text-muted-foreground mb-2">{line}</p>;
                }
                return null;
              })}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Terms & Conditions Dialog */}
      <Dialog open={openDocument === 'terms'} onOpenChange={() => setOpenDocument(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] rounded-3xl mx-4 p-0">
          <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
            <DialogTitle>Términos y Condiciones</DialogTitle>
          </DialogHeader>
          <ScrollArea className="h-[60vh] px-6 py-4">
            <div className="prose prose-sm dark:prose-invert max-w-none">
              {termsConditions.split('\n').map((line, i) => {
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
              })}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
};
