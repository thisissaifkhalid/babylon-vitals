import { $ } from '../dom.js';

/** Modal showing the flight-surgeon report, with send and copy. */
export function createReportDialog({ actions, toast }) {
  const dialog = $('#report-dialog');
  const text = $('#report-text');

  $('#report-close').addEventListener('click', () => dialog.close());
  $('#report-send').addEventListener('click', () => {
    dialog.close();
    actions.sendReport();
  });
  $('#report-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text.textContent);
      toast('Report copied');
    } catch {
      const range = document.createRange();
      range.selectNodeContents(text);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      toast('Text selected: press Ctrl+C to copy');
    }
  });

  return {
    open(reportText) {
      text.textContent = reportText;
      dialog.showModal();
    },
  };
}
