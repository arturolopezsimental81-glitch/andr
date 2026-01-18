import jsPDF from 'jspdf';

export const generateRequirementsPDF = () => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const maxWidth = pageWidth - margin * 2;
  let y = 20;

  const addTitle = (text: string, size: number = 16) => {
    doc.setFontSize(size);
    doc.setFont('helvetica', 'bold');
    doc.text(text, margin, y);
    y += size * 0.5;
  };

  const addSubtitle = (text: string) => {
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(text, margin, y);
    y += 7;
  };

  const addText = (text: string, indent: number = 0) => {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(text, maxWidth - indent);
    doc.text(lines, margin + indent, y);
    y += lines.length * 5;
  };

  const addBullet = (text: string, indent: number = 5) => {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(`• ${text}`, maxWidth - indent);
    doc.text(lines, margin + indent, y);
    y += lines.length * 5;
  };

  const checkNewPage = (neededSpace: number = 30) => {
    if (y > 270 - neededSpace) {
      doc.addPage();
      y = 20;
    }
  };

  // Title
  addTitle('DOCUMENTO DE REQUERIMIENTOS', 18);
  addTitle('Bodestat - Aplicación Fitness', 14);
  y += 5;
  addText(`Fecha: ${new Date().toLocaleDateString('es-ES')}`);
  addText('Versión: 1.0');
  y += 10;

  // Functional Requirements
  addSubtitle('1. REQUERIMIENTOS FUNCIONALES');
  y += 3;

  const functionalReqs = [
    { id: 'RF-01', title: 'Registro de Usuario', desc: 'El sistema debe permitir registro con email/contraseña y autenticación con Google' },
    { id: 'RF-02', title: 'Gestión de Perfil', desc: 'Los usuarios pueden editar datos personales (peso, altura, edad, objetivos fitness)' },
    { id: 'RF-03', title: 'Registro de Entrenamientos', desc: 'El sistema permite registrar ejercicios con series, repeticiones y peso' },
    { id: 'RF-04', title: 'Seguimiento de Progreso', desc: 'Visualización de estadísticas y gráficos de evolución temporal' },
    { id: 'RF-05', title: 'Programas de Entrenamiento IA', desc: 'Generación automática de planes personalizados mediante inteligencia artificial' },
    { id: 'RF-06', title: 'Body Scan', desc: 'Captura de fotos frontal y lateral para análisis corporal con IA' },
    { id: 'RF-07', title: 'Seguimiento Nutricional', desc: 'Registro de alimentos con escaneo de código de barras y cálculo de macros' },
    { id: 'RF-08', title: 'Coach IA', desc: 'Asistente virtual para consultas sobre entrenamiento y nutrición' },
    { id: 'RF-09', title: 'Sistema de Ranking', desc: 'Gamificación con puntos y clasificación entre usuarios' },
    { id: 'RF-10', title: 'Gestión de Suscripción', desc: 'Sistema de planes freemium con funcionalidades premium' },
  ];

  functionalReqs.forEach((req) => {
    checkNewPage();
    addText(`${req.id}: ${req.title}`, 0);
    addText(req.desc, 10);
    y += 2;
  });

  // Non-Functional Requirements
  y += 5;
  checkNewPage(40);
  addSubtitle('2. REQUERIMIENTOS NO FUNCIONALES');
  y += 3;

  const nonFunctionalReqs = [
    { id: 'RNF-01', title: 'Rendimiento', desc: 'Tiempo de respuesta < 2 segundos para operaciones comunes' },
    { id: 'RNF-02', title: 'Compatibilidad', desc: 'Responsive design optimizado para dispositivos móviles (iOS/Android)' },
    { id: 'RNF-03', title: 'Disponibilidad', desc: 'Uptime mínimo del 99.5% mensual' },
    { id: 'RNF-04', title: 'Seguridad', desc: 'Encriptación de datos sensibles y autenticación segura con JWT' },
    { id: 'RNF-05', title: 'Escalabilidad', desc: 'Arquitectura que soporte crecimiento de usuarios sin degradación' },
    { id: 'RNF-06', title: 'Usabilidad', desc: 'Interfaz intuitiva con máximo 3 clics para acciones principales' },
    { id: 'RNF-07', title: 'Accesibilidad', desc: 'Soporte para modo oscuro/claro y contraste adecuado' },
  ];

  nonFunctionalReqs.forEach((req) => {
    checkNewPage();
    addText(`${req.id}: ${req.title}`, 0);
    addText(req.desc, 10);
    y += 2;
  });

  // Business Requirements
  y += 5;
  checkNewPage(40);
  addSubtitle('3. REQUERIMIENTOS DE NEGOCIO');
  y += 3;

  const businessReqs = [
    { id: 'RN-01', title: 'Modelo Freemium', desc: 'Plan gratuito con funcionalidades básicas, plan premium con IA y análisis avanzado' },
    { id: 'RN-02', title: 'Roles de Usuario', desc: 'Usuario estándar, Usuario premium, Administrador' },
    { id: 'RN-03', title: 'Retención de Datos', desc: 'Historial de entrenamientos almacenado indefinidamente mientras la cuenta esté activa' },
    { id: 'RN-04', title: 'Privacidad', desc: 'Cumplimiento con regulaciones de protección de datos (GDPR)' },
    { id: 'RN-05', title: 'Monetización', desc: 'Suscripción mensual/anual para funcionalidades premium' },
  ];

  businessReqs.forEach((req) => {
    checkNewPage();
    addText(`${req.id}: ${req.title}`, 0);
    addText(req.desc, 10);
    y += 2;
  });

  // Use Cases
  y += 5;
  checkNewPage(50);
  addSubtitle('4. CASOS DE USO PRINCIPALES');
  y += 3;

  addText('CU-01: Registro de Nuevo Usuario', 0);
  addBullet('Actor: Usuario no registrado');
  addBullet('Flujo: Acceder app → Crear cuenta → Completar onboarding → Acceder dashboard');
  y += 3;

  checkNewPage();
  addText('CU-02: Sesión de Entrenamiento', 0);
  addBullet('Actor: Usuario registrado');
  addBullet('Flujo: Seleccionar programa → Iniciar sesión → Registrar series → Completar');
  y += 3;

  checkNewPage();
  addText('CU-03: Body Scan', 0);
  addBullet('Actor: Usuario premium');
  addBullet('Flujo: Acceder Body Scan → Capturar foto frontal → Capturar lateral → Recibir análisis IA');
  y += 5;

  // Validation Questions
  checkNewPage(60);
  addSubtitle('5. PREGUNTAS DE VALIDACIÓN');
  y += 3;

  addText('Preguntas Cerradas:', 0);
  addBullet('¿El usuario necesita sincronización con wearables? (Sí/No)');
  addBullet('¿Se requiere modo offline? (Sí/No)');
  addBullet('¿Es necesario soporte multiidioma? (Sí/No)');
  y += 3;

  checkNewPage();
  addText('Preguntas Abiertas:', 0);
  addBullet('¿Qué métricas son prioritarias para el usuario?');
  addBullet('¿Cómo prefieren recibir notificaciones de recordatorio?');
  addBullet('¿Qué integraciones externas serían valiosas?');
  y += 5;

  // Potential Improvements
  checkNewPage(40);
  addSubtitle('6. MEJORAS POTENCIALES (Roadmap)');
  y += 3;

  const improvements = [
    'Integración con Apple Health / Google Fit',
    'Funcionalidades sociales (compartir logros, desafíos grupales)',
    'Planes de nutrición generados por IA',
    'Modo offline con sincronización',
    'Notificaciones push personalizadas',
    'Exportación de datos en formato CSV/PDF',
  ];

  improvements.forEach((imp) => {
    checkNewPage();
    addBullet(imp);
  });

  // Footer
  y += 10;
  checkNewPage();
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.text('Documento generado automáticamente por Bodestat', margin, y);

  // Save
  doc.save('Bodestat_Requerimientos.pdf');
};
