export const CHROME_KEYS = [
  'heroTitle','heroSubtitle','homeTitle','homeMetaDescription','searchPlaceholder','privacyBadge',
  'dropzoneTitle','dropzoneSub','ctaChoose','sampleImage','samplePdf','languageLabel','navImageTools',
  'navPdfTools','footerTagline','privacyAudit','privacyArchitecture','offlineMode','footerImage',
  'footerOrganize','footerEdit','footerConvert','footerSecurity','allPdfTools','allImageTools',
  'studiosStayLocal','howToTitle','edgeCasesTitle','faqTitle','relatedTools','useCasePresets',
  'primaryWorkspaces','allTools','quickPresets','imageToolsLink','pdfToolsLink','pdfHubTitle',
  'pdfHubH1','pdfHubDescription','pdfHubLead','imageHubTitle','imageHubH1','imageHubDescription',
  'imageHubLead','continueIn','opening','cancel','selectPdf','selectImages','twoPdfsReady',
  'chooseAction','processedLocally','openFile','selectStudio','mergeIntoOne','compareSideBySide',
  'batchCompress','batchEncrypt','openingBackground','openingImageToPdf','openingPdfToImage',
  'openingMerge','unableToRoute','categoryImage','categoryPdf','sectionOrganize','sectionOptimize',
  'sectionEdit','sectionConvert','sectionScan','sectionSecurity','toolsCount','home','stepSelectTitle',
  'stepSelectBody','stepProcessTitle','stepProcessBody','stepExportTitle','stepExportBody',
  'edgePrivacyTitle','edgePrivacyBody','edgeQualityTitle','edgeQualityBody','qaFreeQ','qaFreeA',
  'qaUploadQ','qaUploadA','qaOfflineQ','qaOfflineA',
];

export function chromeFromRow(row) {
  if (row.length !== CHROME_KEYS.length) {
    throw new Error(`Chrome row length ${row.length} != ${CHROME_KEYS.length}`);
  }
  return Object.fromEntries(CHROME_KEYS.map((key, i) => [key, row[i]]));
}
