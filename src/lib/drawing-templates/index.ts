import { flange, plate, sheet } from './parts';
import { floorPlan, furniture, office } from './plans';

export const drawings = {
  'floor-plan': floorPlan,
  'furniture-layout': furniture,
  'mounting-plate': plate,
  flange,
  'sheet-a3': () => sheet('A3'),
  'sheet-a4': () => sheet('A4'),
  'office-layout': office,
};

export type TemplateId = keyof typeof drawings;

export async function templateCopy(id: TemplateId) {
  const { toDxf } = await import('./dxf');
  // The editor and autosave identify open tabs by file name. Never reuse
  // the previous copy's name when opening the same template again.
  const suffix = crypto.randomUUID().slice(0, 8);
  return new File([toDxf(drawings[id]())], id + '-' + suffix + '.dxf', {
    type: 'application/dxf',
  });
}
