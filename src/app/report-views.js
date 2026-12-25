// The three ways a student report leaves the app: an in-app overlay, a print
// window for PDF export, and the choice dialog the toolbar button opens.

import { __ } from '../modules/i18n.js';
import { initDialog } from '../modules/ui-core.js';
import { getStudentStats } from '../modules/analytics.js';
import { localData, getCurrentUserSession } from '../modules/app-state.js';
import { buildReportHTML } from './report-html.js';

/** Build the overlay that shows the report inside the app. */
function reportOverlay(content) {
  const overlay = document.createElement('div');
  overlay.id = 'report-overlay';
  overlay.className =
    'fixed inset-0 bg-black bg-opacity-95 z-[100] flex items-center justify-center p-4';
  overlay.innerHTML = `
    <div class="card p-6 rounded-3xl max-w-2xl border-4 border-blue-400 bg-slate-900 text-white w-full max-h-[85vh] overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="report-modal-title">
      <div style="text-align:left;margin-bottom:8px">
        <button id="btn-close-report-overlay" class="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition btn-interactive">${__('reportClose')}</button>
        <button id="btn-print-report-overlay" class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition btn-interactive" style="margin-left:8px">🖨️ ${__('reportPdf')}</button>
      </div>
      <div id="report-content" style="direction:rtl;text-align:right">${content}</div>
    </div>`;
  return overlay;
}

function showReportOnPlatform() {
  const session = getCurrentUserSession();
  const name = session?.name || __('defaultStudentName');
  const content = buildReportHTML(name, getStudentStats(name, localData));
  const overlay = reportOverlay(content);
  document.body.appendChild(overlay);
  const closeReport = initDialog(overlay);
  document.getElementById('btn-close-report-overlay').addEventListener('click', closeReport);
  document.getElementById('btn-print-report-overlay').addEventListener('click', function () {
    exportReportAsPdf();
  });
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) {
      closeReport();
    }
  });
}

function exportReportAsPdf() {
  const session = getCurrentUserSession();
  const name = session?.name || __('defaultStudentName');
  const stats = getStudentStats(name, localData);
  const bodyContent = buildReportHTML(name, stats);

  const printWin = window.open('', '_blank', 'width=800,height=600');
  if (!printWin) {
    return;
  }

  printWin.document.write(`
    <!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>${__('reportTitle')}</title>
    <style>
      body { font-family: Arial, sans-serif; padding: 2rem; direction:rtl; text-align:right; }
      .report-stat { display:inline-block; margin:8px; padding:16px; background:#f3f4f6; border-radius:8px; text-align:center; }
      .report-stat-value { font-size:2rem; font-weight:bold; color:#1a56db; }
      @media print { body { padding:0; } }
    </style></head><body>${bodyContent}
    </body></html>
  `);
  printWin.document.close();
  // The report window inherits this page's CSP, which blocks inline scripts,
  // so print from here instead of an inline script tag in the written document.
  printWin.addEventListener('afterprint', () => printWin.close());
  printWin.print();
}

/** The dialog that asks where the report should go. */
function reportChoiceOverlay() {
  const overlay = document.createElement('div');
  overlay.id = 'report-choice-overlay';
  overlay.className =
    'fixed inset-0 bg-black bg-opacity-95 z-[100] flex items-center justify-center p-4';
  overlay.innerHTML = `
    <div class="card p-8 rounded-3xl max-w-md border-4 border-yellow-400 bg-slate-900 text-white w-full" role="dialog" aria-modal="true" aria-labelledby="report-choice-title">
      <h2 id="report-choice-title" class="text-2xl font-bold mb-6 text-center">${__('reportChooseOption')}</h2>
      <div class="flex flex-col gap-4">
        <button id="report-choice-pdf" class="flex items-center gap-4 p-4 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-lg font-bold transition btn-interactive">
          <span style="font-size:2rem">📄</span>
          <div style="text-align:right">
            <div>${__('reportPdf')}</div>
            <div style="font-size:14px;font-weight:normal;opacity:0.8">${__('reportPdfDesc')}</div>
          </div>
        </button>
        <button id="report-choice-platform" class="flex items-center gap-4 p-4 rounded-xl bg-green-700 hover:bg-green-600 text-white text-lg font-bold transition btn-interactive">
          <span style="font-size:2rem">🖥️</span>
          <div style="text-align:right">
            <div>${__('reportOnPlatform')}</div>
            <div style="font-size:14px;font-weight:normal;opacity:0.8">${__('reportOnPlatformDesc')}</div>
          </div>
        </button>
      </div>
      <div class="text-center mt-6">
        <button id="btn-close-report-choice" class="px-6 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition btn-interactive">${__('close')}</button>
      </div>
    </div>`;
  return overlay;
}

export function printStudentReport() {
  const overlay = reportChoiceOverlay();
  document.body.appendChild(overlay);
  const closeReportChoice = initDialog(overlay);
  document.getElementById('report-choice-pdf').addEventListener('click', function () {
    closeReportChoice();
    exportReportAsPdf();
  });
  document.getElementById('report-choice-platform').addEventListener('click', function () {
    closeReportChoice();
    showReportOnPlatform();
  });
  document.getElementById('btn-close-report-choice').addEventListener('click', closeReportChoice);
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) {
      closeReportChoice();
    }
  });
}
