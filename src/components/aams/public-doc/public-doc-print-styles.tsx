'use client';

export function PublicDocPrintStyles() {
  return (
    <style jsx global>{`
      @media print {
        @page {
          size: A4 portrait;
          margin: 0mm !important;
        }
        * {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
          color-adjust: exact !important;
          box-sizing: border-box !important;
        }
        html,
        body {
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          width: 210mm !important;
          height: 100% !important;
          max-height: 297mm !important;
          overflow: hidden !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .public-doc-wrapper {
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          min-height: 0 !important;
          height: 100% !important;
          max-height: 297mm !important;
          overflow: hidden !important;
        }
        header,
        aside,
        nav,
        .no-print {
          display: none !important;
        }
        #public-printable-doc {
          border: none !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          margin: 0 auto !important;
          padding: 0 !important;
          width: 210mm !important;
          max-width: 210mm !important;
          height: 296mm !important;
          max-height: 296mm !important;
          min-height: 296mm !important;
          display: flex !important;
          flex-direction: column !important;
          justify-content: space-between !important;
          box-sizing: border-box !important;
          page-break-after: avoid !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
          break-after: avoid !important;
          overflow: hidden !important;
        }
      }
    `}</style>
  );
}
