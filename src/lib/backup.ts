import JSZip from 'jszip';
import type { FrameTemplate } from '../types/template';
import { saveBlob, safeFileName } from './export';

/** Bundle saved templates as a zip of JSON files (one per template) and save/share it. */
export async function exportTemplatesZip(templates: FrameTemplate[]): Promise<string> {
  if (templates.length === 0) throw new Error('No saved templates to export.');
  const zip = new JSZip();
  const folder = zip.folder('frame-studio-templates');
  const used = new Map<string, number>();

  for (const tpl of templates) {
    const base = safeFileName(tpl.id || tpl.name);
    const count = (used.get(base) ?? 0) + 1;
    used.set(base, count);
    const file = count === 1 ? `${base}.json` : `${base}-${count}.json`;
    folder?.file(file, JSON.stringify(tpl, null, 2));
  }
  folder?.file(
    'README.txt',
    [
      'Frame Studio templates',
      '======================',
      '',
      'Each .json file is one FrameTemplate. Keep the schema and edit values in any text editor.',
      'Fields: layout (aspectRatio, padding, cornerRadius), backdrop (mode, color, blurAmount, swatches...),',
      'typography, logo, exifBar (layout, tags, title) and header.',
      '',
      `Exported templates: ${templates.length}`,
    ].join('\n'),
  );

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  return saveBlob(blob, 'frame-studio-templates.zip');
}

/** Download a single template as a JSON file. */
export async function exportTemplateJson(template: FrameTemplate): Promise<string> {
  const blob = new Blob([JSON.stringify(template, null, 2)], { type: 'application/json' });
  return saveBlob(blob, `${safeFileName(template.id || template.name)}.json`);
}
