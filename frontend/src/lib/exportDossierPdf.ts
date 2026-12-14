import type { AdminDossier } from './adminData';

type PdfExportOverrides = {
  status?: string;
  stateFilingNumber?: string;
  assignedEin?: string;
  internalNotes?: string;
  ssnOrItin?: string;
  companyAddress?: string;
  companyCityStateZip?: string;
  members?: AdminDossier['members'];
};

export async function exportDossierToPdf(
  dossier: AdminDossier,
  overrides?: PdfExportOverrides
): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 18;
    }
  };

  const addSectionHeader = (title: string) => {
    ensureSpace(14);
    y += 3;
    doc.setFillColor(0, 35, 48); // #002330
    doc.roundedRect(margin, y, contentWidth, 8, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(255, 255, 255);
    doc.text(title, margin + 3.5, y + 5.5);
    y += 12;
  };

  const addField = (label: string, value?: string | number | boolean | null) => {
    const strVal =
      value === undefined || value === null || value === ''
        ? 'N/A'
        : typeof value === 'boolean'
          ? value
            ? 'Sí'
            : 'No'
          : String(value);

    const labelWidth = 58;
    const valWidth = contentWidth - labelWidth - 4;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const valLines: string[] = doc.splitTextToSize(strVal, valWidth);
    const lineHeight = 4.6;
    const rowHeight = Math.max(valLines.length * lineHeight, 5.5) + 1.5;

    ensureSpace(rowHeight + 2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105); // #475569
    const labelLines: string[] = doc.splitTextToSize(label, labelWidth);
    doc.text(labelLines, margin + 1, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42); // #0f172a
    doc.text(valLines, margin + labelWidth + 3, y);

    y += Math.max(labelLines.length * lineHeight, rowHeight);
  };

  // --- ENCABEZADO DEL DOCUMENTO ---
  doc.setFillColor(0, 35, 48);
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text('CAMIKK HOLDINGS LLC', margin, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text('Expediente Completo de Constitución LLC', margin, 17);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(245, 158, 11); // #f59e0b
  doc.text(dossier.submissionNumber || dossier.id, pageWidth - margin, 11, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Generado: ${new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'short', day: 'numeric' })}`,
    pageWidth - margin,
    17,
    { align: 'right' }
  );

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text(dossier.company?.name || 'Sin nombre', margin, 24);

  y = 35;

  // --- RESUMEN GENERAL & CONTROL ---
  addSectionHeader('Resumen de Control y Registro Oficial');
  addField('Estado del Trámite', overrides?.status || dossier.status);
  addField('Estado de Registro (USA)', dossier.company?.state);
  addField('N° de Registro Estatal', overrides?.stateFilingNumber ?? dossier.stateFilingNumber);
  addField('EIN Asignado por IRS', overrides?.assignedEin ?? dossier.assignedEin);
  addField('Monto Pagado', `$${dossier.totalAmount || 0}.00 USD`);
  addField(
    'Renovación Registered Office',
    dossier.autoRenewRegisteredOffice ? 'Activada ($127/año)' : 'No activada (Manual)'
  );
  addField('Solicitante Principal', dossier.client?.fullName);
  addField('Correo del Solicitante', dossier.client?.email);
  addField('Teléfono del Solicitante', dossier.client?.phone);
  addField('Fecha de Creación', dossier.createdAt);
  if (overrides?.internalNotes ?? dossier.internalNotes) {
    addField('Notas Internas', overrides?.internalNotes ?? dossier.internalNotes);
  }

  // --- A. COMPAÑÍA ---
  addSectionHeader('A. Información de la Compañía');
  addField('Nombre Principal', dossier.company?.name);
  addField('Segunda Opción', dossier.company?.secondChoice);
  addField('Tercera Opción', dossier.company?.thirdChoice);
  addField('Estado de Registro', dossier.company?.state);
  addField('Fecha Estimada de Inicio', dossier.company?.startDate);
  addField('Actividad / Giro', dossier.company?.activity);
  addField('Descripción de Servicios', dossier.company?.description);
  addField('Dirección Principal', overrides?.companyAddress ?? dossier.company?.address);
  addField('Ciudad / Estado / ZIP', overrides?.companyCityStateZip ?? dossier.company?.cityStateZip);
  addField('Teléfono del Negocio', dossier.company?.phone);
  addField('Email del Negocio', dossier.company?.email);
  addField('Sitio Web', dossier.company?.website);

  // --- B. ESTRUCTURA ---
  addSectionHeader('B. Estructura y Administración');
  addField('Cantidad Total de Miembros', dossier.structure?.totalMembers);
  addField('Tipo de Gestión', dossier.structure?.managementType);
  addField('Autoridad para Firmar', dossier.structure?.signingAuthority);
  addField('¿Managers No Propietarios?', dossier.structure?.hasNonOwnerManagers);
  if (dossier.structure?.managerNames) {
    addField('Nombres de Managers', dossier.structure.managerNames);
  }

  // --- C. MIEMBROS ---
  const membersList = overrides?.members && overrides.members.length > 0 ? overrides.members : dossier.members || [];
  addSectionHeader(`C. Miembros / Propietarios (${membersList.length})`);
  if (membersList.length === 0) {
    addField('Miembros', 'Sin miembros registrados');
  } else {
    membersList.forEach((m: any, idx: number) => {
      ensureSpace(26);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(164, 74, 31); // #a44a1f
      doc.text(`Miembro #${idx + 1}: ${m.fullName || 'Sin nombre'} (${m.ownershipPercentage ?? 0}%)`, margin + 1, y);
      y += 5;
      addField('Cargo o Función', m.roleOrTitle || m.title);
      addField('Porcentaje de Propiedad', `${m.ownershipPercentage ?? 0}%`);
      addField('Dirección Residencial', m.address);
      addField('Ciudad / Estado / ZIP', m.cityStateZip);
      addField('Correo Electrónico', m.email);
      addField('Teléfono', m.phone);
      addField('Capital Inicial Aportado', m.initialCapital);
      y += 2;
    });
  }

  // --- D. EIN / IRS ---
  addSectionHeader('D. Información para EIN / IRS');
  addField('Responsable ante el IRS', dossier.ein?.responsiblePartyName);
  addField('SSN o ITIN', overrides?.ssnOrItin ?? dossier.ein?.ssnOrItin ?? 'No aplica');
  addField('Dirección del Responsable', dossier.ein?.responsiblePartyAddress);
  addField('¿Empleados en próx. 12 meses?', dossier.ein?.hasEmployeesNext12Months);
  addField('Estimado de Empleados', dossier.ein?.estimatedEmployeesCount || '0');
  addField('Fecha Inicio Salarios', dossier.ein?.firstWageDate);
  addField('Cierre Año Fiscal', dossier.ein?.fiscalYearEndMonth || 'Diciembre');
  addField('Actividad para fines IRS', dossier.ein?.irsActivity);
  addField('¿Solicitó EIN anteriormente?', dossier.ein?.previouslyApplied);

  // --- E. OPERATING AGREEMENT ---
  addSectionHeader('E. Operating Agreement');
  addField('Distribución Ganancias/Pérdidas', dossier.operatingAgreement?.profitLossDistribution);
  addField('¿Distribución Proporcional?', dossier.operatingAgreement?.isDistributionProportional);
  if (dossier.operatingAgreement?.agreedDistributionExplanation) {
    addField('Explicación de Distribución', dossier.operatingAgreement.agreedDistributionExplanation);
  }
  addField('Toma de Decisiones', dossier.operatingAgreement?.decisionMaking);
  addField('Retiro o Venta de Participación', dossier.operatingAgreement?.memberWithdrawalTerms);
  if (dossier.operatingAgreement?.specialAgreements) {
    addField('Acuerdos Especiales', dossier.operatingAgreement.specialAgreements);
  }

  // --- F. REGISTERED OFFICE ---
  addSectionHeader('F. Registered Office y Correspondencia');
  addField(
    'Servicio Registered Office',
    dossier.registeredOffice?.confirmedService ? 'Confirmado (Incluido 1er año)' : 'No confirmado'
  );
  addField('Contacto Principal', dossier.registeredOffice?.primaryContactPerson || dossier.client?.fullName);
  addField(
    'Dirección de Correspondencia',
    dossier.registeredOffice?.preferredMailingAddress || 'Dirección de la compañía en Allentown, PA'
  );

  // --- G. DOCUMENTOS ---
  const docs = dossier.documents || [];
  addSectionHeader(`G. Documentos Adjuntos (${docs.length})`);
  if (docs.length === 0) {
    addField('Documentos', 'No se han adjuntado documentos aún.');
  } else {
    docs.forEach((d, idx) => {
      const sizeStr = d.sizeBytes ? ` (${Math.round(d.sizeBytes / 1024)} KB)` : '';
      addField(`Archivo #${idx + 1} (${d.type})`, `${d.originalName}${sizeStr}`);
    });
  }

  // --- H. CERTIFICACIONES ---
  addSectionHeader('H. Certificaciones y Firma Electrónica');
  addField('Firma Electrónica Registrada', dossier.certifications?.electronicSignature || dossier.client?.fullName);
  addField('Fecha de Firma', dossier.certifications?.signedDate || dossier.createdAt);

  // --- PIE DE PÁGINA EN TODAS LAS PÁGINAS ---
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `CAMIKK Holdings LLC • ${dossier.submissionNumber || dossier.id} • Página ${i} de ${totalPages}`,
      pageWidth / 2,
      pageHeight - 8,
      { align: 'center' }
    );
  }

  const safeCompany = (dossier.company?.name || 'Expediente')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const safeNum = (dossier.submissionNumber || dossier.id || '').replace(/[^a-zA-Z0-9_-]+/g, '_');
  const filename = `${safeNum ? `${safeNum}_` : ''}${safeCompany}.pdf`;

  doc.save(filename);
}
